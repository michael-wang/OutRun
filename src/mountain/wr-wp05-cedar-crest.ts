import {wildRidgeLocalQuery} from './wr-local-query';
// src/mountain/wr-wp05-cedar-crest.ts
import * as T from 'three';
import trees from '../generated/roadside-trees.json';
import yard from '../../content/stages/mountain/R05-bridge-yard.layout.json';
import { highwayCenter, integration, sample, stationAtZ } from './canyon-road';

const NAME = 'WP05 | Cedar climb and bridge maintenance';
const START = 6550; // Race station. Bridge and GLB coordinates below use route Z.
const CELL = 16;
const MAX_TRIS = 60_000;
const MAX_BATCHES = 8;
const TAU = 2 * Math.PI;

type Kind = 'pine' | 'duff' | 'shale' | 'wash' | 'gravel' | 'rack';
type Site = {
  kind: Kind;
  x: number;
  z: number;
  angle: number; // Long axis in XZ, measured from +X toward +Z.
  length: number; // Horizontal half-length, or crown radius for a pine.
  width: number;
  height: number;
  seed: number;
};
type Rooted = Site & { y: number };
type Rect = { x0: number; x1: number; z0: number; z1: number };
type Face = Rect & {
  ax: number; ay: number; az: number;
  ux: number; uy: number; uz: number;
  vx: number; vy: number; vz: number;
  det: number; slope: number; low: number; high: number;
};
type Guard = { bounds: Rect; low: number; high: number; margin: number };
type Bucket = { land: Face[]; solid: Face[]; guards: Guard[] };
type Patch = { xyz: number[]; rgb: number[]; indices: number[] };

const patch = (): Patch => ({ xyz: [], rgb: [], indices: [] });
const around = (x: number, z: number, r: number): Rect =>
  ({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
const overlaps = (a: Rect, b: Rect) =>
  a.x0 <= b.x1 && a.x1 >= b.x0 && a.z0 <= b.z1 && a.z1 >= b.z0;
const expand = (r: Rect, d: number): Rect =>
  ({ x0: r.x0 - d, x1: r.x1 + d, z0: r.z0 - d, z1: r.z1 + d });
const footprint = (b: T.Box3): Rect =>
  ({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z });

function random(i: number) {
  let k = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}

function offset(s: Site, along: number, across: number) {
  const c = Math.cos(s.angle), t = Math.sin(s.angle);
  return { x: s.x + along * c - across * t, z: s.z + along * t + across * c };
}

function meshBounds(o: T.Mesh, matrix: T.Matrix4) {
  const g = o.geometry;
  // Read native buffers without changing their cached bounds.
  const box = g.boundingBox?.clone() ?? new T.Box3().setFromBufferAttribute(
    g.getAttribute('position') as T.BufferAttribute,
  );
  return box.applyMatrix4(matrix);
}

function galleryMouth(world: T.Object3D, inverse: T.Matrix4, startZ: number, deckZ: number) {
  let mouth = Infinity;
  const matrix = new T.Matrix4();
  world.traverseVisible(o => {
    if (!(o instanceof T.Mesh) || !o.geometry.getAttribute('position')) return;
    let name = '';
    for (let p: T.Object3D | null = o; p && p !== world; p = p.parent) name += ' ' + p.name;
    if (!/gallery|rock[\s_-]*shed|明隧道/i.test(name) ||
        /sign|warning|marker|advance|approach/i.test(name)) return;
    matrix.multiplyMatrices(inverse, o.matrixWorld);
    const b = meshBounds(o, matrix);
    if (b.max.z < startZ || b.min.z > deckZ || b.max.z - b.min.z > 450) return;
    const road = sample(stationAtZ(Math.max(startZ, b.min.z)));
    if (road.x >= b.min.x - 24 && road.x <= b.max.x + 24) mouth = Math.min(mouth, b.min.z);
  });
  return Number.isFinite(mouth) ? mouth : undefined;
}

function candidates(mouthS: number, yardX: number, yardZ: number) {
  const sites: Site[] = [];
  function roadside(kind: Kind, s: number, u: number, turn: number,
    length: number, width: number, height: number, seed: number) {
    const p = sample(s), c = Math.cos(p.heading), t = Math.sin(p.heading);
    sites.push({ kind, x: p.x - c * u, z: p.z - t * u,
      angle: Math.PI / 2 + p.heading + turn, length, width, height, seed });
  }

  // Colonies have a tall back row and a broken, lower toe. Offset the
  // opposite bank's colonies by half a clearing so the road never has rows.
  const span = mouthS - START;
  const colonies = Math.max(0, Math.ceil(span / 57));
  for (let i = 0; i < colonies; i++) {
    const seed = 7001 + i * 197;
    const s = START + 17 + i * 57 + 10 * random(seed);
    const progress = T.MathUtils.clamp((s - START) / Math.max(1, span), 0, 1);
    const opening = T.MathUtils.smoothstep(progress, .48, .95);
    const side = i % 3 === 1 ? -1 : 1;
    const back = 36 + 15 * random(seed + 1);
    for (let j = 0; j < 10; j++) {
      const k = seed + 11 * j;
      const near = j < 4;
      const d = s + (random(k + 2) - .5) * 45;
      const u = side * ((near ? 23 : back) + 11 * (random(k + 3) - .5));
      if (d < START + 7 || d > mouthS - 8) continue;
      if (j < 7 && d < mouthS - 36 && random(k + 4) > opening * .94) {
        const h = (near ? 8 : 15) * (.77 + .53 * random(k + 5)) * (1 - opening * .38);
        roadside('pine', d, u, random(k + 6) * TAU, h * .245, h * .245, h, k);
      }
      const rocky = random(k + 7) < .14 + .81 * opening;
      roadside(rocky ? 'shale' : 'duff', d, u - side * (near ? 1 : 5),
        (random(k + 8) - .5) * 1.15, 3.2 + random(k + 9) * 3.4,
        1.4 + random(k + 10) * 1.25, rocky ? .62 : .23, k + 32000);
    }
    // A short broken run of scour and deposited stone, with untouched
    // ground between runs. The final orientation follows the sampled fall.
    if (i % 3 === 2 || opening > .72) {
      for (let j = 0; j < 4; j++) {
        const d = s + j * 3.4;
        if (d < mouthS - 8) roadside('wash', d, side * (19 + j * 3.1),
          side * .62, 2.7, .95, .20, seed + 40000 + j);
      }
    }
  }

  // Dress the outside lip of the authored yard. The central apron, cable
  // reel, chest and their approach remain available with AP07 on or off.
  const road = sample(stationAtZ(yardZ));
  const out = yardX < road.x ? -1 : 1;
  for (let i = 0; i < 30; i++) {
    const k = 65000 + 17 * i;
    sites.push({ kind: 'gravel', x: yardX + out * (7 + 8 * random(k)),
      z: yardZ - 18 + 36 * random(k + 1), angle: Math.PI / 2 + .22 * (random(k + 2) - .5),
      length: 2.1 + 2.4 * random(k + 3), width: .65 + .72 * random(k + 4),
      height: .10, seed: k });
  }
  // Alternatives for ONE rack of replacement suspension hangers.
  for (const dx of [10, 13.5, 16]) for (const dz of [-6, 2, 9, -12]) {
    sites.push({ kind: 'rack', x: yardX + out * dx, z: yardZ + dz,
      angle: Math.PI / 2 + .08, length: 3.45, width: 1.1, height: 1.75, seed: 67000 });
  }
  return sites;
}

function makeIndex(world: T.Object3D, inverse: T.Matrix4, sites: Site[],
  startZ: number, endZ: number, signal: AbortSignal) {
  const cells = new Map<string, Bucket>();
  const area: Rect = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  const key = (x: number, z: number) => `${x}/${z}`;
  function each(r: Rect, visit: (x: number, z: number) => void) {
    for (let z = Math.floor(r.z0 / CELL); z <= Math.floor(r.z1 / CELL); z++)
      for (let x = Math.floor(r.x0 / CELL); x <= Math.floor(r.x1 / CELL); x++) visit(x, z);
  }
  for (const site of sites) {
    const r = around(site.x, site.z, site.length + 8);
    area.x0 = Math.min(area.x0, r.x0); area.x1 = Math.max(area.x1, r.x1);
    area.z0 = Math.min(area.z0, r.z0); area.z1 = Math.max(area.z1, r.z1);
    each(r, (x, z) => {
      const id = key(x, z);
      if (!cells.has(id)) cells.set(id, { land: [], solid: [], guards: [] });
    });
  }

  let refs = 0, scanned = 0, groundFaces = 0;
  const sources = new Set<string>();
  function buckets(r: Rect, fn: (b: Bucket) => void) {
    if (!overlaps(area, r)) return;
    each({ x0: Math.max(r.x0, area.x0), x1: Math.min(r.x1, area.x1),
      z0: Math.max(r.z0, area.z0), z1: Math.min(r.z1, area.z1) }, (x, z) => {
      const b = cells.get(key(x, z));
      if (b) fn(b);
    });
  }
  function countRef() {
    if (++refs > 1_250_000) throw Error('WP05 stopped at spatial index reference limit');
  }
  function guard(r: Rect, low = -Infinity, high = Infinity, margin = 0) {
    const entry = { bounds: expand(r, margin), low, high, margin };
    buckets(entry.bounds, b => { countRef(); b.guards.push(entry); });
  }

  // Sweep in route Z. Using both endpoints catches nearby bends even when
  // an offset candidate projects back onto a different station.
  const clearance = Math.max(7.4, yard.minRoadEdgeClearanceM + .4);
  for (let z = Math.floor(startZ - 90); z < endZ + 90; z += 2) {
    const a = sample(stationAtZ(z)), b = sample(stationAtZ(z + 2));
    const radius = Math.max(a.leftHalf, a.rightHalf, b.leftHalf, b.rightHalf)
      + Math.max(a.shoulder, b.shoulder) + clearance;
    const swept = (ax: number, az: number, bx: number, bz: number, r: number) =>
      expand({ x0: Math.min(ax, bx), x1: Math.max(ax, bx),
        z0: Math.min(az, bz), z1: Math.max(az, bz) }, r);
    guard(swept(a.x, a.z, b.x, b.z, radius));
    const h = highwayCenter(z), j = highwayCenter(z + 2);
    guard(swept(h.x, z, j.x, z + 2, Math.max(8, radius - clearance) + clearance));
  }

  const cedar = world.getObjectByName('Wild Ridge cedar');
  const crest = world.getObjectByName('Wild Ridge crest');
  const joints = world.getObjectByName('Wild Ridge joints');
  const landRoots = new Set<T.Object3D>();
  for (const tile of [cedar, crest]) {
    const terrain = tile?.getObjectByName('Terrain');
    if (terrain) landRoots.add(terrain);
  }
  joints?.traverse(o => {
    if (/^cedar_to_crest_graded_bank(?:_|$)/i.test(o.name)) landRoots.add(o);
  });

  const forbidden = /water|riverbed|channel|asphalt|pavement|roadway|road.?bed|collision|deck|skirt|backdrop|underside/i;
  const cue = /sign|warning|arrow|flag|marker|checkpoint|gallery|portal|hanger|guardrail|fence|collision/i;
  const matrix = new T.Matrix4(), instance = new T.Matrix4(), placed = new T.Matrix4();
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();

  world.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    const g = o.geometry, pos = g.getAttribute('position');
    if (!pos) return;
    let nativeLand = false, visible = true, names = '';
    for (let p: T.Object3D | null = o; p && p !== world; p = p.parent) {
      nativeLand ||= landRoots.has(p);
      visible &&= p.visible;
      names += ` ${p.name} ${String(p.userData.name ?? '')}`;
    }
    const collider = /colli(?:sion|der)/i.test(names);
    if (!visible && !collider) return;
    const materials: T.Material[] = Array.isArray(o.material) ? o.material : [o.material];
    const margin = cue.test(names) || materials.some(m => cue.test(m.name)) ? 4.5 : .65;
    matrix.multiplyMatrices(inverse, o.matrixWorld);

    if (o instanceof T.InstancedMesh) {
      const local = meshBounds(o, new T.Matrix4());
      const box = new T.Box3();
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, instance);
        box.copy(local).applyMatrix4(placed.multiplyMatrices(matrix, instance));
        guard(footprint(box), box.min.y, box.max.y, margin);
      }
      return;
    }
    const box = meshBounds(o, matrix), bounds = footprint(box);
    if (!overlaps(expand(bounds, margin), area)) return;
    if (!nativeLand && bounds.x1 - bounds.x0 < 20 && bounds.z1 - bounds.z0 < 20) {
      guard(bounds, box.min.y, box.max.y, margin);
      return;
    }

    const total = g.index?.count ?? pos.count;
    const groups = Array.isArray(o.material) ? g.groups : [{ start: 0, count: total, materialIndex: 0 }];
    const read = (v: T.Vector3, i: number) =>
      v.fromBufferAttribute(pos, g.index?.getX(i) ?? i).applyMatrix4(matrix);
    for (const group of groups) {
      const m = materials[group.materialIndex ?? 0];
      if (!m || (!m.visible && !collider)) continue;
      const land = nativeLand && visible && !m.transparent && !forbidden.test(names + ' ' + m.name)
        && !cue.test(names + ' ' + m.name);
      const first = Math.max(group.start, g.drawRange.start);
      const last = Math.min(total, group.start + group.count, g.drawRange.start + g.drawRange.count);
      for (let i = first; i + 2 < last; i += 3) {
        if (++scanned > 2_000_000) throw Error('WP05 stopped at source triangle limit');
        if ((scanned & 8191) === 0) signal.throwIfAborted();
        read(a, i); read(b, i + 1); read(c, i + 2);
        const r: Rect = { x0: Math.min(a.x, b.x, c.x), x1: Math.max(a.x, b.x, c.x),
          z0: Math.min(a.z, b.z, c.z), z1: Math.max(a.z, b.z, c.z) };
        if (!overlaps(expand(r, margin), area)) continue;
        const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
        const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
        const det = ux * vz - uz * vx;
        const f: Face = { ...r, ax: a.x, ay: a.y, az: a.z, ux, uy, uz, vx, vy, vz, det,
          slope: Math.hypot(uy * vz - uz * vy, ux * vy - uy * vx) / Math.abs(det),
          low: Math.min(a.y, b.y, c.y), high: Math.max(a.y, b.y, c.y) };
        if (land && det < -1e-8) {
          groundFaces++;
          sources.add(o.name);
          buckets(r, cell => { countRef(); cell.land.push(f); });
        } else {
          // Keep each triangle's footprint, including vertical collision
          // faces. A single AABB for a whole road or forest would erase banks.
          buckets(expand(r, margin), cell => { countRef(); cell.solid.push(f); });
          if (margin > 1) guard(r, f.low, f.high, margin);
        }
      }
    }
  });

  function ground(x: number, z: number) {
    const cell = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    let y = -Infinity, slope = Infinity;
    if (cell) for (const f of cell.land) {
      if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
      const dx = x - f.ax, dz = z - f.az;
      const u = (dx * f.vz - dz * f.vx) / f.det;
      const v = (f.ux * dz - f.uz * dx) / f.det;
      if (u < -1e-7 || v < -1e-7 || u + v > 1.0000001) continue;
      const h = f.ay + u * f.uy + v * f.vy;
      if (h > y) { y = h; slope = f.slope; }
    }
    return { y, slope };
  }

  // Separating axes for a projected triangle and a footprint rectangle.
  // The X/Z axes are already tested by the bounding boxes.
  function touches(f: Face, r: Rect) {
    if (!overlaps(f, r)) return false;
    const x = f.ax - (r.x0 + r.x1) / 2, z = f.az - (r.z0 + r.z1) / 2;
    const hx = (r.x1 - r.x0) / 2, hz = (r.z1 - r.z0) / 2;
    function apart(nx: number, nz: number) {
      const a = x * nx + z * nz, b = a + f.ux * nx + f.uz * nz;
      const c = a + f.vx * nx + f.vz * nz, extent = hx * Math.abs(nx) + hz * Math.abs(nz);
      return Math.min(a, b, c) > extent || Math.max(a, b, c) < -extent;
    }
    return !apart(-f.uz, f.ux) && !apart(-f.vz, f.vx) && !apart(f.uz - f.vz, f.vx - f.ux);
  }

  function blocked(r: Rect, low: number, high: number, maxSlope: number) {
    let hit = false;
    buckets(r, cell => {
      if (hit) return;
      hit = cell.guards.some(g => g.low <= high && g.high >= low && overlaps(r, g.bounds))
        || cell.solid.some(f => f.low <= high && f.high >= low && touches(f, r))
        || cell.land.some(f => f.slope > maxSlope && f.high >= low && f.low <= high && touches(f, r));
    });
    return hit;
  }
  return { ground, blocked, groundFaces, sources: [...sources], cells: cells.size, refs, scanned };
}

function addVertex(p: Patch, x: number, y: number, z: number, color: T.Color) {
  const id = p.xyz.length / 3;
  p.xyz.push(x, y, z);
  p.rgb.push(color.r, color.g, color.b);
  return id;
}

function makeGeometry(p: Patch) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p.xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(p.rgb, 3));
  g.setIndex(p.indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

type Index = ReturnType<typeof makeIndex>;
const counts = () => ({ pine: 0, duff: 0, shale: 0, wash: 0, gravel: 0, rack: 0 });

// Two draped rings. The outer ring slips into the ground. Washes have a
// dark central bed and a raised stony lip. Duff supports folded fern fronds.
function buildLens(s: Rooted, index: Index) {
  const p = patch(), gravel = s.kind === 'gravel', wash = s.kind === 'wash';
  const duff = s.kind === 'duff';
  const dark = new T.Color(duff ? 0x514734 : wash ? 0x65594c : gravel ? 0x83715d : 0x796d5e);
  const light = new T.Color(duff ? 0x838052 : gravel ? 0xafa18a : 0xad9981);
  const tone = new T.Color();
  const center = addVertex(p, s.x, s.y + (wash ? .035 : s.height * .56), s.z, dark);
  const sides = 10;
  for (let ring = 0; ring < 2; ring++) for (let j = 0; j < sides; j++) {
    const a = TAU * j / sides, rim = .78 + .22 * random(s.seed + j * 13);
    const distance = ring ? rim : rim * .53;
    const q = offset(s, Math.cos(a) * s.length * distance, Math.sin(a) * s.width * distance);
    const h = index.ground(q.x, q.z);
    if (!Number.isFinite(h.y) || h.slope > .84) return;
    const lift = ring ? -.035 : s.height * (.43 + .54 * random(s.seed + 17 + j));
    tone.copy(dark).lerp(light, ring ? .20 : .38 + .47 * random(s.seed + j + 92));
    addVertex(p, q.x, h.y + lift, q.z, tone);
  }
  for (let j = 0; j < sides; j++) {
    const a = 1 + j, b = 1 + (j + 1) % sides;
    p.indices.push(center, b, a, a, b, a + sides, b, b + sides, a + sides);
  }

  if (duff) {
    // Three fans of arching sword ferns, with a midrib and drooping tips.
    for (let n = 0; n < 3; n++) {
      const q = offset(s, (n - 1) * s.length * .42, (random(s.seed + n) - .5) * .6);
      const base = index.ground(q.x, q.z).y;
      if (!Number.isFinite(base)) return;
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4 + s.angle + n, c = Math.cos(a), t = Math.sin(a);
        const l = .73 + .69 * random(s.seed + 7 * n + j), w = l * .17;
        const root = addVertex(p, q.x, base + .04, q.z, tone.setHex(0x46563b));
        addVertex(p, q.x + c*l*.52 - t*w, base + l*.54, q.z + t*l*.52 + c*w, tone.setHex(0x738152));
        addVertex(p, q.x + c*l*.55, base + l*.72, q.z + t*l*.55, tone.setHex(0xa0a56a));
        addVertex(p, q.x + c*l*.52 + t*w, base + l*.54, q.z + t*l*.52 - c*w, tone.setHex(0x617449));
        addVertex(p, q.x + c*l, base + l*.40, q.z + t*l, tone.setHex(0x929862));
        p.indices.push(root, root+1, root+2, root, root+2, root+3,
          root+1, root+4, root+2, root+2, root+4, root+3);
      }
    }
  } else {
    // Broken shale plates, gravel aggregate or angular stones on one bank
    // of the wash. Their sizes form a readable edge in the chase view.
    for (let j = 0; j < 6; j++) {
      const k = s.seed + j * 29;
      const q = offset(s, (random(k) - .5) * s.length * 1.38,
        wash ? .45 * s.width : (random(k + 1) - .5) * s.width);
      const base = index.ground(q.x, q.z).y;
      if (!Number.isFinite(base)) return;
      const l = (gravel ? .21 : wash ? .40 : .91) * (.66 + .65 * random(k + 2));
      const w = l * .53, h = l * .55;
      const top = addVertex(p, q.x + .13*l, base + s.height*.58 + h, q.z,
        tone.copy(light).multiplyScalar(.97));
      for (let v = 0; v < 5; v++) {
        const a = s.angle + v * TAU / 5;
        const x = q.x + Math.cos(a) * l, z = q.z + Math.sin(a) * w;
        const floor = index.ground(x, z).y;
        if (!Number.isFinite(floor)) return;
        addVertex(p, x, floor - .035, z, tone.copy(dark).lerp(light, .16 + .22*random(k + v)));
      }
      for (let v = 0; v < 5; v++) p.indices.push(top, top + 1 + (v + 1) % 5, top + 1 + v);
    }
  }
  return p;
}

function append(dst: Patch, src: Patch) {
  const first = dst.xyz.length / 3;
  for (const n of src.xyz) dst.xyz.push(n);
  for (const n of src.rgb) dst.rgb.push(n);
  for (const n of src.indices) dst.indices.push(first + n);
}

// A single trestle with galvanized hanger bars and forged eyes. All four
// feet land independently. Both bearers share a level working height.
function buildRack(s: Rooted, index: Index) {
  const p = patch(), up = new T.Vector3(0, 1, 0);
  const feet = [-1.85, 1.85].flatMap(u => [-.73, .73].map(v => offset(s, u, v)));
  const heights = feet.map(q => index.ground(q.x, q.z).y);
  if (!heights.every(Number.isFinite) || Math.max(...heights) - Math.min(...heights) > .65) return;
  const railY = Math.max(...heights) + .88;
  const wood = 0x8c7051, steel = 0x798084, end = 0xa78863;
  const at = (u: number, y: number, v: number) => {
    const q = offset(s, u, v);
    return new T.Vector3(q.x, y, q.z);
  };
  function tube(a: T.Vector3, b: T.Vector3, r: number, sides: number, color: number) {
    const axis = b.clone().sub(a).normalize();
    const normal = axis.clone().cross(Math.abs(axis.y) < .9 ? up : new T.Vector3(1, 0, 0)).normalize();
    const other = axis.clone().cross(normal);
    const first = p.xyz.length / 3;
    for (const origin of [a, b]) for (let i = 0; i < sides; i++) {
      const theta = i * TAU / sides;
      const q = origin.clone().addScaledVector(normal, r * Math.cos(theta))
        .addScaledVector(other, r * Math.sin(theta));
      const tone = new T.Color(color).multiplyScalar(.86 + .18 * (q.y >= origin.y ? 1 : 0));
      addVertex(p, q.x, q.y, q.z, tone);
    }
    for (let i = 0; i < sides; i++) {
      const j = first + i, k = first + (i + 1) % sides;
      p.indices.push(j, k, j + sides, k, k + sides, j + sides);
    }
    for (let i = 1; i < sides - 1; i++) {
      p.indices.push(first, first+i+1, first+i, first+sides, first+sides+i, first+sides+i+1);
    }
  }
  for (const [i, u] of [-1.85, 1.85].entries()) {
    for (const [j, v] of [-.73, .73].entries()) {
      tube(at(u, heights[2*i+j] - .055, v), at(u, railY, v*.72), .14, 4, wood);
    }
    tube(at(u, railY, -.94), at(u, railY, .94), .15, 4, wood);
  }
  for (let i = 0; i < 4; i++) {
    const v = -.56 + i*.37, y = railY + .21;
    tube(at(-2.83, y, v), at(2.73, y, v), .088, 7, steel);
    for (let j = 0; j < 8; j++) {
      const eye = (n: number) => at(2.94 + .22*Math.cos(n*TAU/8), y + .22*Math.sin(n*TAU/8), v);
      tube(eye(j), eye(j+1), .066, 5, end);
    }
  }
  return p;
}

export async function mountCedarCrestWP05(world: T.Object3D, signal: AbortSignal) {
  const layer = new T.Group();
  layer.name = NAME;
  const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>();
  const textures = new Map<string, T.Texture>(), instances: T.InstancedMesh[] = [];
  const stats = {
    status: 'disabled', candidates: 0, placed: counts(),
    rejected: { ground: 0, slope: 0, clearance: 0, overlap: 0, budget: 0, extent: 0 },
    missing: [] as string[], galleryReference: '', galleryMouthStation: 0,
    deckStartZ: 0, deckEndZ: 0, sourceMeshes: [] as string[],
    indexedGroundFaces: 0, cells: 0, references: 0, scanned: 0, triangles: 0, batches: 0,
  };
  const dispose = () => {
    signal.removeEventListener('abort', dispose);
    layer.removeFromParent();
    for (const o of instances) o.dispose();
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures.values()) t.dispose();
    instances.length = 0;
    geometries.clear(); materials.clear(); textures.clear();
  };
  const result = () => ({ ...stats, dispose });
  if (!import.meta.env.DEV || typeof location === 'undefined' ||
      wildRidgeLocalQuery().get('wrWP05') !== '1') return result();
  signal.throwIfAborted();
  if (!integration) { stats.status = 'integrated-route-required'; return result(); }
  if (world.getObjectByName(NAME)) throw Error('WP05 already mounted');

  try {
    world.updateWorldMatrix(true, true);
    const inverse = world.matrixWorld.clone().invert();
    const bridge = integration.bridge;
    const startZ = sample(START).z, deckStart = bridge.z + bridge.start, deckEnd = bridge.z + bridge.end;
    const yardX = bridge.x + yard.anchorCrestXZ[0], yardZ = bridge.z + yard.anchorCrestXZ[1];
    const mouth = galleryMouth(world, inverse, startZ, deckStart);
    const crestEntry = integration.regions.find(r => r.id === 'crest')?.entryZ;
    const cedarJoint = integration.joints.find(j => j.end === crestEntry);
    if (!cedarJoint) throw Error('WP05 missing cedar-to-crest joint');
    // An unrecognized gallery name ends dressing conservatively at the R04
    // joint entrance. It is reported for inspection in the returned stats.
    const lastForestZ = Math.min(mouth ?? cedarJoint.start, deckStart - 160);
    const mouthS = stationAtZ(lastForestZ);
    stats.galleryReference = mouth === undefined ? 'R04 joint fallback' : 'loaded gallery geometry';
    stats.galleryMouthStation = mouthS;
    stats.deckStartZ = deckStart; stats.deckEndZ = deckEnd;
    const sites = candidates(mouthS, yardX, yardZ);
    stats.candidates = sites.length;
    const index = makeIndex(world, inverse, sites, startZ, yardZ + 25, signal);
    Object.assign(stats, { sourceMeshes: index.sources, indexedGroundFaces: index.groundFaces,
      cells: index.cells, references: index.refs, scanned: index.scanned });

    if (!index.groundFaces) {
      stats.status = 'no-native-ground';
      stats.rejected.ground = sites.length;
      return result();
    }

    const pine = trees.RoadPine.parts;
    const pineTris = pine.reduce((sum, part) => sum + part.index.length / 3, 0);
    let pineRadius = 0, bottom = Infinity, top = -Infinity;
    for (const part of pine) for (let i = 0; i < part.position.length; i += 3) {
      pineRadius = Math.max(pineRadius, Math.hypot(part.position[i], part.position[i+2]));
      bottom = Math.min(bottom, part.position[i+1]); top = Math.max(top, part.position[i+1]);
    }
    if (!(pineTris > 0 && pineRadius > 0 && top > bottom) || pine.length + 3 > MAX_BATCHES)
      throw Error('WP05 RoadPine source exceeds batch budget or has invalid dimensions');

    const climb = patch(), mouthBank = patch(), landing = patch(), stands: Rooted[] = [];
    const occupied: Rooted[] = [];
    let treeFaces = 0;
    // Stable shuffled order distributes any budget cuts along the climb.
    // Process the rack first so gravel can gather around its working space.
    const priority = (s: Site) => s.kind === 'rack' ? 0 : s.kind === 'pine' ? 1 : 2;
    sites.sort((a, b) => priority(a) - priority(b) || random(a.seed + 93) - random(b.seed + 93));
    for (const s of sites) {
      signal.throwIfAborted();
      if (s.kind === 'rack' && stats.placed.rack) { stats.rejected.overlap++; continue; }
      const isYard = s.kind === 'rack' || s.kind === 'gravel';
      // Includes protruding fronds, stone bases, hanger eyes and end caps.
      const radius = s.kind === 'pine' ? s.length : Math.hypot(s.length, s.width) + .9;
      const bounds = around(s.x, s.z, radius + .55);
      if ((!isYard && (bounds.z0 < startZ || bounds.z1 >= lastForestZ)) ||
          (isYard && bounds.z0 < deckEnd + 20)) { stats.rejected.extent++; continue; }
      if (isYard && yard.fixtures.some(f => {
        const [x, z] = f.localAnchorXZ;
        return Math.hypot(s.x - yardX - x, s.z - yardZ - z) < radius + 3.6;
      })) { stats.rejected.clearance++; continue; }

      const center = index.ground(s.x, s.z), y = center.y;
      if (!Number.isFinite(y)) { stats.rejected.ground++; continue; }
      const maxSlope = isYard ? .35 : s.kind === 'pine' ? .73 : .84;
      const roadY = sample(stationAtZ(s.z)).y;
      if (center.slope > maxSlope || y < roadY - (isYard ? 4 : 9) || y > roadY + (isYard ? 5 : 37)) {
        stats.rejected.slope++; continue;
      }
      if (s.kind === 'wash') {
        const east = index.ground(s.x + .65, s.z).y, west = index.ground(s.x - .65, s.z).y;
        const north = index.ground(s.x, s.z + .65).y, south = index.ground(s.x, s.z - .65).y;
        if (![east, west, north, south].every(Number.isFinite)) { stats.rejected.ground++; continue; }
        if (Math.hypot(west-east, south-north) > .08) s.angle = Math.atan2(south-north, west-east);
      }
      let low = y, high = y, missingGround = false, steep = false;
      for (const fraction of [.5, 1]) for (let j = 0; j < 8; j++) {
        const a = TAU*j/8, q = offset(s, fraction*s.length*Math.cos(a), fraction*s.width*Math.sin(a));
        const h = index.ground(q.x, q.z);
        if (!Number.isFinite(h.y)) { missingGround = true; continue; }
        if (h.slope > maxSlope || Math.abs(h.y-y) > .24 + maxSlope*Math.hypot(q.x-s.x, q.z-s.z)) steep = true;
        low = Math.min(low, h.y); high = Math.max(high, h.y);
      }
      if (missingGround) { stats.rejected.ground++; continue; }
      if (steep) { stats.rejected.slope++; continue; }
      if (index.blocked(bounds, low - .55, high + Math.max(1.6, s.height) + .5, maxSlope)) {
        stats.rejected.clearance++; continue;
      }
      if (occupied.some(p => {
        // Duff may grow underneath a pine. Keep trunk bases, rack feet and
        // adjacent lenses clear, even when the original candidates coincide.
        const pineFloorPair = (p.kind === 'pine') !== (s.kind === 'pine');
        const distance = pineFloorPair ? .95 :
          p.kind === 'rack' || s.kind === 'rack' ? p.length + s.length :
          (p.width + s.width) * .92;
        return Math.hypot(p.x-s.x, p.z-s.z) < distance;
      })) { stats.rejected.overlap++; continue; }
      const rooted: Rooted = { ...s, y };
      if (s.kind === 'pine') {
        if (treeFaces + pineTris > 33_000 || stats.triangles + pineTris > MAX_TRIS) {
          stats.rejected.budget++; continue;
        }
        stands.push(rooted);
        treeFaces += pineTris;
        stats.triangles += pineTris;
      } else {
        const part = s.kind === 'rack' ? buildRack(rooted, index) : buildLens(rooted, index);
        if (!part) { stats.rejected.ground++; continue; }
        const tris = part.indices.length / 3;
        if (stats.triangles + tris > MAX_TRIS) { stats.rejected.budget++; continue; }
        append(isYard ? landing : s.z < (startZ + lastForestZ)/2 ? climb : mouthBank, part);
        stats.triangles += tris;
      }
      occupied.push(rooted);
      stats.placed[s.kind]++;
    }

    for (const kind of Object.keys(stats.placed) as Kind[]) if (!stats.placed[kind]) stats.missing.push(kind);
    if (!stats.triangles) { stats.status = 'no-safe-footprints'; return result(); }

    const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    materials.add(matte);
    for (const [data, label] of [
      [climb, 'Needle banks and fern colonies'], [mouthBank, 'Gallery shale and drainage'],
      [landing, 'Yard gravel and spare suspension hangers'],
    ] as const) {
      if (!data.indices.length) continue;
      const g = makeGeometry(data);
      geometries.add(g);
      const mesh = new T.Mesh(g, matte);
      mesh.name = `WP05 | ${label}`;
      mesh.receiveShadow = true;
      layer.add(mesh);
    }
    if (stands.length) {
      const loader = new T.TextureLoader(), pose = new T.Object3D(), tone = new T.Color();
      for (const [i, part] of pine.entries()) {
        signal.throwIfAborted();
        let map = textures.get(part.texture);
        if (!map) {
          map = await loader.loadAsync(import.meta.env.BASE_URL + 'assets/coast-nature/' + part.texture);
          textures.set(part.texture, map);
          signal.throwIfAborted();
          map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
        }
        const g = new T.BufferGeometry();
        geometries.add(g);
        g.setAttribute('position', new T.Float32BufferAttribute(part.position, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(part.uv, 2));
        g.setIndex(part.index);
        const rgb: number[] = [];
        const shadow = new T.Color(i ? 0x98aaa0 : 0xab9987);
        const dawn = new T.Color(i ? 0xd1c9a6 : 0xd9bd99);
        for (let j = 0; j < part.position.length; j += 3) {
          const t = (part.position[j+1] - bottom) / (top - bottom);
          tone.copy(shadow).lerp(dawn, T.MathUtils.smoothstep(t, .16, .98));
          rgb.push(tone.r, tone.g, tone.b);
        }
        g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
        g.computeVertexNormals();
        const material = new T.MeshLambertMaterial({ map, vertexColors: true,
          side: i ? T.DoubleSide : T.FrontSide, alphaTest: i ? .47 : 0 });
        materials.add(material);
        const mesh = new T.InstancedMesh(g, material, stands.length);
        instances.push(mesh);
        for (const [j, tree] of stands.entries()) {
          const sy = tree.height / (top - bottom), sx = tree.width / pineRadius;
          pose.position.set(tree.x, tree.y - bottom*sy - .12, tree.z);
          pose.rotation.set(0, tree.angle, 0);
          pose.scale.set(sx, sy, sx);
          pose.updateMatrix();
          mesh.setMatrixAt(j, pose.matrix);
          const value = .85 + .15*random(tree.seed+71);
          mesh.setColorAt(j, tone.setRGB(value, value*.99, value*.96));
        }
        mesh.name = `WP05 | RoadPine ${i}`;
        mesh.computeBoundingSphere();
        layer.add(mesh);
      }
    }

    let measured = 0;
    for (const child of layer.children) if (child instanceof T.Mesh) {
      const g = child.geometry;
      measured += (g.index?.count ?? g.getAttribute('position').count) / 3
        * (child instanceof T.InstancedMesh ? child.count : 1);
    }
    stats.batches = layer.children.length;
    if (measured !== stats.triangles || measured > MAX_TRIS || stats.batches > MAX_BATCHES)
      throw Error(`WP05 budget mismatch (${measured} triangles, ${stats.batches} batches)`);
    signal.throwIfAborted();
    if (world.getObjectByName(NAME)) throw Error('WP05 concurrent mount');
    world.add(layer);
    signal.addEventListener('abort', dispose, { once: true });
    stats.status = stats.missing.length || mouth === undefined ? 'partial' : 'mounted';
    return result();
  } catch (error) {
    dispose();
    throw error;
  }
}
