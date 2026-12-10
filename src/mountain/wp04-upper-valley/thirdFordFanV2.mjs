const clamp = v => Math.min(1, Math.max(0, v));
const smooth = v => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const bell = v => Math.exp(-v * v);

export const fanArea = [-382, 4228, -359, 4358];
export const coverAttribute = 'wrFordFanCover';

export function fanSection(t) {
  return {
    x: -382 + 23 * t,
    z: 4314 - 22 * t + 4 * Math.sin(Math.PI * t),
    width: 11 + 32 * t
  };
}

export function fanDelta(x, z, probe) {
  const t = (x + 382) / 23;
  if (t <= 0 || t >= 1) return 0;

  const axis = fanSection(t);
  const u = (z - axis.z) / axis.width;
  if (Math.abs(u) >= 1) return 0;

  const spread = smooth((t - .10) / .78);
  const fade = smooth(t / .15) * smooth((1 - t) / .24)
    * smooth((1 - Math.abs(u)) / .25);

  const main = (2.75 + .50 * spread) * bell((u + .43) / (.29 + .07 * spread));
  const minor = (1.45 + .45 * spread) * bell((u - .48) / (.27 + .04 * spread));
  const swale = (1.75 - .25 * spread) * bell(u / (.22 + .03 * spread));

  if (probe) probe.unit = 'thirdFordToe';
  return fade * (main + minor - swale);
}

// before and after must be the highest native triangle hits, in world space.
// after.cover is the interpolated signed material weight on that same hit.
export function verifyFanV2(before, after, name) {
  const rows = [];
  for (let i = 0; i <= 8; i++) {
    const t = .20 + .075 * i;
    const {x, z, width} = fanSection(t);
    const samples = [-.43, 0, .48].map(u => {
      const zz = z + width * u;
      const a = before(x, zz), b = after(x, zz);
      if (a?.name !== name || b?.name !== name ||
          !Number.isFinite(a.y) || !Number.isFinite(b.y) ||
          !Number.isFinite(b.cover)) {
        throw Error(`Fan V2 missing native surface or pigment at ${x},${zz}`);
      }

      const dy = b.y - a.y;
      if (Math.abs(dy - fanDelta(x, zz)) > .55)
        throw Error(`Fan V2 fitted profile mismatch at ${x},${zz}: ${dy}`);
      return {y: b.y, dy, cover: b.cover};
    });

    const [main, floor, minor] = samples;
    // Interpolate between unequal flank offsets to remove linear crossfall.
    const flankChord = main.y + (minor.y - main.y) * .43 / .91;
    if (main.dy < 1.55 || minor.dy < .75 || floor.dy > -.18 ||
        flankChord - floor.y < .55 ||
        main.cover < .45 || minor.cover < .22 || floor.cover > -.12) {
      throw Error(`Fan V2 missing swale, deposit or cover at t=${t}: ` +
        JSON.stringify(samples));
    }
    if (rows.length && floor.y > rows.at(-1).floorY + .25)
      throw Error(`Fan V2 fitted swale turns uphill at t=${t}`);

    rows.push({t, floorY: floor.y, main: main.dy, floor: floor.dy, minor: minor.dy});
  }

  if (rows[0].floorY - rows.at(-1).floorY < .30)
    throw Error('Fan V2 has no net fall along the sampled swale');
  return rows;
}
export function bakeFanCover(T, mesh, output, before, locked, triangleBox) {
  const pos = output.getAttribute('position');
  const weights = new Float32Array(pos.count);
  const v = new T.Vector3();
  mesh.updateWorldMatrix(true, false);

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const wanted = fanDelta(v.x, v.z);
    if (Math.abs(wanted) < .04) continue;

    const native = before(v.x, v.z);
    if (native?.name !== mesh.name || !Number.isFinite(native.y)) continue;
    const moved = v.y - native.y;
    if (wanted * moved <= 0) continue;
    weights[i] = moved > 0 ? clamp(moved / 2.6) : -clamp(-moved / 1.15);
  }

  const protectedFaces = new Map();
  const corners = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  function inspect(g, fitted) {
    const p = g.getAttribute('position'), ix = g.index;
    const count = ix?.count ?? p.count;
    const ids = [0, 0, 0];
    for (let i = 0; i < count; i += 3) {
      for (let j = 0; j < 3; j++) {
        ids[j] = ix?.getX(i + j) ?? i + j;
        corners[j].fromBufferAttribute(p, ids[j]).applyMatrix4(mesh.matrixWorld);
      }
      const box = triangleBox(...corners);
      if (box[2] < fanArea[0] || box[0] > fanArea[2] ||
          box[3] < fanArea[1] || box[1] > fanArea[3]) continue;

      const protectedFace = locked(...corners);
      const crossesWindow = box[0] < fanArea[0] || box[2] > fanArea[2] ||
        box[1] < fanArea[1] || box[3] > fanArea[3];
      if (fitted && (protectedFace || crossesWindow))
        for (const id of ids) weights[id] = 0;
      if (!protectedFace) continue;

      // Cyclic vertex order is immaterial. Reversed winding is distinct.
      const [a, b, c] = corners.map(q => `${q.x},${q.y},${q.z}`);
      const key = [`${a}|${b}|${c}`, `${b}|${c}|${a}`, `${c}|${a}|${b}`].sort()[0];
      const n = (protectedFaces.get(key) ?? 0) + (fitted ? -1 : 1);
      if (n) protectedFaces.set(key, n);
      else protectedFaces.delete(key);
    }
  }

  inspect(mesh.geometry, false);
  inspect(output, true);
  if (protectedFaces.size) throw Error('Fan V2 changed a protected native triangle');
  output.setAttribute(coverAttribute, new T.BufferAttribute(weights, 1));
}

export function makeFanMaterials(T, original) {
  const clones = new Map();
  function clone(src) {
    if (!(src instanceof T.MeshStandardMaterial) || src.transparent)
      throw Error('Fan V2 expected opaque standard bank material');
    if (clones.has(src)) return clones.get(src);

    const m = src.clone();
    clones.set(src, m);
    const previous = src.onBeforeCompile;
    const key = src.customProgramCacheKey();
    m.customProgramCacheKey = () => key + '|wr-ford-fan-v2';
    m.defaultAttributeValues = {...src.defaultAttributeValues, [coverAttribute]: [0]};
    m.onBeforeCompile = (shader, renderer) => {
      previous.call(src, shader, renderer);
      const vertex = '#include <begin_vertex>';
      const fragment = '#include <roughnessmap_fragment>';
      if (!shader.vertexShader.includes(vertex) || !shader.fragmentShader.includes(fragment))
        throw Error('Fan V2 bank shader insertion point missing');

      shader.vertexShader =
        `attribute float ${coverAttribute};\nvarying float vWrFordCover;\n` +
        shader.vertexShader.replace(vertex, `${vertex}\nvWrFordCover=${coverAttribute};`);
      shader.fragmentShader = 'varying float vWrFordCover;\n' +
        shader.fragmentShader.replace(fragment, `
          {
            float deposit = clamp(vWrFordCover, 0., 1.);
            float damp = clamp(-vWrFordCover, 0., 1.);
            float value = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
            float grain = smoothstep(.07,.36,value);
            vec3 gravel = mix(vec3(.295,.254,.183),vec3(.404,.359,.267),grain);
            vec3 bed = mix(vec3(.092,.105,.092),vec3(.153,.158,.131),grain);
            diffuseColor.rgb = mix(diffuseColor.rgb,gravel,.83*deposit);
            diffuseColor.rgb = mix(diffuseColor.rgb,bed,.78*damp);
          }
          ${fragment}`);
    };
    return m;
  }

  const dispose = () => { for (const m of clones.values()) m.dispose(); };
  try {
    return {material: Array.isArray(original) ? original.map(clone) : clone(original), dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}
