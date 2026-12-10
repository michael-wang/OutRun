// src/mountain/wr-wp04-ford-cedar.ts
import * as T from 'three';
import trees from '../generated/roadside-trees.json';
import { halfForSide, highwayCenter, point, sample } from './canyon-road';

type Kind = 'RoadOak' | 'RoadPine';
type Rect = { x0: number; x1: number; z0: number; z1: number };
type Face = Rect & {
  ax: number; az: number; ay: number;
  bx: number; bz: number; cx: number; cz: number;
  dx: number; dz: number; top: number; ground: boolean;
};
type Cell = { y: number; foot: number; spur: number; wood: number; age: number };
type Plant = { x: number; z: number; y: number; w: number; h: number; yaw: number; seed: number };
type Surface = { y: number; c: Cell };
type Patch = { positions: number[]; colors: number[]; indices: number[] };

const STEP = 3;
const BIN = 16;
const MAX_TRIS = 100_000;
const MAX_CALLS = 10;
const smooth = T.MathUtils.smoothstep;
const clamp = T.MathUtils.clamp;
const emptyPatch = (): Patch => ({ positions: [], colors: [], indices: [] });
const noise = (i: number) => {
  const n = Math.sin(i * 31.713 + 19.471) * 43758.5453;
  return n - Math.floor(n);
};
const rect = (x: number, z: number, r: number): Rect =>
  ({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
const overlaps = (a: Rect, b: Rect) =>
  a.x0 <= b.x1 && b.x0 <= a.x1 && a.z0 <= b.z1 && b.z0 <= a.z1;

function geometry(p: Patch) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p.positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(p.colors, 3));
  g.setIndex(p.indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// Coordinates are (station, right offset) for surveying the centres only.
// Each overlapping deposit has an independent width, length and diagonal.
// Its gravel nose, upper tread and wooded back occupy different parts of it.
const deposits = [
  [5678, 40, 28, 105, -.15, 1.8],
  [5802, 35, 33, 128,  .19, 3.6],
  [5928, 46, 41, 141, -.21, 6.5],
  [6052, 42, 37, 132,  .23, 7.8],
  [6188, 51, 42, 145, -.17, 6.2],
  [6334, 40, 34, 139,  .14, 5.0],
  [6462, 48, 37, 112, -.22, 3.1],
] as const;

function survey() {
  return deposits.map(([s, offset, width, length, skew, height], i) => {
    const [x, , z] = point(s, offset);
    const [rx, , rz] = point(s, offset + 1);
    const [fx, , fz] = point(s + 1, offset);
    const right = new T.Vector2(rx - x, rz - z).normalize();
    const forward = new T.Vector2(-right.y, right.x);
    if (forward.dot(new T.Vector2(fx - x, fz - z)) < 0) forward.negate();
    return { x, z, right, forward, width, length, skew, height, i };
  });
}

function field(x: number, z: number, lenses: ReturnType<typeof survey>) {
  let foot = 0, spur = 0, wood = 0, lift = 0;
  for (const l of lenses) {
    const dx = x - l.x, dz = z - l.z;
    const v = (dx * l.forward.x + dz * l.forward.y) / l.length;
    if (Math.abs(v) >= 1) continue;
    const across = dx * l.right.x + dz * l.right.y;
    const u = (across - l.skew * v * l.length) / l.width
      - .12 * Math.sin(v * 3.6 + l.i);
    const rim = 1 - u * u - v * v;
    if (rim <= 0) continue;

    const fill = smooth(rim, 0, .49);
    const tread = smooth(u + .16 * v, -.72, -.32);
    const rib = smooth(u - .32 * v, -.16, .16);
    const back = smooth(u + .21 * v, -.08, .57);
    const nose = fill * (1 - smooth(u, -.56, .02));
    const crest = fill * rib * (1 - .40 * back);
    foot = Math.max(foot, nose);
    spur = Math.max(spur, crest);
    wood = Math.max(wood, fill * back);
    // Broad, low toe; two offset risers; shallow saddle behind the crest.
    // Union by maximum keeps overlapping deposits from stacking into peaks.
    lift = Math.max(lift, fill * (.32 + .90 * tread + l.height * rib
      * (1 - .36 * back)) + .28 * nose);
  }
  return { foot, spur, wood, lift };
}

// World-space bins. One indexed pass over nearby source triangles at mount.
// A projected triangle/box separating-axis test also handles vertical guards.
function triangleTouches(f: Face, b: Rect) {
  if (!overlaps(f, b)) return false;
  const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
  const hx = (b.x1 - b.x0) / 2, hz = (b.z1 - b.z0) / 2;
  function separated(x: number, z: number) {
    const a = x * (f.ax - mx) + z * (f.az - mz);
    const c = x * (f.bx - mx) + z * (f.bz - mz);
    const d = x * (f.cx - mx) + z * (f.cz - mz);
    const r = Math.abs(x) * hx + Math.abs(z) * hz;
    return Math.min(a, c, d) > r || Math.max(a, c, d) < -r;
  }
  return !separated(f.az - f.bz, f.bx - f.ax)
    && !separated(f.bz - f.cz, f.cx - f.bx)
    && !separated(f.cz - f.az, f.ax - f.cx);
}

function groundIndex(root: T.Group, ford: T.Object3D, cedar: T.Object3D, area: Rect) {
  type Bucket = { ground: Face[]; obstacles: Face[]; guards: Rect[] };
  const buckets = new Map<number, Bucket>();
  const cols = Math.floor((area.x1 - area.x0) / BIN) + 1;
  let refs = 0, scanned = 0;
  const sources = new Set<string>();
  function visit(b: Rect, create: boolean, fn: (v: Bucket) => boolean | void) {
    if (!overlaps(area, b)) return false;
    const ix = (x: number) => Math.floor((x - area.x0) / BIN);
    const iz = (z: number) => Math.floor((z - area.z0) / BIN);
    const x1 = ix(Math.min(area.x1, b.x1)), z1 = iz(Math.min(area.z1, b.z1));
    for (let z = iz(Math.max(area.z0, b.z0)); z <= z1; z++) {
      for (let x = ix(Math.max(area.x0, b.x0)); x <= x1; x++) {
        const k = x + z * cols;
        let v = buckets.get(k);
        if (!v && create) {
          v = { ground: [], obstacles: [], guards: [] };
          buckets.set(k, v);
        }
        if (create && ++refs > 1_800_000) throw Error('WP04 spatial index limit');
        if (v && fn(v)) return true;
      }
    }
    return false;
  }
  function guard(b: Rect) {
    visit(b, true, v => { v.guards.push(b); });
  }
  function corridor(ax: number, az: number, bx: number, bz: number, r: number) {
    guard({ x0: Math.min(ax, bx) - r, x1: Math.max(ax, bx) + r,
      z0: Math.min(az, bz) - r, z1: Math.max(az, bz) + r });
  }

  // Swept conservative envelopes include both race shoulders and the
  // independent public alignment. Extend beyond the authored end caps.
  let prev = sample(5350);
  const reach = (p: ReturnType<typeof sample>) =>
    Math.max(halfForSide(p, -1), halfForSide(p, 1)) + p.shoulder;
  for (let s = 5352; s <= 6800; s += 2) {
    const p = sample(s);
    corridor(prev.x, prev.z, p.x, p.z, Math.max(reach(prev), reach(p)) + 1.8);
    prev = p;
  }
  for (let z = Math.floor(area.z0) - 2; z <= area.z1 + 2; z += 2) {
    corridor(highwayCenter(z).x, z, highwayCenter(z + 2).x, z + 2, 7.9);
  }

  const hard = /water|channel|riverbed|crossing|warning|marker|arrow|flag|boulder|rock.?nose|bridge|finish|reveal|asphalt|deck|guardrail/i;
  const unsafe = /floor|skirt|backdrop|underside|collision|left.graded|roadway|pavement/i;
  const isLand = (n: string) => n === 'Valley_right_graded_banks_and_main_road_bed'
    || /^ford_to_cedar_graded_bank(?:_|$)/i.test(n) || /^Terrain\d+_/.test(n);
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const box = new T.Box3(), mat = new T.Matrix4(), inst = new T.Matrix4();
  const footprint = (v: T.Box3): Rect =>
    ({ x0: v.min.x, x1: v.max.x, z0: v.min.z, z1: v.max.z });

  root.traverseVisible(o => {
    if (!(o instanceof T.Mesh)) return;
    const names: string[] = [];
    let inZone = false;
    for (let p: T.Object3D | null = o; p && p !== root; p = p.parent) {
      names.push(p.name, String(p.userData.name ?? ''));
      if (p === ford || p === cedar) inZone = true;
    }
    const materials: T.Material[] = Array.isArray(o.material) ? o.material : [o.material];
    const label = names.join(' ');
    const protectedNode = hard.test(label);
    if (!inZone && !protectedNode && !materials.some(m => hard.test(m.name))) return;
    const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position');
    if (!pos) return;
    if (!g.boundingBox) g.computeBoundingBox();
    if (!g.boundingBox) return;

    if (o instanceof T.InstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, inst);
        mat.multiplyMatrices(o.matrixWorld, inst);
        guard(footprint(box.copy(g.boundingBox).applyMatrix4(mat)));
      }
      return;
    }
    const bounds = footprint(box.copy(g.boundingBox).applyMatrix4(o.matrixWorld));
    if (!overlaps(area, bounds)) return;
    if (o.type !== 'Mesh' || o.morphTargetInfluences?.length) {
      guard(bounds);
      return;
    }
    const landNode = inZone && names.some(isLand) && !unsafe.test(label) && !protectedNode;
    const total = g.index?.count ?? pos.count;
    const groups = Array.isArray(o.material) ? g.groups : [{ start: 0, count: total, materialIndex: 0 }];
    for (const group of groups) {
      const m = materials[group.materialIndex ?? 0];
      if (!m?.visible) continue;
      const strong = protectedNode || hard.test(m.name);
      const land = landNode && !strong && !unsafe.test(m.name) && !m.transparent;
      const start = Math.max(group.start, g.drawRange.start);
      const end = Math.min(total, group.start + group.count, g.drawRange.start + g.drawRange.count);
      const read = (v: T.Vector3, i: number) =>
        v.fromBufferAttribute(pos, g.index?.getX(i) ?? i).applyMatrix4(o.matrixWorld);
      for (let i = start; i + 2 < end; i += 3) {
        if (++scanned > 2_000_000) throw Error('WP04 source triangle limit');
        read(a, i); read(b, i + 1); read(c, i + 2);
        const r = { x0: Math.min(a.x, b.x, c.x), x1: Math.max(a.x, b.x, c.x),
          z0: Math.min(a.z, b.z, c.z), z1: Math.max(a.z, b.z, c.z) };
        if (!overlaps(area, r)) continue;
        const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
        const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
        const ny = uz * vx - ux * vz;
        const dx = (uz * vy - uy * vz) / ny, dz = (uy * vx - ux * vy) / ny;
        // Accept upward, walkable bank faces only. Steep or reversed faces
        // still protect their footprint wherever they emerge above ground.
        const ground = land && ny > 1e-7 && dx * dx + dz * dz < 1.55;
        const f: Face = { ...r, ax: a.x, az: a.z, ay: a.y, bx: b.x, bz: b.z,
          cx: c.x, cz: c.z, dx, dz, top: strong ? Infinity : Math.max(a.y, b.y, c.y), ground };
        visit(r, true, v => { (ground ? v.ground : v.obstacles).push(f); });
        if (ground) sources.add(o.name);
      }
    }
  });

  function ground(x: number, z: number) {
    let y = -Infinity;
    const q = rect(x, z, 0);
    visit(q, false, v => {
      for (const f of v.ground) {
        if (overlaps(f, q) && triangleTouches(f, q))
          y = Math.max(y, f.ay + f.dx * (x - f.ax) + f.dz * (z - f.az));
      }
    });
    return y;
  }
  function blocked(q: Rect, bottom: number) {
    return q.x0 < area.x0 || q.x1 > area.x1 || q.z0 < area.z0 || q.z1 > area.z1 ||
      visit(q, false, v => v.guards.some(b => overlaps(q, b))
        || v.obstacles.some(f => f.top >= bottom - .45 && triangleTouches(f, q)));
  }
  return { ground, blocked, sources };
}

export async function mountFordCedarWP04(root: T.Group) {
  const ford = root.getObjectByName('Wild Ridge ford');
  const cedar = root.getObjectByName('Wild Ridge cedar');
  if (!ford || !cedar) throw Error('WP04 requires loaded ford and cedar groups');
  const name = 'WP04 | Ford dry benches and cedar entry';
  if (root.getObjectByName(name)) throw Error('WP04 already mounted');
  root.updateWorldMatrix(true, true);
  const lenses = survey();
  const lo = sample(5600), hi = sample(6550);
  if (!(hi.z > lo.z)) throw Error('WP04 expected increasing route Z');
  const span = (l: typeof lenses[number]) =>
    Math.abs(l.right.x) * (l.width * 1.15 + l.length * Math.abs(l.skew))
    + Math.abs(l.forward.x) * l.length + 16;
  const x0 = STEP * Math.floor(Math.min(...lenses.map(l => l.x - span(l))) / STEP);
  const x1 = STEP * Math.ceil(Math.max(...lenses.map(l => l.x + span(l))) / STEP);
  const z0 = STEP * Math.floor(lo.z / STEP), z1 = STEP * Math.ceil(hi.z / STEP);
  const nx = 1 + Math.round((x1 - x0) / STEP), nz = 1 + Math.round((z1 - z0) / STEP);
  if (nx * nz > 240_000) throw Error('WP04 unexpected survey extent');
  const index = groundIndex(root, ford, cedar, { x0, x1, z0: z0 - 16, z1: z1 + 16 });
  const layer = new T.Group();
  layer.name = name;
  layer.matrixAutoUpdate = false;
  layer.matrix.copy(root.matrixWorld).invert(); // authored buffer positions are world space
  const owned = new Set<{ dispose(): void }>();
  const own = <V extends { dispose(): void }>(v: V) => { owned.add(v); return v; };
  const dispose = () => {
    layer.removeFromParent();
    for (const v of owned) v.dispose();
    owned.clear();
  };

  try {
    const patch = emptyPatch(), roots = emptyPatch();
    const cells: Array<Cell | undefined> = new Array(nx * nz);
    const rise = new Float32Array(cells.length), ids = new Int32Array(cells.length).fill(-1);
    const valid = new Uint8Array(cells.length), depth = new Uint8Array(cells.length);
    const yAt = (i: number) => patch.positions[ids[i] * 3 + 1];
    const gravel = new T.Color(0xa49a82), earth = new T.Color(0x897557);
    const shale = new T.Color(0x776e5f), litter = new T.Color(0x596146);
    const tone = new T.Color();

    for (let iz = 1; iz < nz - 1; iz++) {
      const z = z0 + iz * STEP;
      const age = smooth(z, sample(5760).z, sample(6340).z);
      const fade = smooth(z, lo.z, lo.z + 48) * (1 - smooth(z, hi.z - 55, hi.z));
      // Interpolate the road-height reference in world Z using actual stations.
      let a = 5598, b = 6552;
      for (let k = 0; k < 10; k++) {
        const s = (a + b) / 2;
        if (sample(s).z < z) a = s; else b = s;
      }
      const base = point((a + b) / 2, 0)[1];
      for (let ix = 1; ix < nx - 1; ix++) {
        const i = iz * nx + ix, x = x0 + ix * STEP;
        const f = field(x, z, lenses);
        if (f.lift * fade < .035) continue;
        const y = index.ground(x, z);
        if (!(y > base - 4 && y < base + 51)) continue;
        cells[i] = { y, foot: f.foot, spur: f.spur, wood: f.wood, age };
        rise[i] = f.lift * fade;
      }
    }

    // Admit full footprints, including their interiors. Midpoint checks drop
    // spans across a missing bank, deep cut, or a different overlapping sheet.
    for (let i = 0; i < cells.length - nx - 1; i++) {
      const a = cells[i], b = cells[i + 1], c = cells[i + nx], d = cells[i + nx + 1];
      if (!a || !b || !c || !d) continue;
      const x = x0 + (i % nx) * STEP, z = z0 + Math.floor(i / nx) * STEP;
      const low = Math.min(a.y, b.y, c.y, d.y);
      if (Math.max(a.y, b.y, c.y, d.y) - low > 4.3 ||
          index.blocked(rect(x + STEP / 2, z + STEP / 2, STEP / 2 + .7), low)) continue;
      const middle = index.ground(x + STEP / 2, z + STEP / 2);
      if (Math.abs(middle - (b.y + c.y) / 2) > .45) continue;
      valid[i] = 1;
    }

    // Feather into native ground around holes as well as the outer perimeter.
    for (let i = nx + 1; i < cells.length; i++)
      if (valid[i] && valid[i - 1] && valid[i - nx] && valid[i - nx - 1]) depth[i] = 5;
    for (let i = nx + 1; i < cells.length; i++)
      depth[i] = Math.min(depth[i], depth[i - 1] + 1, depth[i - nx] + 1);
    for (let i = cells.length - nx - 2; i >= 0; i--)
      depth[i] = Math.min(depth[i], depth[i + 1] + 1, depth[i + nx] + 1);

    function vertex(i: number) {
      if (ids[i] >= 0) return ids[i];
      const c = cells[i]!, x = x0 + (i % nx) * STEP, z = z0 + Math.floor(i / nx) * STEP;
      const w = smooth(depth[i], 0, 4);
      const y = c.y - .18 * (1 - w) + rise[i] * w;
      ids[i] = patch.positions.length / 3;
      patch.positions.push(x, y, z);
      tone.copy(earth).lerp(gravel, c.foot * .90).lerp(shale, c.spur * .73)
        .lerp(litter, c.wood * (.34 + .62 * c.age))
        .multiplyScalar(.97 + .055 * Math.sin(x * .29 + z * .17) + .045 * noise(i));
      patch.colors.push(tone.r, tone.g, tone.b);
      return ids[i];
    }
    for (let i = 0; i < valid.length; i++) {
      if (!valid[i]) continue;
      const a = vertex(i), b = vertex(i + 1), c = vertex(i + nx), d = vertex(i + nx + 1);
      patch.indices.push(a, c, b, b, c, d);
    }
    function surface(x: number, z: number): Surface | undefined {
      const gx = (x - x0) / STEP, gz = (z - z0) / STEP;
      const ix = Math.floor(gx), iz = Math.floor(gz), i = iz * nx + ix;
      if (ix < 0 || ix >= nx - 1 || iz < 0 || iz >= nz - 1 || !valid[i] ||
          Math.min(depth[i], depth[i + 1], depth[i + nx], depth[i + nx + 1]) < 1) return;
      const u = gx - ix, v = gz - iz;
      const a = yAt(i), b = yAt(i + 1), c = yAt(i + nx), d = yAt(i + nx + 1);
      const y = u + v <= 1 ? a + (b - a) * u + (c - a) * v
        : d + (c - d) * (1 - u) + (b - d) * (1 - v);
      return { y, c: cells[i]! };
    }

    const groundFaces = patch.indices.length / 3;
    if (!groundFaces || groundFaces > 76_000) throw Error(`WP04 bank survey produced ${groundFaces} faces`);
    const baseMat = own(new T.MeshLambertMaterial({ vertexColors: true }));
    const land = new T.Mesh(own(geometry(patch)), baseMat);
    land.name = 'WP04 | Shingle shelves, exposed risers and back benches';
    land.receiveShadow = true;
    layer.add(land);

    const kinds: Kind[] = ['RoadOak', 'RoadPine'];
    const stats = kinds.map(kind => {
      const parts = trees[kind].parts;
      const faces = parts.reduce((n, p) => n + p.index.length / 3, 0);
      let radius = 0, bottom = Infinity, top = -Infinity;
      for (const p of parts) for (let i = 0; i < p.position.length; i += 3) {
        radius = Math.max(radius, Math.hypot(p.position[i], p.position[i + 2]));
        bottom = Math.min(bottom, p.position[i + 1]);
        top = Math.max(top, p.position[i + 1]);
      }
      if (!faces || !(radius > 0 && top > bottom)) throw Error(`WP04 invalid ${kind}`);
      return { parts, faces, radius, bottom, height: top - bottom };
    });
    if (4 + stats.reduce((n, s) => n + s.parts.length, 0) > MAX_CALLS)
      throw Error('WP04 tree part count exceeds draw budget');

    const stands: Plant[][] = [[], []], stones: Plant[] = [], sedges: Plant[] = [];
    const all: Plant[] = [];
    let treeBudget = MAX_TRIS - groundFaces - 6500;
    // Start colonies on the back tread or its exposed end. Child positions
    // stay near the same nucleus. Interleave deposits so the first deposit
    // cannot consume the entire pine budget.
    for (let pass = 0; pass < 6; pass++) for (const l of lenses) {
      const seed = 700 + pass * 371 + l.i * 43;
      const along = (noise(seed) - .5) * 1.48 * l.length;
      const lateral = (.02 + .58 * noise(seed + 1)) * l.width + along * l.skew;
      const cx = l.x + l.right.x * lateral + l.forward.x * along;
      const cz = l.z + l.right.y * lateral + l.forward.y * along;
      for (let j = 0; j < 6; j++) {
        const k = seed * 11 + j * 17, angle = noise(k) * Math.PI * 2;
        const distance = Math.sqrt(noise(k + 1)) * 14;
        const x = cx + Math.cos(angle) * distance, z = cz + Math.sin(angle) * distance;
        const s = surface(x, z);
        if (!s || s.c.wood + .42 * s.c.spur < .33 || z < sample(5710).z) continue;
        const t = noise(k + 3) < .04 + .90 * s.c.age ? 1 : 0;
        const h = (5.1 + 5.6 * s.c.age + 3.2 * s.c.wood) * (.71 + .51 * noise(k + 4));
        const w = h * (t ? .30 : .46); // actual horizontal crown radius
        if (treeBudget < stats[t].faces || index.blocked(rect(x, z, w + 1.1), s.c.y)
            || all.some(p => Math.hypot(x - p.x, z - p.z) < (w + p.w) * .77)) continue;
        const p = { x, z, y: s.y, w, h, yaw: angle, seed: k };
        stands[t].push(p); all.push(p);
        treeBudget -= stats[t].faces;
      }
    }

    // Root fans leave the actual trunk base and descend across the finished
    // triangular surface. Each segment has a buried edge and a raised spine.
    for (const p of all.slice(0, 55)) for (let j = 0; j < 3; j++) {
      const a = p.yaw + j * 2.10, dx = Math.cos(a), dz = Math.sin(a);
      const length = Math.min(3.6, p.w * (.52 + .29 * noise(p.seed + j)));
      let previous = -1;
      for (let n = 0; n <= 4; n++) {
        const t = n / 4, bend = Math.sin(t * 2.7) * .24;
        const x = p.x + dx * length * t - dz * bend, z = p.z + dz * length * t + dx * bend;
        const w = (.22 + p.w * .029) * (1.03 - t);
        const s = surface(x, z), left = surface(x - dz * w, z + dx * w);
        const right = surface(x + dz * w, z - dx * w);
        if (!s || !left || !right) break;
        const v = roots.positions.length / 3;
        roots.positions.push(x - dz * w, left.y - .035, z + dx * w,
          x, s.y + w * .81, z, x + dz * w, right.y - .035, z - dx * w);
        roots.colors.push(.105,.072,.046, .169,.117,.077, .093,.068,.049);
        if (previous >= 0) roots.indices.push(previous,v,previous+1, previous+1,v,v+1,
          previous+1,v+1,previous+2, previous+2,v+1,v+2);
        previous = v;
      }
    }
    if (roots.indices.length) {
      const m = new T.Mesh(own(geometry(roots)),
        own(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
      m.name = 'WP04 | Exposed roots';
      layer.add(m);
    }

    // Gravel lenses collect on the nose. Sedges occupy pockets behind them.
    for (let i = 0; i < 1800; i++) {
      const l = lenses[i % lenses.length], k = 11800 + i * 9;
      const v = (noise(k) - .5) * 1.88 * l.length;
      const u = (-.91 + .88 * noise(k + 1)) * l.width + l.skew * v;
      const x = l.x + l.right.x * u + l.forward.x * v;
      const z = l.z + l.right.y * u + l.forward.y * v;
      const s = surface(x, z);
      if (!s || s.c.foot < .40 || Math.sin(u * .24 + v * .083 + l.i) < .18) continue;
      const wet = s.c.foot > .73 && noise(k + 4) > .48;
      const set = wet ? sedges : stones;
      if (set.length >= (wet ? 95 : 110)) continue;
      const w = .24 + .64 * noise(k + 2);
      set.push({ x, z, y: s.y, w, h: wet ? .42 + w * .71 : .14 + w * .32,
        yaw: noise(k + 3) * Math.PI * 2, seed: k });
    }

    const dummy = new T.Object3D();
    function batch(g: T.BufferGeometry, m: T.Material, ps: Plant[], label: string,
      pose: (p: Plant) => void) {
      if (!ps.length) return;
      const mesh = own(new T.InstancedMesh(g, m, ps.length));
      for (const [i, p] of ps.entries()) {
        dummy.rotation.set(0, p.yaw, 0);
        dummy.position.set(p.x, p.y, p.z);
        pose(p);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        const v = .81 + .19 * noise(p.seed + 81);
        mesh.setColorAt(i, tone.setRGB(v, v, v * .97));
      }
      mesh.name = label;
      mesh.computeBoundingSphere();
      layer.add(mesh);
    }
    batch(own(new T.IcosahedronGeometry(1, 0)),
      own(new T.MeshLambertMaterial({ color: 0xa39b88 })), stones, 'WP04 | Shingle lenses',
      p => { dummy.scale.set(p.w, p.h, p.w * .58); });

    const blades = emptyPatch();
    for (let i = 0; i < 8; i++) {
      const a = i * 2.40, dx = Math.cos(a), dz = Math.sin(a), v = i * 3;
      blades.positions.push(dx*.12-dz*.07, -.05, dz*.12+dx*.07,
        dx*.12+dz*.07, -.05, dz*.12-dx*.07, dx*.54, .55+.44*noise(i), dz*.54);
      blades.colors.push(.107,.134,.074, .107,.134,.074, .287,.304,.157);
      blades.indices.push(v,v+1,v+2);
    }
    batch(own(geometry(blades)), own(new T.MeshLambertMaterial({ vertexColors: true,
      side: T.DoubleSide })), sedges, 'WP04 | Shelf sedges',
      p => { dummy.scale.set(p.w, p.h, p.w); });

    const textures = new Map<string, T.Texture>(), loader = new T.TextureLoader();
    for (const [t, kind] of kinds.entries()) {
      if (!stands[t].length) throw Error(`WP04 found no safe ${kind} stand`);
      const st = stats[t];
      for (const [i, part] of st.parts.entries()) {
        let map = textures.get(part.texture);
        if (!map) {
          map = own(await loader.loadAsync(import.meta.env.BASE_URL + 'assets/coast-nature/' + part.texture));
          map.colorSpace = T.SRGBColorSpace;
          map.anisotropy = 4;
          textures.set(part.texture, map);
        }
        const g = own(new T.BufferGeometry());
        g.setAttribute('position', new T.Float32BufferAttribute(part.position, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(part.uv, 2));
        g.setIndex(part.index); g.computeVertexNormals();
        const m = own(new T.MeshLambertMaterial({ map, color: i ? (t ? 0xabbca6 : 0xc2c5a7) : 0xab9984,
          alphaTest: i ? .47 : 0, side: i ? T.DoubleSide : T.FrontSide }));
        batch(g, m, stands[t], `WP04 | ${kind} ${i}`, p => {
          const sy = p.h / st.height;
          dummy.scale.set(p.w / st.radius, sy, p.w / st.radius);
          dummy.position.y -= st.bottom * sy + .14;
        });
      }
    }

    let triangles = 0;
    for (const o of layer.children) if (o instanceof T.Mesh) {
      triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
        * (o instanceof T.InstancedMesh ? o.count : 1);
    }
    if (triangles > MAX_TRIS || layer.children.length > MAX_CALLS)
      throw Error(`WP04 budget exceeded: ${triangles} triangles, ${layer.children.length} batches`);
    if (root.getObjectByName(name)) throw Error('WP04 duplicate mount');
    root.add(layer);
    layer.updateMatrixWorld(true);
    const summary={triangles,batches:layer.children.length,groundFaces,
      sources:[...index.sources],oaks:stands[0].length,pines:stands[1].length};
    if(import.meta.env.VITE_WR_LOWER_FORD_CAPTURE==='1'){
      const {captureLowerFordLayer}=await import('./wr-lower-ford-capture');
      captureLowerFordLayer(layer,summary);
    }
    return { dispose, ...summary };
  } catch (error) {
    dispose();
    throw error;
  }
}
