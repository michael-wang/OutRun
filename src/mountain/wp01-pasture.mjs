import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import { samplePastureVerge } from './pastureVerge.mjs';
import { makeSurvey, BINS, FIELD, CP1, PHOTO } from './wp01-ground.mjs';

const clamp = T.MathUtils.clamp;
const fogStart = 'float f=pow(clamp((dep-440.)';

function windbreak(ranch, survey) {
  const pines = [], parts = new Map(), feet = [];
  const matrix = new T.Matrix4(), position = new T.Vector3();
  const scale = new T.Vector3(), rotation = new T.Quaternion();
  let scrub;
  ranch.traverse(m => {
    if (!m.isInstancedMesh) return;
    if (m.name === 'Alpine scrub') scrub ??= m;
    if (m.name !== 'Alpine pine') return;
    m.geometry.computeBoundingBox();
    const size = m.geometry.boundingBox.getSize(new T.Vector3());
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, matrix);
      matrix.premultiply(m.matrixWorld).decompose(position, rotation, scale);
      const { row, u } = survey.project(position.x, position.z);
      const radius = 0.5 * Math.min(size.x * Math.abs(scale.x), size.z * Math.abs(scale.z));
      if (!row.left.edge || u >= -Math.max(row.left.edge, row.left.legal) - radius - 2 ||
          u < -FIELD + radius || row.s < 3 || row.s > CP1 - 3) continue;
      pines.push({ m, i, row, u, radius, x: position.x, z: position.z,
        height: size.y * Math.abs(scale.y) });
    }
  });
  if (!scrub || !pines.length) throw Error('WP01 could not resolve Alpine scrub/left pines');

  // Include the photo approach, the late approach and both lane extremes.
  // Test a conservative gate envelope beyond the left edge at CP1.
  function leftOfGate(p, radius) {
    const end = survey.rows.at(-1);
    const margin = Math.max(end.left.legal, end.left.edge) + 5;
    const gx = end.x - end.rx * margin, gz = end.z - end.rz * margin;
    for (const s of [PHOTO, CP1 - 200, CP1 - 80, CP1 - 12]) {
      // Rows are in station order, even when world Z decreases.
      const eye = survey.rows.find(r => r.s >= s) ?? end;
      for (const lane of [-eye.left.legal, 0, eye.right.legal]) {
        const ex = eye.x + eye.rx * lane, ez = eye.z + eye.rz * lane;
        const dx = gx - ex, dz = gz - ez, length = Math.hypot(dx, dz);
        const vx = p.x - ex, vz = p.z - ez;
        if (vx * dx + vz * dz <= 0) continue;
        if ((-dz * vx + dx * vz) / length > -radius - 1) return false;
      }
    }
    return true;
  }

  function visibleAboveLand(p, height) {
    const eye = survey.rows.find(r => r.s >= PHOTO);
    const base = survey.ground(p.x, p.z);
    if (!base) return false;
    const steps = Math.ceil(Math.hypot(p.x - eye.x, p.z - eye.z) / 4);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const h = survey.ground(eye.x + (p.x - eye.x) * t, eye.z + (p.z - eye.z) * t);
      if (h && h.y > T.MathUtils.lerp(eye.y + 2, base.y + height, t)) return false;
    }
    return true;
  }

  function plant(source, x, z, width, height, depth, color) {
    const hit = survey.ground(x, z);
    const { row, u } = survey.project(x, z);
    if (!hit || hit.ny < 0.83 || survey.blocked(x, z) ||
        u + Math.max(width, depth) >= -Math.max(row.left.edge, row.left.legal) - 1) {
      return false;
    }
    source.geometry.computeBoundingBox();
    const box = source.geometry.boundingBox, size = box.getSize(new T.Vector3());
    const sy = height / size.y;
    const dummy = new T.Object3D();
    dummy.position.set(x, hit.y - box.min.y * sy, z);
    dummy.rotation.y = 0.62; // one common wind direction across the groups
    dummy.scale.set(width / size.x, sy, depth / size.z);
    dummy.updateMatrix();
    const list = parts.get(source) ?? [];
    list.push({ matrix: dummy.matrix, color });
    parts.set(source, list);
    feet.push({ s: row.s, u, radius: Math.max(width, depth) * 0.7 });
    return true;
  }

  // Underplant existing neighbours. Isolated trees and the intervals
  // between groups keep their original open ground and water aperture.
  const groups = [];
  pines.sort((a, b) => a.row.s - b.row.s);
  for (let i = 0; i < pines.length; i++) {
    const p = pines[i];
    if (p.radius < 0.85 || p.row.s > CP1 - 90) continue;
    if (groups.some(g => Math.hypot(g.x - p.x, g.z - p.z) < 9)) continue;
    let mate;
    for (let j = i + 1; j < pines.length && pines[j].row.s - p.row.s < 18; j++) {
      const q = pines[j], d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > 2 && d < 15) { mate = q; break; }
    }
    if (!mate) continue;
    groups.push(p);
    for (const a of [p, mate]) {
      const w = Math.min(3, a.radius * 1.2);
      plant(scrub, a.x + a.radius * 0.22, a.z, w, 0.60, w * 0.78, '#687a50');
      plant(scrub, a.x - a.radius * 0.20, a.z + a.radius * 0.23,
        w * 0.82, 0.91, w * 0.68, '#596f48');
    }
  }

  // One taper at the existing left forest edge. Select a real rooted
  // group visible over the sampled land from 2524, closest to the crest.
  const candidates = pines.filter(p => p.row.s >= CP1 - 120 &&
    p.radius >= 1 && leftOfGate(p, p.radius + 1) &&
    visibleAboveLand(p, Math.min(2.6, p.height * 0.50)));
  candidates.sort((a, b) => b.row.s - a.row.s);
  let crowns = 0;
  if (candidates.length) {
    const tip = candidates[0];
    const edge = candidates.filter(p => Math.hypot(p.x - tip.x, p.z - tip.z) < 24)
      .slice(0, 4);
    for (const p of edge) {
      const back = clamp((tip.row.s - p.row.s) / 20, 0, 1);
      const w = Math.min(p.radius * 1.3, 2.1 + back);
      const h = Math.min(p.height * 0.50, 1.45 + 1.15 * back);
      if (plant(p.m, p.x + p.radius * 0.23, p.z, w, h, w * 0.72, '#49654c')) crowns++;
    }
  }

  const group = new T.Group();
  group.name = 'WP01 | Ranch windbreak';
  // Instance matrices above are in world coordinates. Convert once on attach.
  const inverse = ranch.matrixWorld.clone().invert();
  for (const [source, instances] of parts) {
    const batch = new T.InstancedMesh(source.geometry, source.material, instances.length);
    batch.name = `WP01 | ${source.name}`;
    instances.forEach((v, i) => {
      batch.setMatrixAt(i, v.matrix.clone().premultiply(inverse));
      batch.setColorAt(i, new T.Color(v.color));
    });
    batch.computeBoundingSphere();
    group.add(batch);
  }
  return { group, feet, crowns, groups: groups.length };
}

function dataMap(data, w, h, type, filter) {
  const t = new T.DataTexture(data, w, h, T.RGBAFormat, type);
  t.minFilter = t.magFilter = filter;
  t.generateMipmaps = false;
  t.colorSpace = T.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

function bake(survey, feet) {
  const rows = survey.rows, n = rows.length;
  const frames = new Float32Array(n * 4 * 4);
  const pixels = new Uint8Array(n * BINS * 3 * 4);
  const put = (i, band, v) => frames.set(v, (band * n + i) * 4);
  for (const [i, r] of rows.entries()) {
    put(i, 0, [r.x, r.z, r.rx, r.rz]);
    for (const [band, side] of ['left', 'right'].entries()) {
      const q = r[side];
      put(i, band + 1, [r.s, q.edge, q.legal, q.width]);
      for (let k = 0; k < BINS; k++) {
        const t = -0.34 + (q.width + 0.34) * k / (BINS - 1);
        const m = samplePastureVerge({ s: r.s, t, width: q.width, side, drain: q.drain });
        if (!m) continue; // zero RGB means full original ground
        const off = ((band * BINS + k) * n + i) * 4;
        pixels.set([m.asphalt, m.gravel, m.drainBed, m.wear]
          .map(v => Math.round(255 * v)), off);
      }
    }
    put(i, 3, [r.right.fieldEnd, 0, 0, 0]);
  }

  for (const f of feet) {
    // Paint only the individual footprint; never interpolate a dark strip
    // between two groups on opposite edges of a light opening.
    for (let i = 0; i < n; i++) {
      const ds = (rows[i].s - f.s) / (f.radius + 1.8);
      if (Math.abs(ds) >= 1) continue;
      const centre = -f.u / FIELD * (BINS - 1);
      const reach = (f.radius + 1.4) / FIELD * (BINS - 1);
      for (let k = Math.max(0, Math.floor(centre - reach));
           k <= Math.min(BINS - 1, Math.ceil(centre + reach)); k++) {
        const d = ds * ds + ((k - centre) / reach) ** 2;
        const off = ((2 * BINS + k) * n + i) * 4;
        pixels[off] = Math.max(pixels[off], Math.round(255 * Math.max(0, 1 - d)));
      }
    }
  }
  return {
    table: dataMap(frames, n, 4, T.FloatType, T.NearestFilter),
    masks: dataMap(pixels, n, BINS * 3, T.UnsignedByteType, T.LinearFilter)
  };
}

const declarations = `
uniform sampler2D wpTable, wpMasks, wpColor, wpOrm;
uniform vec3 wpExtent; // first centre Z, signed Z span, column count
float wpIndex(float z) {
  return clamp((z-wpExtent.x)/wpExtent.y,0.,1.)*(wpExtent.z-1.);
}
vec4 wpRow(float i,float row) {
  float a=floor(i), b=min(a+1.,wpExtent.z-1.);
  float y=(row+.5)/4.;
  return mix(texture2D(wpTable,vec2((a+.5)/wpExtent.z,y)),
             texture2D(wpTable,vec2((b+.5)/wpExtent.z,y)),fract(i));
}
vec4 wpMask(float i,float band,float q) {
  return texture2D(wpMasks,vec2((i+.5)/wpExtent.z,
    (band*${BINS}.+.5+clamp(q,0.,1.)*${BINS - 1}.)/${3 * BINS}.));
}
`;

function layer(kind,weathered) {
  return `
  {
    float wi=wpIndex(p.z);
    for(int j=0;j<4;j++){
      vec4 fr=wpRow(wi,0.);
      vec2 fw=normalize(vec2(fr.w,-fr.z));
      wi=wpIndex(fr.y+fw.y*dot(p.xz-fr.xy,fw));
    }
    vec4 fr=wpRow(wi,0.);
    vec2 right=normalize(fr.zw), fw=vec2(right.y,-right.x);
    float u=dot(p.xz-fr.xy,right), along=dot(p.xz-fr.xy,fw);
    float band=step(0.,u);
    vec4 side=wpRow(wi,1.+band);
    float s=side.x, edge=side.y, legal=side.z, width=side.w;
    float t=abs(u)-edge;
    if(edge>0. && abs(along)<3.){
      float region=1.-smoothstep(${CP1 - 10}.,${CP1}.,s);
      vec2 uv=p.xz/1.28;
      vec3 stone=texture2D(wpColor,uv).rgb;
      vec3 orm=texture2D(wpOrm,uv).rgb;
      float macro=fb(vec2(s*.021,u*.16));
      float age=smoothstep(300.,2700.,s);
      float outer=smoothstep(.50,1.,abs(u)/max(edge,.01));
      float mend=smoothstep(.58,.77,fb(vec2(s*.041+6.,u*.69))) * outer;
      float useBand=1.-smoothstep(.24,.85,
        abs(u/edge-.15*sin(s*.013)-.10*sin(s*.033)));
      float rough=clamp(orm.g+.055*outer-.075*mend-.035*useBand,.38,1.);
      float grazing=pow(1.-clamp(dot(N,normalize(cameraPosition-p)),0.,1.),3.);
      vec3 asphalt=stone*orm.r*(.94+.09*macro-.045*useBand-.10*mend);
      asphalt=mix(asphalt,asphalt*vec3(1.12,1.045,.96),outer*(.35+.45*age));
      asphalt+=vec3(.016,.019,.021)*grazing*(1.-rough)*(1.-orm.b);
      vec4 mask=vec4(0.);
      if(width>0. && t>=-.34 && t<width)
        mask=wpMask(wi,band,(t+.34)/(width+.34));
      asphalt*=1.+mask.a*.12;

      ${kind === 'road' ? `
        base=mix(base,asphalt,.96*region);
        ${weathered?`        // Three different uses of the same R01 pavement: a draining climb,
        // the uphill lookout bays on the left, and the lower cut on the right.
        float climb=smoothstep(205.,270.,s)*(1.-smoothstep(398.,470.,s));
        float bay=smoothstep(612.,653.,s)*(1.-smoothstep(753.,800.,s));
        float cut=smoothstep(1520.,1572.,s)*(1.-smoothstep(1625.,1690.,s));
        float sideDepth=edge-(bay>0.?-u:u);
        float reach=1.2+1.9*macro+.58*sin(s*.073+u*.24);
        float rim=1.-smoothstep(reach-.42,reach+.58,sideDepth);
        float seep=max(climb,max(bay,cut))*rim;
        base=mix(base,vec3(.177,.145,.105)*(.71+.60*macro),seep*(.36+.42*mend));
        float repair=bay*(1.-smoothstep(1.05,1.75,abs(sideDepth-2.7-.48*sin(s*.067))));
        base*=1.-repair*(.16+.25*smoothstep(.36,.61,macro));
        // One irregular, sealed longitudinal crack in the climbing wheel edge.
        float joint=abs(sideDepth-1.55-.47*sin((s-292.)*.095)-.25*(macro-.5));
        float aa=max(.035,fwidth(joint));
        float seal=(1.-smoothstep(.042,.042+aa,joint))*(1.-smoothstep(.14,.46,aa));
        base*=1.-.55*seal*climb*smoothstep(.23,.56,macro);`:``}
      ` : `
        vec3 host=base;
        if(u>legal && u>edge){
          float end=wpRow(wi,3.).x;
          float d=u-max(edge,legal);
          float field=smoothstep(.65,3.2,d)*(1.-smoothstep(end-4.,end,u))
                     *smoothstep(.875,.96,N.y);
          float contour=p.y*.49+.42*sin(s*.024)+.19*sin(s*.073);
          float swath=smoothstep(-.52,.38,sin(contour));
          float gap=smoothstep(.29,.60,fb(vec2(s*.018,d*.043)));
          host=mix(host,host*mix(vec3(.89,1.025,.88),vec3(1.18,1.13,.88),swath),
                   field*gap*.86);
        }
        if(u<0. && -u<${FIELD}.) {
          float foot=wpMask(wi,2.,-u/${FIELD}.).r;
          host*=1.-.24*foot;
        }
        vec3 chips=mix(vec3(.17,.155,.125),vec3(.31,.29,.22),macro);
        vec3 bed=mix(vec3(.105,.119,.078),vec3(.16,.154,.108),macro);
        float ground=max(0.,1.-mask.r-mask.g-mask.b);
        vec3 verge=mask.r*asphalt+mask.g*chips+mask.b*bed+ground*host;
        float outside=smoothstep(0.,.12,abs(u)-legal);
        base=mix(base,mix(host,verge,outside),region);
      `}
    }
  }
  `;
}

function patched(mesh, kind, uniforms,weathered) {
  const src = mesh.material;
  if (!src?.isShaderMaterial || !src.fragmentShader.includes(fogStart)) {
    throw Error(`WP01 unexpected Alpine diffuse/fog shader on ${mesh.name}`);
  }
  const m = src.clone();
  m.name = `WP01 | ${mesh.name}`;
  // ShaderMaterial.clone does not preserve custom compilation callbacks.
  m.onBeforeCompile = src.onBeforeCompile;
  m.onBeforeRender = src.onBeforeRender;
  const key = src.customProgramCacheKey();
  m.customProgramCacheKey = () => `${key}|wp01-v1-${kind}${weathered&&kind==='road'?'|r8-climb':''}`;
  Object.assign(m.uniforms, uniforms);
  m.fragmentShader = declarations + m.fragmentShader.replace(fogStart,
    layer(kind,weathered) + '\n' + fogStart);
  return m;
}

import { mountWorkingPasture } from './wp01b-working-pasture.mjs';
export async function mountPasture(ranch, road, root, signal, level = 1,weathered=false) {
  const trace=name=>{if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-pasture-'+name);};
  trace('survey-start');
  const survey = makeSurvey(ranch, road);
  trace('windbreak-start');
  const woods = windbreak(ranch, survey);
  trace('textures-request');
  const texture = new T.TextureLoader();
  const path = root + 'production-materials/upland-asphalt-';
  const images = await Promise.allSettled([
    texture.loadAsync(path + 'color.png'), texture.loadAsync(path + 'orm.png')
  ]);
  trace('textures-ready');
  const failed = images.find(r => r.status === 'rejected');
  if (failed || signal.aborted) {
    for (const r of images) if (r.status === 'fulfilled') r.value.dispose();
    if (failed) throw failed.reason;
    signal.throwIfAborted();
  }
  const [color, orm] = images.map(r => r.value);
  for (const t of [color, orm]) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.magFilter = T.LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
  }
  color.colorSpace = T.SRGBColorSpace;
  orm.colorSpace = T.NoColorSpace;
  trace('maps-start');
  const { table, masks } = bake(survey, woods.feet);
  trace('maps-ready');
  const uniforms = {
    wpTable: { value: table }, wpMasks: { value: masks },
    wpColor: { value: color }, wpOrm: { value: orm },
    wpExtent: { value: new T.Vector3(survey.first.z, survey.dz, survey.rows.length) }
  };
  const targets = [[survey.pavement, 'road'], [survey.shoulders, 'ground'],
    ...survey.land.map(m => [m, 'ground'])];
  const replacements = [];
  try {
    for (const [mesh, kind] of targets) {
      replacements.push([mesh, patched(mesh, kind, uniforms,weathered)]);
    }
  } catch (e) {
    for (const [, m] of replacements) m.dispose();
    for (const t of [color, orm, table, masks]) t.dispose();
    throw e;
  }
  for (const [mesh, m] of replacements) mesh.material = m;
  ranch.add(woods.group);

  const nearest = station => survey.rows.reduce((a, b) =>
    Math.abs(a.s - station) <= Math.abs(b.s - station) ? a : b);
  ranch.userData.wp01 = {
    meshes: targets.map(([m]) => m.name),
    windbreakGroups: woods.groups, crestCrowns: woods.crowns,
    wetRightRows: survey.rows.filter(r => r.right.drain > 0).length,
    checks: [0, CP1 - 400, PHOTO, CP1 - 200, CP1 - 13].map(station => {
      const r = nearest(station);
      return { requested: station, sampled: r.s, left: r.left, right: r.right };
    })
  };
  if (wildRidgeLocalQuery().get('wrWP01terrain')==='1') {
    const checks = [480,580,1260,1400,2448,2490,2524,2570,2608,2640].map(s=>{
     const r=nearest(s);
     const transects=[-1,1].map(side=>Array.from({length:24},(_,i)=>{
      const offset=side*(10+i*2), x=r.x+offset*r.rx,z=r.z+offset*r.rz,h=survey.ground(x,z);
      return h?[+(h.y-r.y).toFixed(2),+h.ny.toFixed(2)]:null;
     }));
     return {s:r.s,existing:[r.left,r.right],transects};
    });
    console.info('WR WP01 terrain '+JSON.stringify(checks));
  }
  trace('material-bind-ready');
  if (level === 2) {
    const original=()=>mountWorkingPasture(ranch,survey,{signal});
    let candidate;
    if(import.meta.env.VITE_WR_WORKING_PASTURE_CAPTURE==='1'||import.meta.env.VITE_WR_WORKING_PASTURE_BAKE==='1'){
      const {mountBakedWorkingPasture}=await import('./wr-working-pasture-bake.mjs');
      candidate=await mountBakedWorkingPasture(ranch,survey,root,signal,original);
    }else candidate=original();
    ranch.userData.wp01.workingPasture = candidate.stats;
    const { gate, batches, triangles, rejects, parcels, stands } = candidate.stats;
    console.info('WR WP01B '+JSON.stringify({gate,batches,triangles,rejects,parcels,fence:candidate.stats.paddockFence,stands:stands.length}));
  }
  return ranch.userData.wp01;
}
