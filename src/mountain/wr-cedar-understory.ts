import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {r8Art} from './canyon-road';
import { FINISH, bypassAt, halfForSide, highwayCenter, point, sample } from './canyon-road';

const NAME = 'WP06 | Cedar rock toe and understory';
const SHELF = 'WP04 | Shingle shelves, exposed risers and back benches';
const BANK = /^(?:ford_to_cedar_graded_bank(?:_|$)|Valley_right_graded_banks_and_main_road_bed$)/i;
const NATIVE_LAND = /^(?:Forest floor|Moss bank|Glacial gravel|Dark slate|Weathered rock)/i;
const PROTECT = /water|creek|tributary|channel|riverbed|streambed|crossing|bridge|culvert|boulder|rock.?nose|guardrail|warning|checkpoint|marker|arrow|flag|asphalt|pavement|reveal/i;
const UNDER = /skirt|underside|backdrop|collision/i;
const START = 6080;
const END = 6890;
const CELL = 12;
const CHUNK = 60;
const KINDS = ['stone', 'fern', 'leaf'] as const;
type Kind = typeof KINDS[number];

// [first station, last station, toe beyond shoulder, upslope depth, colonies].
// Offsets describe the centres of ecological bands, in metres. Individual
// colonies drift diagonally and narrow at the ends of each reach.
const reaches = [
  [6080, 6126,  6,  9,  5],
  [6156, 6255,  5, 12, 11],
  [6243, 6360,  8, 14, 10],
  [6348, 6476,  6, 15, 11],
  [6464, 6554, 10, 12,  7],
  [6548, 6662,  7, 11,  8],
  [6655, 6720, 10,  8,  4],
  [6762, 6838,  9, 11,  6],
  [6828, 6890,  8,  9,  5],
] as const;

const limits = {
  candidates: 640, faces: 1_500_000, binVisits: 8_000_000,
  pairs: 3_000_000, instances: 500,
};

function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(`WP06 cedar | ${message}`);
}

function noise(seed: number) {
  let n = Math.imul(seed | 0, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const tick = () => new Promise<void>(resolve => setTimeout(resolve, 0));

type Hit = {
  y: number; gx: number; gz: number; usable: boolean; source: string;
};
type Probe = { x: number; z: number; hit?: Hit };
type Candidate = {
  kind: Kind; seed: number; s: number; x: number; z: number; base: number;
  size: number; radius: number; acrossX: number; acrossZ: number;
  probes: Probe[]; blocked: string; nearest: number; station: number;
};
type Plant = { p: Candidate; pose: T.Matrix4 };

function reserved(s: number, pad: number) {
  return s < START + pad || s > END - pad ||
    Math.abs(s - 6140) < 13 + pad || Math.abs(s - 6740) < 19 + pad;
}

function candidates() {
  const result: Candidate[] = [];
  for (const [i, [lo, hi, toe, depth, count]] of reaches.entries()) {
    for (let j = 0; j < count; j++) {
      const seed = 104729 + i * 4099 + j * 101;
      const t = (j + .18 + .64 * noise(seed)) / count;
      const centre = lo + (hi - lo) * t;
      const lobe = Math.sin(Math.PI * t);
      const drift = 2.5 * Math.sin(4.7 * t + i) + 2 * (noise(seed + 1) - .5);
      const lean = (noise(seed + 2) - .5) * .48;

      // Each nucleus has a stone seam, a fern fan and a smaller leaf pocket.
      // Spacing and counts change by reach; there is no fill between nuclei.
      for (let child = 0; child < 8; child++) {
        const k = seed * 17 + child * 13;
        const kind: Kind = child < 2 ? 'stone' : child < 6 ? 'fern' : 'leaf';
        if (kind === 'leaf' && noise(seed + 3) < .23) continue;
        const along = (noise(k) - .5) * (6 + 7 * lobe);
        const s = centre + along;
        const size = kind === 'stone' ? .55 + 1.0 * noise(k + 1)
          : kind === 'fern' ? .62 + .56 * noise(k + 1) : .65 + .61 * noise(k + 1);

        // Sphere conservative for every tilted/yawed prototype, including
        // the buried part of the stone. Used for both roads and blockers.
        const radius = 1.6 * size;
        if (reserved(s, radius)) continue;
        const road = sample(s);
        const shoulder = road.shoulder +
          Math.max(halfForSide(road, -1), halfForSide(road, 1));
        const tier = kind === 'stone' ? .05 : kind === 'fern' ? .44 : .86;
        const offset = shoulder + toe + drift + lean * along +
          depth * (.55 + .45 * lobe) * tier + (noise(k + 2) - .5) * 3.8;
        const [x, , z] = point(s, offset);
        const [rx, , rz] = point(s, offset + 1);
        const length = Math.hypot(rx - x, rz - z);
        requireValue(length > .01, 'invalid route lateral');
        const r = size * (kind === 'stone' ? .72 : .43);
        const probes = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]
          .map(([dx, dz]) => ({ x: x + dx, z: z + dz }));
        result.push({
          kind, seed: k, s, size, radius, x, z, base: point(s, 0)[1],
          acrossX: (rx - x) / length, acrossZ: (rz - z) / length,
          probes, blocked: '', nearest: Infinity, station: NaN,
        });
      }
    }
  }
  requireValue(result.length > 0 && result.length <= limits.candidates, 'candidate budget');
  return result;
}

type Rect = { x0: number; x1: number; z0: number; z1: number };
type V = T.Vector3;

function segment(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az;
  const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
  return { t, d: Math.hypot(x - ax - t * dx, z - az - t * dz) };
}

// Inverse spatial join. Only proposed roots have bins; triangles are streamed
// once and discarded. A giant terrain or water triangle cannot allocate bins.
function rootIndex(rows: Candidate[]) {
  const bins = new Map<string, Candidate[]>();
  const extent = new T.Box2();
  let maxRadius = 0, binVisits = 0, pairs = 0;
  const cell = (v: number) => Math.floor(v / CELL);
  for (const p of rows) {
    const ix = cell(p.x), iz = cell(p.z), key = `${ix}/${iz}`;
    const bin = bins.get(key) ?? [];
    bin.push(p);
    bins.set(key, bin);
    extent.expandByPoint(new T.Vector2(ix, iz));
    maxRadius = Math.max(maxRadius, p.radius);
  }
  function visit(b: Rect, pad: number, fn: (p: Candidate) => void) {
    const x0 = Math.max(extent.min.x, cell(b.x0 - pad));
    const x1 = Math.min(extent.max.x, cell(b.x1 + pad));
    const z0 = Math.max(extent.min.y, cell(b.z0 - pad));
    const z1 = Math.min(extent.max.y, cell(b.z1 + pad));
    if (x0 > x1 || z0 > z1) return;
    binVisits += (x1 - x0 + 1) * (z1 - z0 + 1);
    requireValue(binVisits <= limits.binVisits, 'bin visit budget');
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
      const bin = bins.get(`${ix}/${iz}`);
      if (!bin) continue;
      for (const p of bin) {
        if (p.blocked || p.x < b.x0 - pad || p.x > b.x1 + pad ||
            p.z < b.z0 - pad || p.z > b.z1 + pad) continue;
        requireValue(++pairs <= limits.pairs, 'local query budget');
        fn(p);
      }
    }
  }
  return { visit, maxRadius, counts: () => ({ binVisits, pairs, bins: bins.size }) };
}

type Index = ReturnType<typeof rootIndex>;

function roads(index: Index, rows: Candidate[]) {
  const reach = (p: ReturnType<typeof sample>) =>
    Math.max(halfForSide(p, -1), halfForSide(p, 1)) + p.shoulder;
  function sweep(ax: number, az: number, bx: number, bz: number, width: number,
    s0?: number, s1?: number) {
    const b = { x0: Math.min(ax, bx), x1: Math.max(ax, bx),
      z0: Math.min(az, bz), z1: Math.max(az, bz) };
    index.visit(b, width + index.maxRadius + 45, p => {
      const hit = segment(p.x, p.z, ax, az, bx, bz);
      if (hit.d <= width + p.radius + 1.8) p.blocked = 'road or shoulder';
      if (s0 !== undefined && s1 !== undefined && hit.d < p.nearest) {
        p.nearest = hit.d;
        p.station = s0 + hit.t * (s1 - s0);
      }
    });
  }
  let a = sample(0);
  for (let s = 0; s < FINISH; s += 2) {
    const end = Math.min(s + 2, FINISH), b = sample(end);
    sweep(a.x, a.z, b.x, b.z, Math.max(reach(a), reach(b)), s, end);
    a = b;
  }
  const z0 = Math.floor(Math.min(...rows.map(p => p.z))) - 16;
  const z1 = Math.ceil(Math.max(...rows.map(p => p.z))) + 16;
  for (let z = z0; z < z1; z += 2) {
    sweep(highwayCenter(z).x, z, highwayCenter(z + 2).x, z + 2, 7.9);
  }
  for (const p of rows) {
    if (!p.blocked && (!Number.isFinite(p.station) || reserved(p.station, p.radius) ||
        Math.abs(p.station - p.s) > 20)) p.blocked = 'station or opening';
  }
}

function bounds(a: V, b: V, c: V): Rect {
  return { x0: Math.min(a.x, b.x, c.x), x1: Math.max(a.x, b.x, c.x),
    z0: Math.min(a.z, b.z, c.z), z1: Math.max(a.z, b.z, c.z) };
}

function ingest(index: Index, a: V, b: V, c: V, hazard: boolean,
  land: boolean, winding: number, source: string) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
  const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
  const d = ux * vz - uz * vx;
  const planar = Math.abs(d) > 1e-9;
  const gx = planar ? (uy * vz - uz * vy) / d : 0;
  const gz = planar ? (ux * vy - uy * vx) / d : 0;
  const usable = land && -d * winding > 0;
  function inside(x: number, z: number) {
    if (!planar) return false;
    const dx = x - a.x, dz = z - a.z;
    const u = (dx * vz - dz * vx) / d, v = (ux * dz - uz * dx) / d;
    return u >= -1e-7 && v >= -1e-7 && u + v <= 1 + 1e-7;
  }
  index.visit(bounds(a, b, c), index.maxRadius, p => {
    if (hazard) {
      if (inside(p.x, p.z) ||
          segment(p.x, p.z, a.x, a.z, b.x, b.z).d <= p.radius ||
          segment(p.x, p.z, b.x, b.z, c.x, c.z).d <= p.radius ||
          segment(p.x, p.z, c.x, c.z, a.x, a.z).d <= p.radius)
        p.blocked = 'protected footprint';
      return;
    }
    for (const q of p.probes) {
      if (!inside(q.x, q.z)) continue;
      const y = a.y + gx * (q.x - a.x) + gz * (q.z - a.z);
      const prev = q.hit;
      // A higher unsupported face vetoes the lower sheet. At coplanar seams
      // prefer the conservative result, independent of traversal order.
      if (!prev || y > prev.y + 1e-5 ||
          (Math.abs(y - prev.y) <= 1e-5 && !usable && prev.usable))
        q.hit = { y, gx, gz, usable, source };
    }
  });
}

async function survey(world: T.Group, cedar: T.Object3D, index: Index, signal: AbortSignal) {
  world.updateWorldMatrix(true, true);
  const terrain = cedar.getObjectByName('Terrain');
  const ford = world.getObjectByName('Wild Ridge ford');
  const shelf = world.getObjectByName(SHELF);
  requireValue(terrain, 'missing native Cedar Terrain');
  const jobs: { mesh: T.Mesh; native: boolean; bank: boolean; hazard: boolean }[] = [];
  world.traverseVisible(o => {
    if (!(o instanceof T.Mesh)) return;
    let native = false, named = false, region = false, hazard = false;
    for (let n: T.Object3D | null = o; n && n !== world; n = n.parent) {
      native ||= n === terrain;
      region ||= n === cedar || n === ford;
      for (const label of [n.name, String(n.userData.name ?? '')]) {
        named ||= BANK.test(label);
        hazard ||= PROTECT.test(label);
      }
    }
    const bank = o === shelf || (named && region);
    const mats: T.Material[] = Array.isArray(o.material) ? o.material : [o.material];
    if (native || bank || hazard || mats.some(m => PROTECT.test(m.name)))
      jobs.push({ mesh: o, native, bank, hazard });
  });

  let faces = 0, lastYield = performance.now();
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const local = new T.Matrix4(), matrix = new T.Matrix4();
  for (const job of jobs) {
    const { mesh } = job, g = mesh.geometry as T.BufferGeometry;
    const pos = g.getAttribute('position');
    if (!pos) continue;
    const mats: T.Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const total = g.index?.count ?? pos.count;
    const groups = Array.isArray(mesh.material) ? g.groups
      : [{ start: 0, count: total, materialIndex: 0 }];
    const instanced = mesh instanceof T.InstancedMesh ? mesh : undefined;
    // The supplied bank sources are static Meshes. Do not read a bind pose
    // as terrain or silently overlook an animated protected footprint.
    requireValue((mesh.type === 'Mesh' || !!instanced) &&
      !mesh.morphTargetInfluences?.length, `unsupported survey mesh ${mesh.name}`);
    for (let instance = 0; instance < (instanced?.count ?? 1); instance++) {
      matrix.copy(mesh.matrixWorld);
      if (instanced) {
        instanced.getMatrixAt(instance, local);
        matrix.multiply(local);
      }
      const winding = Math.sign(matrix.determinant());
      requireValue(winding !== 0, `singular survey transform ${mesh.name}`);
      // Use existing cached bounds when available. Never populate or alter
      // an original geometry's bounds as a side effect of this preview.
      if (g.boundingBox) {
        const box = g.boundingBox.clone().applyMatrix4(matrix);
        let nearby = false;
        index.visit({ x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z },
          index.maxRadius, () => { nearby = true; });
        if (!nearby) continue;
      }
      for (const group of groups) {
        const m = mats[group.materialIndex ?? 0];
        if (!m?.visible) continue;
        const hazard = job.hazard || PROTECT.test(m.name);
        const land = !instanced && !m.transparent && !UNDER.test(m.name + ' ' + mesh.name) &&
          (job.bank || (job.native && NATIVE_LAND.test(m.name)));
        const start = Math.max(group.start, g.drawRange.start);
        const end = Math.min(total, group.start + group.count,
          g.drawRange.start + g.drawRange.count);
        const read = (v: V, i: number) =>
          v.fromBufferAttribute(pos, g.index?.getX(i) ?? i).applyMatrix4(matrix);
        for (let i = start; i + 2 < end; i += 3) {
          requireValue(++faces <= limits.faces, 'source face budget');
          read(a, i); read(b, i + 1); read(c, i + 2);
          ingest(index, a, b, c, hazard, land, winding, mesh.name);
          if ((faces & 2047) === 0 && performance.now() - lastYield >= 8) {
            await tick();
            signal.throwIfAborted();
            lastYield = performance.now();
          }
        }
      }
    }
  }
  signal.throwIfAborted();
  return faces;
}

// All foliage consists of folded blades. Fern pinnae attach to an arched
// central frond; broad leaves have a raised midrib and a drooping tip.
function foliage(kind: 'fern' | 'leaf', near: boolean) {
  const coords: number[] = [], colors: number[] = [];
  const dark = new T.Color(kind === 'fern' ? 0x40583a : 0x435337);
  const light = new T.Color(kind === 'fern' ? 0x869959 : 0x829052);
  function blade(a: V, b: V, width: number, fold: number, tone: number) {
    const mid = a.clone().lerp(b, .53);
    const side = new T.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(width);
    const l = mid.clone().add(side), r = mid.clone().sub(side);
    mid.y += fold;
    for (const [v, shade] of [
      [a, .05], [l, .48], [mid, .72], [mid, .72], [l, .48], [b, 1],
      [a, .05], [mid, .72], [r, .37], [mid, .72], [b, 1], [r, .37],
    ] as const) {
      const col = dark.clone().lerp(light, shade * tone);
      coords.push(v.x, v.y, v.z);
      colors.push(col.r, col.g, col.b);
    }
  }
  const count = kind === 'fern' ? (near ? 6 : 4) : (near ? 7 : 4);
  for (let i = 0; i < count; i++) {
    const angle = i * 2.39996 + .25 * noise(i + 130);
    const dir = new T.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const side = new T.Vector3(-dir.z, 0, dir.x);
    const len = .65 + .30 * noise(i + 91);
    const height = (kind === 'fern' ? .45 : .57) + .20 * noise(i + 73);
    function spine(t: number) {
      const p = dir.clone().multiplyScalar(len * t);
      p.y = height * (1.7 * t - 1.17 * t * t) + .14 * Math.sin(Math.PI * t);
      return p;
    }
    const base = spine(0), knee = spine(.45), tip = spine(1);
    if (kind === 'leaf') {
      blade(base, knee, .025, .016, .53);
      blade(knee, tip, near ? .17 : .20, .11, .72 + .22 * noise(i + 34));
    } else {
      blade(base, knee, near ? .033 : .085, .027, .64);
      blade(knee, tip, near ? .038 : .12, .035, .79);
      if (near) for (let j = 1; j <= 4; j++) {
        const t = .12 + j * .15, origin = spine(t);
        for (const sign of [-1, 1]) {
          const end = spine(t + .15).addScaledVector(side, sign * (.24 - .15 * t));
          end.y += .055 - .10 * t;
          blade(origin, end, .039, .022, .64 + .33 * t);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

function stone() {
  const g = new T.IcosahedronGeometry(1, 0);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // Coordinate-based deformation keeps duplicated facet vertices joined.
    p.setXYZ(i, .96 * x + .14 * y, .38 * y + .065 * x, .60 * z - .09 * x);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

function placement(p: Candidate) {
  const hit = p.probes[0].hit;
  if (!hit?.usable || hit.y < p.base - 4 || hit.y > p.base + 38) return;
  const slope = Math.hypot(hit.gx, hit.gz);
  const outwardRise = hit.gx * p.acrossX + hit.gz * p.acrossZ;
  if (outwardRise < -.20 || slope > (p.kind === 'stone' ? 2.5 : 1.85)) return;
  for (const q of p.probes) {
    const expected = hit.y + hit.gx * (q.x - p.x) + hit.gz * (q.z - p.z);
    if (!q.hit?.usable || Math.abs(q.hit.y - expected) > .12 + .12 * p.size) return;
  }
  const up = new T.Vector3(-hit.gx, 1, -hit.gz).normalize();
  const pose = new T.Object3D();
  pose.position.set(p.x, hit.y, p.z);
  pose.position.addScaledVector(up, p.kind === 'stone' ? -.075 * p.size : -.035);
  pose.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up);
  if (p.kind === 'stone' && slope > .12) {
    // Long axis follows the contour, preserving exposed steps between seams.
    const contour = new T.Vector3(-hit.gz, 0, hit.gx).normalize();
    contour.applyQuaternion(pose.quaternion.clone().invert());
    pose.rotateY(Math.atan2(-contour.z, contour.x) + (noise(p.seed + 5) - .5) * .55);
  } else {
    pose.rotateY(2 * Math.PI * noise(p.seed + 5));
  }
  pose.scale.setScalar(p.size);
  pose.updateMatrix();
  return pose.matrix.clone();
}

export type WrCedarPass05 = {
  cp03: number;
  // Final scene instances after pass05 has assigned its materials.
  // Use slot 0 for a mesh with a single material.
  banks: readonly { mesh: T.Mesh; slots: readonly number[] }[];
};

function smoothUnit(x: number) {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
}

function bankMask(cp03: number) {
  requireValue(Number.isFinite(cp03) && cp03 >= START && cp03 < END,
    'invalid CP03 station');

  // Draw nested longitudinal bands in world XZ. The inner bands share the
  // outer band's centreline, so the darker core reads as part of one bank.
  const sections = [];
  for (let s = cp03; ; s = Math.min(END, s + 4)) {
    const road = sample(s);
    const edge = Math.max(halfForSide(road, -1), halfForSide(road, 1)) +
      road.shoulder;
    const [x, , z] = point(s, edge);
    const [rx, , rz] = point(s, edge + 1);
    const length = Math.hypot(rx - x, rz - z);
    requireValue(length > .01, 'invalid bank lateral');

    const d = s - cp03;
    const taper = smoothUnit(d / 38) * smoothUnit((END - s) / 48);
    const opening = smoothUnit((Math.abs(s - 6740) - 12) / 32);
    const reach = .72 + .19 * Math.cos(d / 47) + .09 * Math.sin(d / 21);
    const middle = 17 + 3.6 * Math.sin(d / 66) + 1.6 * Math.sin(d / 25);
    sections.push({
      x, z, dx: (rx - x) / length, dz: (rz - z) / length, middle,
      lower: (middle - 3.5) * taper * opening * reach,
      upper: (17 + 4 * Math.sin(d / 53)) * taper * opening * reach,
    });
    if (s === END) break;
  }

  const extent = new T.Box2();
  for (const p of sections) {
    for (const u of [p.middle - p.lower, p.middle + p.upper]) {
      extent.expandByPoint(new T.Vector2(p.x + p.dx * u, p.z + p.dz * u));
    }
  }
  extent.expandByScalar(6);
  const metres = 1.5;
  const { min, max } = extent;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((max.x - min.x) / metres);
  canvas.height = Math.ceil((max.y - min.y) / metres);
  requireValue(canvas.width * canvas.height <= 262144, 'bank mask budget');
  const ctx = canvas.getContext('2d');
  requireValue(ctx, 'bank mask canvas unavailable');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(1 / metres, 0, 0, 1 / metres, -min.x / metres, -min.y / metres);

  for (let layer = 0; layer < 24; layer++) {
    const f = 1 - layer / 24;
    const grey = Math.round(255 * smoothUnit((layer + 1) / 24));
    ctx.fillStyle = `rgb(${grey},${grey},${grey})`;
    ctx.beginPath();
    for (let i = 0; i < sections.length; i++) {
      const p = sections[i], u = p.middle - f * p.lower;
      const x = p.x + p.dx * u, z = p.z + p.dz * u;
      if (i === 0) ctx.moveTo(x, z);
      else ctx.lineTo(x, z);
    }
    for (let i = sections.length - 1; i >= 0; i--) {
      const p = sections[i], u = p.middle + f * p.upper;
      ctx.lineTo(p.x + p.dx * u, p.z + p.dz * u);
    }
    ctx.closePath();
    ctx.fill();
  }

  // A combined bank/road-bed mesh can reuse one slot. Clip every road pass,
  // including a returning bend and the highway, with room for texture filtering.
  ctx.strokeStyle = '#000';
  ctx.lineCap = 'round';
  const clearRoad = (ax: number, az: number, bx: number, bz: number, width: number) => {
    const r = width + 3;
    if (Math.max(ax, bx) + r < min.x || Math.min(ax, bx) - r > max.x ||
        Math.max(az, bz) + r < min.y || Math.min(az, bz) - r > max.y) return;
    ctx.lineWidth = 2 * r;
    ctx.beginPath();
    ctx.moveTo(ax, az);
    ctx.lineTo(bx, bz);
    ctx.stroke();
  };
  const width = (p: ReturnType<typeof sample>) =>
    Math.max(halfForSide(p, -1), halfForSide(p, 1)) + p.shoulder;
  let a = sample(0);
  for (let s = 0; s < FINISH; s += 2) {
    const b = sample(Math.min(s + 2, FINISH));
    clearRoad(a.x, a.z, b.x, b.z, Math.max(width(a), width(b)));
    a = b;
  }
  for (let z = Math.floor(min.y) - 16; z <= max.y + 16; z += 2) {
    clearRoad(highwayCenter(z).x, z, highwayCenter(z + 2).x, z + 2, 7.9);
  }

  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  return {
    texture,
    rect: new T.Vector4(min.x, min.y,
      1 / (canvas.width * metres), 1 / (canvas.height * metres)),
  };
}

function installBankTint(
  world: T.Group, pass: WrCedarPass05,
  own: <D extends { dispose(): void }>(d: D) => D,
  restores: (() => void)[],
) {
  requireValue(pass.banks.length > 0, 'missing visible pass05 bank');
  const mask = bankMask(pass.cp03);
  own(mask.texture);
  const seen = new Set<T.Mesh>();
  const status = { slots: 0, compiled: 0, incompatible: 0 };

  for (const { mesh, slots } of pass.banks) {
    let ancestor: T.Object3D | null = mesh;
    while (ancestor && ancestor !== world) ancestor = ancestor.parent;
    requireValue(ancestor === world && !seen.has(mesh), 'invalid pass05 bank instance');
    requireValue(mesh.type === 'Mesh' && !('isBatchedMesh' in mesh) &&
      !mesh.morphTargetInfluences?.length, 'expected static pass05 bank');
    seen.add(mesh);

    const original = mesh.material;
    const materials = Array.isArray(original) ? original : [original];
    const installed = materials.slice();
    const replacements = new Map<T.Material, T.Material>();
    requireValue(slots.length > 0 && new Set(slots).size === slots.length,
      'invalid pass05 slots');

    for (const slot of slots) {
      const source = materials[slot];
      requireValue(Number.isInteger(slot) && source?.visible &&
        !source.transparent && !('isShaderMaterial' in source),
        `unsupported pass05 bank slot ${slot}`);
      const copy = own(source.clone());
      const sourceKey = source.customProgramCacheKey.bind(source);
      copy.customProgramCacheKey = () => `${sourceKey()}|wr-cedar-bank-v2`;
      copy.onBeforeRender = source.onBeforeRender;
      let recorded = false;
      copy.onBeforeCompile = function (shader, renderer) {
        source.onBeforeCompile.call(this, shader, renderer);
        const v = '#include <project_vertex>';
        const f = '#include <color_fragment>';
        if (!shader.vertexShader.includes(v) || !shader.fragmentShader.includes(f)) {
          status.incompatible++;
          console.error('WP06b: pass05 shader has no compatible color hook', mesh.name, slot);
          return;
        }
        shader.uniforms.wr06Mask = { value: mask.texture };
        shader.uniforms.wr06Rect = { value: mask.rect };
        shader.vertexShader = 'varying vec3 vWr06World;\n' +
          shader.vertexShader.replace(v, `${v}
            vWr06World = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
        shader.fragmentShader = `
          varying vec3 vWr06World;
          uniform sampler2D wr06Mask;
          uniform vec4 wr06Rect;
        ` + shader.fragmentShader.replace(f, `${f}
          vec2 wr06UV = (vWr06World.xz - wr06Rect.xy) * wr06Rect.zw;
          float wr06Wet = texture2D(wr06Mask, wr06UV).r;
          vec3 wr06N = cross(dFdx(vWr06World), dFdy(vWr06World));
          float wr06Up = abs(wr06N.y) * inversesqrt(max(dot(wr06N, wr06N), 1e-12));
          float wr06Gain = mix(0.78, 1.0, smoothstep(0.03, 0.38, 1.0 - wr06Up));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.51, 0.46, 0.48),
                                  wr06Wet * wr06Gain);`);
        if (!recorded) { recorded = true; status.compiled++; }
      };
      installed[slot] = copy;
      replacements.set(copy, source);
      status.slots++;
    }

    // Copy the slot array as well as the materials. Another scene instance
    // may own the original array. Restore only clones this mount installed.
    restores.push(() => {
      const current = mesh.material;
      if (!Array.isArray(current)) {
        const prior = replacements.get(current);
        if (prior) mesh.material = prior;
        return;
      }
      if (!current.some(m => replacements.has(m))) return;
      const restored = current.map(m => replacements.get(m) ?? m);
      mesh.material = Array.isArray(original) &&
        restored.length === original.length && restored.every((m, i) => m === original[i])
        ? original : restored;
    });
    mesh.material = Array.isArray(original) ? installed : installed[0];
  }
  return status;
}

const mounting = new WeakSet<T.Object3D>();

export async function mountWrCedarUnderstory(
  world: T.Group, cedar: T.Object3D, signal: AbortSignal, pass05?: WrCedarPass05,
) {
  const mode = wildRidgeLocalQuery().get('wrCedarUnderstory');
  requireValue(import.meta.env.DEV && (mode === '1' || mode === '2'), 'preview disabled');
  const revised = mode === '2';
  if (revised) requireValue(pass05, 'WP06b requires the visible pass05 bank');
  signal.throwIfAborted();
  requireValue(world.getObjectByName('Wild Ridge cedar') === cedar, 'unexpected Cedar site');
  requireValue(!mounting.has(cedar) && !world.getObjectByName(NAME), 'duplicate mount');
  mounting.add(cedar);

  const root = new T.Group();
  root.name = NAME;
  const owned = new Set<{ dispose(): void }>();
  const restores: (() => void)[] = [];
  function own<D extends { dispose(): void }>(d: D) { owned.add(d); return d; }
  function dispose() {
    if (!mounting.has(cedar) || disposed) return;
    disposed = true;
    signal.removeEventListener('abort', dispose);
    root.removeFromParent();
    for (const restore of restores.reverse()) restore();
    restores.length = 0;
    for (const d of owned) d.dispose();
    owned.clear();
    mounting.delete(cedar);
  }
  let disposed = false;
  try {
    const rows = candidates(), index = rootIndex(rows);
    roads(index, rows);
    const faces = await survey(world, cedar, index, signal);
    const bins = new Map<number, Plant[]>();
    const accepted: Plant[] = [];
    const rejected: Record<string, number> = {};
    const sources: Record<string, number> = {};
    const counts = { stone: 0, fern: 0, leaf: 0 };
    function reject(reason: string) { rejected[reason] = (rejected[reason] ?? 0) + 1; }

    for (const p of rows) {
      if (p.blocked) { reject(p.blocked); continue; }
      const pose = placement(p);
      if (!pose) { reject('support, elevation or slope'); continue; }
      const bin = Math.floor((p.station - START) / CHUNK);
      let crowded = false;
      for (let b = bin - 1; b <= bin + 1 && !crowded; b++) {
        crowded = !!bins.get(b)?.some(({ p: q }) =>
          Math.hypot(p.x - q.x, p.z - q.z) < .53 * (q.size + p.size));
      }
      if (crowded) { reject('crowded roots'); continue; }
      const plant = { p, pose }, list = bins.get(bin) ?? [];
      list.push(plant);
      bins.set(bin, list);
      accepted.push(plant);
      counts[p.kind]++;
      const source = p.probes[0].hit!.source;
      sources[source] = (sources[source] ?? 0) + 1;
    }
    if (revised) {
      const retained: Plant[] = [];
      for (const [bin, plants] of bins) {
        const keep: Plant[] = [];
        for (const plant of plants) {
          const { p, pose } = plant;
          if (p.kind === 'stone') {
            // Keep occasional groups at the toe, with quieter lengths between.
            const seam = .5 + .5 * Math.cos((p.station - START) / 39);
            if (noise(p.seed + 63) > .12 + .28 * seam) {
              counts.stone--;
              const source = p.probes[0].hit!.source;
              if (--sources[source] === 0) delete sources[source];
              reject('thinned stone toe');
              continue;
            }
            // Local Y is the surveyed surface normal. Keep the existing burial
            // and contour orientation. Vary the exposed footprint, within v1.
            pose.scale(new T.Vector3(.76 + .17 * noise(p.seed + 71),
              .41 + .09 * noise(p.seed + 73), .57 + .17 * noise(p.seed + 79)));
          } else if (p.kind === 'fern') {
            const bank=r8Art&&((p.station>6330&&p.station<6435)||(p.station>6540&&p.station<6640)||(p.station>6790&&p.station<6855));
            pose.scale(new T.Vector3(1,bank?1.07:.76,1));
          }
          keep.push(plant);
          retained.push(plant);
        }
        if (keep.length) bins.set(bin, keep);
        else bins.delete(bin);
      }
      accepted.length = 0;
      accepted.push(...retained);
    }
    requireValue(accepted.length > 0, `no placements: ${JSON.stringify(rejected)}`);
    requireValue(accepted.length <= limits.instances, 'instance budget');

    const rock = own(stone());
    const rockMat = own(new T.MeshStandardMaterial({
      color: revised ? 0x747267 : 0x62645a,
      roughness: revised ? .92 : .55,
      metalness: 0, flatShading: true,
    }));
    const leafMat = own(new T.MeshLambertMaterial({
      vertexColors: true, side: T.DoubleSide,
    }));
    const models = {
      stone: [rock, rock],
      fern: [own(foliage('fern', true)), own(foliage('fern', false))],
      leaf: [own(foliage('leaf', true)), own(foliage('leaf', false))],
    };
    const chunks: { from: number; stone: number; fern: number; leaf: number }[] = [];
    let nearTriangles = 0, midTriangles = 0, maxActiveBatches = 0;

    for (const [bin, plants] of bins) {
      const center = new T.Vector3();
      for (const { p } of plants) center.add(new T.Vector3(p.x, p.probes[0].hit!.y, p.z));
      center.divideScalar(plants.length);
      const lod = new T.LOD();
      lod.name = `WP06 Cedar ${START + bin * CHUNK}`;
      lod.position.copy(center);
      const levels = [new T.Group(), new T.Group()];
      const entry = { from: START + bin * CHUNK, stone: 0, fern: 0, leaf: 0 };
      for (const kind of KINDS) {
        const subset = plants.filter(({ p }) => p.kind === kind);
        entry[kind] = subset.length;
        if (!subset.length) continue;
        maxActiveBatches++;
        for (const [level, group] of levels.entries()) {
          const g = models[kind][level];
          const mesh = own(new T.InstancedMesh(g, kind === 'stone' ? rockMat : leafMat,
            subset.length));
          mesh.name = `WP06 ${kind}`;
          const m = new T.Matrix4(), color = new T.Color();
          for (const [i, { p, pose }] of subset.entries()) {
            m.copy(pose);
            m.elements[12] -= center.x;
            m.elements[13] -= center.y;
            m.elements[14] -= center.z;
            mesh.setMatrixAt(i, m);
            const v = .79 + .23 * noise(p.seed + 41);
            mesh.setColorAt(i, color.setRGB(v, v, v * (.94 + .06 * noise(p.seed + 42))));
          }
          mesh.computeBoundingSphere();
          mesh.raycast = () => {};
          group.add(mesh);
          const n = subset.length * (g.index?.count ?? g.attributes.position.count) / 3;
          if (level === 0) nearTriangles += n; else midTriangles += n;
        }
      }
      lod.addLevel(levels[0], 0);
      lod.addLevel(levels[1], 105, .10);
      lod.addLevel(new T.Group(), 235, .10);
      root.add(lod);
      chunks.push(entry);
    }

    signal.throwIfAborted();
    root.matrixAutoUpdate = false;
    root.matrix.copy(world.matrixWorld).invert();

    const bankTint = revised && pass05
      ? installBankTint(world, pass05, own, restores)
      : undefined;
    const stats = {
      candidates: rows.length, committed: accepted.length, counts, rejected, sources,
      scannedFaces: faces, ...index.counts(), chunks, nearTriangles, midTriangles,
      maxActiveBatches,
      ...(bankTint ? { bankTint } : {}),
    };
    root.userData.stats = stats;

    // An Object3D "added" listener can synchronously tear down the stage.
    signal.addEventListener('abort', dispose, { once: true });
    signal.throwIfAborted();
    world.add(root);
    signal.throwIfAborted();
    root.updateMatrixWorld(true);
    return { dispose, stats };
  } catch (error) {
    dispose();
    throw error;
  }
}

// WP06c. Coordinates are integrated-world metres from the dawn pass05 chase
// survey. x is the centre of the wooded margin. Widths extend toward the
// upper slope (-X) and toward the race (+X). y is a survey reference only.
// Every rendered floor triangle and every root gets its height from the scene.
const mouthSections = [
  //     z       x      y   uphill  downhill
  [4628,      -349,   104,      5,       2],
  [4650,      -356,   106,     16,       8],
  [4665,      -359,   107,     22,      10],
  [4704,      -385,   114,     20,      14],
  [4748,      -405,   116,     17,      12],
  [4775,      -410,   118,     15,      11],
  [4816,      -412,   120,     17,      13],
  [4843,      -413,   119,     15,      12],
  [4874,      -411,   117,     17,       9],
  [4904,      -412,   116,     17,      11],
  [4926,      -416,   117,     15,      10],
  [4947,      -415,   115,     12,       9],
  [4962,      -411,   114,     10,       6],
  [4980,      -416,   115,      3,       2],
] as const;

// The offset is positive downhill. Different lengths and offsets leave
// windows through the lower crowns while the floor continues underneath.
const mouthStands = [
  // centre Z, offset from margin, along radius, cross radius, mature stems
  [4658, -5, 18,  9, 3],
  [4687,  3, 16,  9, 3],
  [4712, -7, 23, 10, 4],
  [4747,  4, 20,  8, 4],
  [4772, -5, 18, 10, 3],
  [4813,  3, 25, 10, 5],
  [4840, -7, 19,  9, 3],
  [4876, -4, 21,  9, 3],
  [4904,  4, 16,  8, 3],
  [4932, -6, 21, 10, 4],
  [4953, -2, 15,  7, 3],
] as const;

const shelfArcSections = [
  // world Z, centre X, reference Y, uphill width, downhill width
  [4678, -393, 118,  4,  3],
  [4704, -399, 118, 12,  9], // near shelf in the 5870 chase
  [4727, -406, 121, 12, 10],
  [4748, -402, 113, 17,  8], // lower Ford bank
  [4766, -408, 118, 13, 10], // lower crowns overlap the shelf behind
  [4788, -416, 125, 10, 13], // far shelf in the same 5870 chase
  [4816, -410, 117, 13, 10],
  [4843, -413, 119, 15, 12],
  ...mouthSections.slice(8),  // existing joint and nose approach
] as const;

const shelfArcStands = [
  // world Z, downhill offset, along radius, cross radius, stems
  [4704,  0, 15,  8, 4],
  [4728, -3, 18,  8, 3],
  [4749,  2, 17,  7, 4],
  [4767, -4, 15,  8, 3],
  [4788, -1, 17,  8, 3],
  ...mouthStands.slice(5),
] as const;

// Each window is centred on an actual pass05 first hit. Widths are
// horizontal radii in metres. Owner is checked separately for every cell/root.
const shelfArcWindows = [
  { name: '5870 near shelf', owner: 'shelf', x: -398.99, y: 118.29, z: 4704.42, rx: 12, rz: 15 },
  { name: '5940 Ford bank',  owner: 'valley', x: -403.46, y: 112.93, z: 4761.52, rx: 10, rz: 19 },
  { name: '5940 shelf lip',  owner: 'shelf', x: -413.19, y: 124.11, z: 4766.49, rx: 11, rz: 12 },
  { name: '5870 far shelf',  owner: 'shelf', x: -417.55, y: 127.57, z: 4787.65, rx: 11, rz: 14 },
  { name: '6100 joint',      owner: 'joint', x: -409.21, y: 113.81, z: 4925.78, rx: 14, rz: 25 },
] as const;

const mouthShelf = 'WP04 | Shingle shelves, exposed risers and back benches';
const mouthBench = 'Graded_upper_road_earthwork_-_return_bench';
const mouthValley = 'Valley_right_graded_banks_and_main_road_bed';
const mouthName = 'WP06c | Ford forest mouth';
const mouthMounts = new WeakSet<T.Group>();

// One-metre survey texels. The guard margin includes the texel diagonal.
// The rectangle encloses the authored sections and their crown clearance.
const mouthGrid = { x: -454, z: 4616, w: 147, h: 378 };
const mouthCount = mouthGrid.w * mouthGrid.h;
const mouthHighwayOnly = 2;
const mouthBenchGrade = .60;
// Surveyed deck minimum is 107.17 m throughout this short window.
// Round downward and reserve 2 m, including between survey texel centres.
const mouthBenchCeiling = 105.15;

function mouthSection(z: number, arc: boolean) {
  const sections = arc ? shelfArcSections : mouthSections;
  const last = sections.length - 1;
  if (z < sections[0][0] || z > sections[last][0]) return;
  let i = 1;
  while (i < last && z > sections[i][0]) i++;
  const a = sections[i - 1], b = sections[i];
  const t = (z - a[0]) / (b[0] - a[0]);
  const mix = (j: 1 | 2 | 3 | 4) => a[j] + (b[j] - a[j]) * t;
  return { x: mix(1), y: mix(2), upper: mix(3), lower: mix(4) };
}

function mouthCells(
  minX: number, maxX: number, minZ: number, maxZ: number,
  visit: (i: number, x: number, z: number) => void,
) {
  const g = mouthGrid;
  const x0 = Math.max(0, Math.ceil(minX - g.x - .5));
  const x1 = Math.min(g.w - 1, Math.floor(maxX - g.x - .5));
  const z0 = Math.max(0, Math.ceil(minZ - g.z - .5));
  const z1 = Math.min(g.h - 1, Math.floor(maxZ - g.z - .5));
  for (let iz = z0; iz <= z1; iz++) {
    for (let ix = x0; ix <= x1; ix++) {
      visit(iz * g.w + ix, g.x + ix + .5, g.z + iz + .5);
    }
  }
}

function mouthNear(minX: number, maxX: number, minZ: number, maxZ: number) {
  const g = mouthGrid;
  return maxX >= g.x && minX <= g.x + g.w &&
    maxZ >= g.z && minZ <= g.z + g.h;
}

function mouthGuards(cp03: number) {
  const blocked = new Uint8Array(mouthCount);
  const stroke = (
    ax: number, az: number, bx: number, bz: number, radius: number, flag = 1,
  ) => {
    const r = radius + .75;
    mouthCells(Math.min(ax, bx) - r, Math.max(ax, bx) + r,
      Math.min(az, bz) - r, Math.max(az, bz) + r, (i, x, z) => {
        if (segment(x, z, ax, az, bx, bz).d <= r) blocked[i] |= flag;
      });
  };

  const reach = (p: ReturnType<typeof sample>) =>
    p.shoulder + Math.max(halfForSide(p, -1), halfForSide(p, 1));
  let a = sample(0);
  for (let s = 0; s < FINISH; s += 2) {
    const b = sample(Math.min(FINISH, s + 2));
    stroke(a.x, a.z, b.x, b.z, Math.max(reach(a), reach(b)) + 2);
    a = b;
  }
  for (let z = mouthGrid.z - 16; z < mouthGrid.z + mouthGrid.h + 16; z += 2) {
    stroke(highwayCenter(z).x, z, highwayCenter(z + 2).x, z + 2, 9.9, mouthHighwayOnly);
  }

  // Keep the views from both driving edges to both CP flags open.
  // Only vegetation needs the additional sightline clearance.
  const sight = new Uint8Array(mouthCount);
  const gate = sample(cp03);
  for (let d = 8; d <= 350; d += 6) {
    const s = Math.max(0, cp03 - d), road = sample(s);
    for (const driver of [-1, 0, 1]) {
      const [ax, , az] = point(s, driver * halfForSide(road, driver || 1));
      for (const side of [-1, 1]) {
        const [bx, , bz] = point(cp03,
          side * (halfForSide(gate, side) + gate.shoulder + 1.5));
        const r = 2;
        mouthCells(Math.min(ax, bx) - r, Math.max(ax, bx) + r,
          Math.min(az, bz) - r, Math.max(az, bz) + r, (i, x, z) => {
            if (segment(x, z, ax, az, bx, bz).d <= r) sight[i] = 1;
          });
      }
    }
  }
  return { blocked, sight };
}

type MouthOwner = 'bench' | 'valley' | 'shelf' | 'joint' | 'cedar';
type MouthFace = {
  a: T.Vector3; b: T.Vector3; c: T.Vector3;
  owner: MouthOwner; id: number;
};
type MouthRoot = {
  x: number; y: number; z: number; h: number; radius: number;
  yaw: number; gx: number; gz: number; seed: number;
};
type MouthTree = 'RoadOak' | 'RoadPine';

function mouthReceiver(
  name: string, material: string, ford: boolean, joints: boolean, cedar: boolean,
): MouthOwner | undefined {
  if (name === mouthShelf) return 'shelf';
  if (ford && name === mouthBench && /^Mountain field 3(?:\.|$)/i.test(material))
    return 'bench';
  if (ford && (
    (name === `${mouthValley}_1` && /^Mountain field 0(?:\.|$)/i.test(material)) ||
    (name === `${mouthValley}_4` && /^Mountain field 1(?:\.|$)/i.test(material))
  )) return 'valley';
  if (joints && name === 'ford_to_cedar_graded_bank_1' &&
      /^Grassy slope at regional ties/i.test(material)) return 'joint';
  if (cedar && (
    (name === 'Terrain001_3' && /^Forest floor/i.test(material)) ||
    (name === 'Terrain001_2' && /^Moss bank/i.test(material))
  )) return 'cedar';
}

function mouthTreePrototype(world: T.Group, kind: MouthTree) {
  const parts: T.InstancedMesh[] = [];
  world.traverseVisible(o => {
    if (o instanceof T.InstancedMesh && o.count &&
        new RegExp(`^WP04 \\| ${kind} \\d+$`).test(o.name)) parts.push(o);
  });
  requireValue(parts.length, `WP06c missing pass05 ${kind}`);
  let bottom = Infinity, top = -Infinity, radius = 0;
  for (const part of parts) {
    const p = part.geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      bottom = Math.min(bottom, p.getY(i));
      top = Math.max(top, p.getY(i));
      radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)));
    }
  }
  requireValue(top > bottom && radius > 0, `WP06c invalid ${kind}`);
  return { parts, bottom, height: top - bottom, radius };
}

export async function mountWrForestMouth(
  world: T.Group, cp03: number, signal: AbortSignal,
) {
  const mode = wildRidgeLocalQuery().get('wrForestMouth');
  const arc = mode === '2';
  const designStands = arc ? shelfArcStands : mouthStands;
  requireValue(import.meta.env.DEV && (mode === '1' || arc),
    'WP06c preview disabled');
  requireValue(Number.isFinite(cp03) && cp03 > 0 && cp03 <= FINISH, 'invalid CP03');
  signal.throwIfAborted();
  requireValue(!mouthMounts.has(world), 'WP06c duplicate mount');

  const trees = {
    RoadOak: mouthTreePrototype(world, 'RoadOak'),
    RoadPine: mouthTreePrototype(world, 'RoadPine'),
  };
  const ford = world.getObjectByName('Wild Ridge ford');
  const joints = world.getObjectByName('Wild Ridge joints');
  const cedar = world.getObjectByName('Wild Ridge cedar');
  requireValue(ford && joints && cedar, 'WP06c missing route scene');

  const root = new T.Group();
  root.name = arc ? 'Wild Ridge | Shelf arc' : mouthName;
  const owned = new Set<{ dispose(): void }>();
  const own = <D extends { dispose(): void }>(d: D) => { owned.add(d); return d; };
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal.removeEventListener('abort', dispose);
    root.removeFromParent();
    for (const d of owned) d.dispose();
    owned.clear();
    mouthMounts.delete(world);
  }

  mouthMounts.add(world);
  try {
    world.updateWorldMatrix(true, true);
    const { blocked, sight } = mouthGuards(cp03);
    const height = new Float32Array(mouthCount).fill(-Infinity);
    const gradientX = new Float32Array(mouthCount);
    const gradientZ = new Float32Array(mouthCount);
    const source = new Uint8Array(mouthCount);
    const owners: MouthOwner[] = ['bench', 'valley', 'shelf', 'joint', 'cedar'];
    const faces: MouthFace[] = [];

    const hardName =
      /RightBankCedarSpur|rock[\s_-]*nose|boulder|asphalt|pavement|carriageway|roadway|guardrail|bridge[\s_-]*deck|culvert|channel|riverbed|water[\s_-]*surface|checkpoint|warning|marker|arrow|flag/i;
    const roadName =
      /(?:upper|return|bypass|public|main|race)[\s_-]*road|(?:road|highway)[\s_-]*(?:surface|deck|lane|shoulder)/i;
    const jobs: {
      mesh: T.Mesh; slot: number; start: number; end: number;
      owner?: MouthOwner; hard: boolean;
    }[] = [];

    world.traverseVisible(o => {
      if (!(o instanceof T.Mesh)) return;
      let inFord = false, inJoint = false, inCedar = false;
      const labels: string[] = [];
      for (let n: T.Object3D | null = o; n && n !== world; n = n.parent) {
        inFord ||= n === ford;
        inJoint ||= n === joints;
        inCedar ||= n === cedar;
        labels.push(n.name, String(n.userData.name ?? ''));
      }
      const label = labels.join(' ');
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const g = o.geometry, total = g.index?.count ?? g.attributes.position?.count ?? 0;
      const groups = Array.isArray(o.material) ? g.groups :
        [{ start: 0, count: total, materialIndex: 0 }];

      for (const group of groups) {
        const slot = group.materialIndex ?? 0, m = mats[slot];
        if (!m?.visible) continue;
        const owner = mouthReceiver(o.name, m.name, inFord, inJoint, inCedar);
        const hard = hardName.test(label + ' ' + m.name) ||
          roadName.test(m.name) ||
          (!owner && roadName.test(label) && !label.includes(mouthValley));
        // Unselected slots in the same earthwork and other Cedar terrain
        // can cover a nominated receiver. Record their height as a veto.
        const terrain = o.name === mouthBench || label.includes(mouthValley) ||
          (inCedar && /^Terrain\d+_/.test(o.name)) ||
          (inJoint && /^ford_to_cedar_graded_bank/.test(o.name));
        if (!owner && !hard && !terrain) continue;
        const start = Math.max(group.start, g.drawRange.start);
        const end = Math.min(total, group.start + group.count,
          g.drawRange.start + g.drawRange.count);
        if (end > start) jobs.push({ mesh: o, slot, start, end,
          owner: m.transparent ? undefined : owner, hard });
      }
    });

    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
    const instance = new T.Matrix4(), matrix = new T.Matrix4();
    const localBoxes = new Map<T.BufferGeometry, T.Box3>();
    let scanned = 0, lastYield = performance.now();

    for (const job of jobs) {
      const { mesh } = job, g = mesh.geometry;
      const pos = g.getAttribute('position');
      if (!pos) continue;
      let local = localBoxes.get(g);
      if (!local) {
        local = new T.Box3();
        if (g.boundingBox) local.copy(g.boundingBox);
        else for (let i = 0; i < pos.count; i++)
          local.expandByPoint(a.fromBufferAttribute(pos, i));
        localBoxes.set(g, local);
      }
      const instanced = mesh instanceof T.InstancedMesh ? mesh : undefined;
      for (let n = 0; n < (instanced?.count ?? 1); n++) {
        matrix.copy(mesh.matrixWorld);
        if (instanced) {
          instanced.getMatrixAt(n, instance);
          matrix.multiply(instance);
        }
        const box = local.clone().applyMatrix4(matrix);
        if (!mouthNear(box.min.x - 1, box.max.x + 1, box.min.z - 1, box.max.z + 1))
          continue;
        requireValue(!mesh.morphTargetInfluences?.length &&
          (mesh.type === 'Mesh' || !!instanced), `WP06c moving receiver ${mesh.name}`);
        const winding = Math.sign(matrix.determinant());
        const read = (p: T.Vector3, i: number) =>
          p.fromBufferAttribute(pos, g.index?.getX(i) ?? i).applyMatrix4(matrix);

        for (let i = job.start; i + 2 < job.end; i += 3) {
          if ((++scanned & 2047) === 0 && performance.now() - lastYield > 8) {
            await tick();
            signal.throwIfAborted();
            lastYield = performance.now();
          }
          read(a, i); read(b, i + 1); read(c, i + 2);
          const minX = Math.min(a.x, b.x, c.x), maxX = Math.max(a.x, b.x, c.x);
          const minZ = Math.min(a.z, b.z, c.z), maxZ = Math.max(a.z, b.z, c.z);
          if (!mouthNear(minX - 1, maxX + 1, minZ - 1, maxZ + 1)) continue;
          const ux = b.x - a.x, uz = b.z - a.z, uy = b.y - a.y;
          const vx = c.x - a.x, vz = c.z - a.z, vy = c.y - a.y;
          const det = ux * vz - uz * vx;
          const planar = Math.abs(det) > 1e-8;
          if (!planar && !job.hard) continue;
          const gx = planar ? (uy * vz - uz * vy) / det : 0;
          const gz = planar ? (ux * vy - uy * vx) / det : 0;
          const id = job.owner && -det * winding > 0 ?
            owners.indexOf(job.owner) + 1 : 0;

          // Shared bench material can include a level tread. Keep its tread
          // clear even if a separate named road mesh is absent at this XZ.
          const tread = job.owner === 'bench' && id > 0 && Math.hypot(gx, gz) < .19;
          const protect = job.hard || tread;
          const pad = protect ? .76 : 0;
          let touches = false;
          mouthCells(minX - pad, maxX + pad, minZ - pad, maxZ + pad, (k, x, z) => {
            const dx = x - a.x, dz = z - a.z;
            const u = planar ? (dx * vz - dz * vx) / det : -1;
            const v = planar ? (ux * dz - uz * dx) / det : -1;
            const inside = u >= -1e-7 && v >= -1e-7 && u + v <= 1.0000001;
            if (protect) {
              if (inside || segment(x, z, a.x, a.z, b.x, b.z).d <= pad ||
                  segment(x, z, b.x, b.z, c.x, c.z).d <= pad ||
                  segment(x, z, c.x, c.z, a.x, a.z).d <= pad) blocked[k] |= 1;
              return;
            }
            if (!inside) return;
            touches = true;
            const y = a.y + gx * dx + gz * dz;
            if (y < height[k] - .002) return;
            if (Math.abs(y - height[k]) <= .002 && id >= source[k]) return;
            height[k] = y;
            source[k] = id;
            gradientX[k] = gx;
            gradientZ[k] = gz;
          });
          if (touches && id && job.owner)
            faces.push({ a: a.clone(), b: b.clone(), c: c.clone(), owner: job.owner, id });
        }
      }
    }

    // Pack the actual top receiver, its elevation, and projected floor cover.
    // Height has 1 cm resolution. Filtering below compares each tap to the
    // receiving triangle's plane, including on steep return-bench faces.
    const data = new Uint8Array(mouthCount * 4);
    const coverage: Record<string, number> = {};
    const benchId = owners.indexOf('bench') + 1;
    for (let iz = 0; iz < mouthGrid.h; iz++) {
      const z = mouthGrid.z + iz + .5, section = mouthSection(z, arc);
      if (!section) continue;
      const deckY = !arc && z >= 4660 && z < 4677 ? bypassAt(z)?.y : undefined;
      const benchCeiling = deckY !== undefined && Number.isFinite(deckY)
        ? Math.min(mouthBenchCeiling, deckY - 2) : -Infinity;
      for (let ix = 0; ix < mouthGrid.w; ix++) {
        const k = iz * mouthGrid.w + ix, x = mouthGrid.x + ix + .5;
        if (!source[k]) continue;
        const bench = source[k] === benchId;
        if (arc) {
          const owner = owners[source[k] - 1];
          if (blocked[k] || (owner !== 'shelf' && owner !== 'valley' && owner !== 'joint'))
            continue;
        }
        if (blocked[k] && !(blocked[k] === mouthHighwayOnly && bench)) continue;
        if (bench && (height[k] > benchCeiling ||
            Math.hypot(gradientX[k], gradientZ[k]) < mouthBenchGrade)) continue;
        const across = x - section.x;
        const ref = section.y - .28 * across;
        if (height[k] < ref - 13 || height[k] > ref + 20) continue;
        const edge = across < 0 ? -across / section.upper : across / section.lower;
        const bank = 1 - smoothUnit((edge - .40) / .60);
        const fade = smoothUnit((z - (arc ? 4678 : 4628)) / 24) *
          smoothUnit((4980 - z) / 38);
        const damp = .79 + .13 * Math.sin(z * .081 + x * .16) +
          .08 * Math.sin(z * .19 - x * .37);
        const value = Math.round(255 * bank * fade * damp);
        if (!value) continue;
        const cm = Math.round((height[k] - 32) * 100);
        requireValue(cm >= 0 && cm <= 65535, 'WP06c elevation encoding');
        data.set([value, source[k], cm >> 8, cm & 255], 4 * k);
        const key = owners[source[k] - 1];
        coverage[key] = (coverage[key] ?? 0) + 1;
      }
    }
    if (!arc) {
      requireValue(coverage.bench && coverage.valley && coverage.joint,
        `WP06c missing approach floor ${JSON.stringify(coverage)}`);
    }

    const texture = own(new T.DataTexture(data, mouthGrid.w, mouthGrid.h));
    texture.minFilter = texture.magFilter = T.NearestFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;

    // A single multiplicative pass retains the pass05 lighting, surface
    // texture, vertex colour, and WP06b shader underneath. The small depth
    // offset puts the colour on the original triangles without lifting land.
    const coords: number[] = [], plane: number[] = [];
    for (const f of faces) {
      const ux = f.b.x - f.a.x, uz = f.b.z - f.a.z, uy = f.b.y - f.a.y;
      const vx = f.c.x - f.a.x, vz = f.c.z - f.a.z, vy = f.c.y - f.a.y;
      const d = ux * vz - uz * vx;
      const gx = (uy * vz - uz * vy) / d, gz = (ux * vy - uy * vx) / d;
      // Submit only triangles whose survey footprint contains active colour.
      const minX = Math.min(f.a.x, f.b.x, f.c.x), maxX = Math.max(f.a.x, f.b.x, f.c.x);
      const minZ = Math.min(f.a.z, f.b.z, f.c.z), maxZ = Math.max(f.a.z, f.b.z, f.c.z);
      let used = false;
      mouthCells(minX - 1, maxX + 1, minZ - 1, maxZ + 1, k => {
        if (source[k] === f.id && data[k * 4]) used = true;
      });
      if (!used) continue;
      for (const p of [f.a, f.b, f.c]) {
        coords.push(p.x, p.y, p.z);
        plane.push(gx, gz, f.id);
      }
    }
    const floorGeo = own(new T.BufferGeometry());
    floorGeo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    floorGeo.setAttribute('mouthPlane', new T.Float32BufferAttribute(plane, 3));
    floorGeo.computeBoundingSphere();
    const floorMat = own(new T.ShaderMaterial({
      uniforms: {
        field: { value: texture },
        grid: { value: new T.Vector4(mouthGrid.x, mouthGrid.z, mouthGrid.w, mouthGrid.h) },
      },
      vertexShader: `
        attribute vec3 mouthPlane;
        varying vec3 p;
        varying vec3 face;
        void main() {
          p = position;
          face = mouthPlane;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D field;
        uniform vec4 grid;
        varying vec3 p;
        varying vec3 face;

        float cover(vec2 cell) {
          vec2 centre = cell + vec2(0.5);
          vec4 v = texture2D(field, centre / grid.zw);
          float owner = floor(v.g * 255.0 + 0.5);
          if (abs(owner - face.z) > 0.25) return 0.0;
          float y = 32.0 + (floor(v.b * 255.0 + 0.5) * 256.0
                            + floor(v.a * 255.0 + 0.5)) * 0.01;
          float expected = p.y + dot(face.xy, grid.xy + centre - p.xz);
          return v.r * (1.0 - smoothstep(0.10, 0.40, abs(y - expected)));
        }

        void main() {
          vec2 uv = p.xz - grid.xy - vec2(0.5);
          if (any(lessThan(uv, vec2(0.0))) ||
              any(greaterThanEqual(uv, grid.zw - vec2(1.0)))) discard;
          ${arc ? 'if (cover(floor(uv + vec2(0.5))) <= 0.0) discard;' : ''}
          if (abs(face.z - ${benchId.toFixed(1)}) < 0.25) {
            // Test the rendered point and its own cell before mixing neighbours.
            if (p.y > ${mouthBenchCeiling} || length(face.xy) < ${mouthBenchGrade} ||
                cover(floor(uv + vec2(0.5))) <= 0.0) discard;
          }
          vec2 i = floor(uv), t = fract(uv);
          float m = mix(mix(cover(i), cover(i + vec2(1,0)), t.x),
                        mix(cover(i + vec2(0,1)), cover(i + vec2(1)), t.x), t.y);
          if (m < 0.009) discard;
          float duff = 0.5 + 0.5 * sin(p.x * 0.71 + p.z * 0.29
                                      + 1.7 * sin(p.z * 0.23));
          vec3 tint = mix(vec3(0.59, 0.70, 0.61), vec3(0.69, 0.73, 0.60), duff);
          gl_FragColor = vec4(mix(vec3(1.0), tint, m), 1.0);
        }`,
      side: T.DoubleSide, transparent: true, blending: T.MultiplyBlending, premultipliedAlpha: true,
      depthTest: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }));
    floorMat.forceSinglePass = true;
    const floor = new T.Mesh(floorGeo, floorMat);
    floor.name = 'WP06c | Duff across return bench, Ford bank and Cedar tie';
    floor.raycast = () => {};
    root.add(floor);

    const existing: { x: number; z: number; radius: number }[] = [];
    const oldPose = new T.Matrix4(), oldPosition = new T.Vector3();
    const oldScale = new T.Vector3(), oldRotation = new T.Quaternion();
    for (const proto of Object.values(trees)) {
      const part = proto.parts[0];
      for (let i = 0; i < part.count; i++) {
        part.getMatrixAt(i, oldPose);
        oldPose.premultiply(part.matrixWorld);
        oldPose.decompose(oldPosition, oldRotation, oldScale);
        const radius = proto.radius * Math.max(Math.abs(oldScale.x), Math.abs(oldScale.z));
        if (mouthNear(oldPosition.x - radius, oldPosition.x + radius,
            oldPosition.z - radius, oldPosition.z + radius))
          existing.push({ x: oldPosition.x, z: oldPosition.z, radius });
      }
    }

    const stands: Record<MouthTree, MouthRoot[]> = { RoadOak: [], RoadPine: [] };
    const ferns: MouthRoot[] = [];
    const reachCounts = designStands.map(() => ({ trees: 0, ferns: 0 }));
    function canSeat(k: number, x: number, z: number, radius: number, fern: boolean) {
      if (data[k * 4] < (fern ? 40 : 55)) return false;
      const gx = gradientX[k], gz = gradientZ[k];
      if (Math.hypot(gx, gz) > (fern ? 1.65 : 1.25)) return false;
      // A crown can overhang its bank. It must clear both runways, the
      // sightlines, and the actual footprint of the original rock nose.
      let clear = true;
      const r = radius + .8;
      mouthCells(x - r, x + r, z - r, z + r, (q, px, pz) => {
        const d = Math.hypot(px - x, pz - z);
        if (d > r) return;
        if (blocked[q] || sight[q]) clear = false;
        if (d <= (fern ? 1.05 : 1.5) &&
            (!source[q] || Math.abs(height[q] - height[k] -
              gx * (px - x) - gz * (pz - z)) > .42)) clear = false;
      });
      return clear;
    }

    for (const [j, [centreZ, shift, length, width, stems]] of designStands.entries()) {
      // Pick viable roots within each authored stand. Shorter trees occupy
      // the downhill edge, and the lower fern fans follow that same stand.
      const options: { k: number; x: number; z: number; across: number; rank: number }[] = [];
      mouthCells(mouthGrid.x, mouthGrid.x + mouthGrid.w, centreZ - length,
        centreZ + length, (k, x, z) => {
          const row = mouthSection(z, arc);
          if (!row || !data[k * 4]) return;
          const along = (z - centreZ) / length;
          const across = (x - row.x - shift - along * 3.2) / width;
          const d = along * along + across * across;
          if (d < 1) options.push({ k, x, z, across,
            rank: noise(k + j * 173) - .30 * d });
        });
      options.sort((a, b) => b.rank - a.rank);
      for (const fern of [false, true]) {
        const wanted = fern ? stems * 3 : stems;
        let count = 0;
        for (const { k, x, z, across } of options) {
          if (count >= wanted) break;
          const seed = k + 311 * j;
          if (fern && across < -.25) continue;
          const kind: MouthTree = noise(seed + 7) < .27 + .46 * j / 10 ?
            'RoadPine' : 'RoadOak';
          const h = fern ? .65 + .47 * noise(seed + 8) :
            (6.3 + 3.8 * noise(seed + 8)) * (1 - .22 * across);
          const radius = fern ? h * .91 : h * (kind === 'RoadPine' ? .31 : .43);
          if (!canSeat(k, x, z, radius, fern)) continue;
          if (fern) {
            if (ferns.some(p => Math.hypot(x - p.x, z - p.z) < 1.55) ||
                existing.some(p => Math.hypot(x - p.x, z - p.z) < .95)) continue;
          } else if (existing.some(p => Math.hypot(x - p.x, z - p.z) <
              .78 * (p.radius + radius))) continue;

          const p = { x, z, y: height[k], gx: gradientX[k], gz: gradientZ[k],
            h, radius, yaw: noise(seed + 9) * 2 * Math.PI, seed };
          if (fern) {
            ferns.push(p);
            reachCounts[j].ferns++;
          } else {
            stands[kind].push(p);
            existing.push(p);
            reachCounts[j].trees++;
          }
          count++;
        }
      }
    }

    const pose = new T.Object3D(), up = new T.Vector3(0, 1, 0);
    const normal = new T.Vector3(), shade = new T.Color();
    let triangles = coords.length / 9, batches = 1;
    function batch(
      label: string, geo: T.BufferGeometry, mat: T.Material | T.Material[],
      plants: MouthRoot[], configure: (p: MouthRoot) => void,
    ) {
      if (!plants.length) return;
      const mesh = own(new T.InstancedMesh(geo, mat, plants.length));
      mesh.name = label;
      for (const [i, p] of plants.entries()) {
        pose.position.set(p.x, p.y, p.z);
        pose.rotation.set(0, p.yaw, 0);
        configure(p);
        pose.updateMatrix();
        mesh.setMatrixAt(i, pose.matrix);
        const v = .83 + .15 * noise(p.seed + 19);
        mesh.setColorAt(i, shade.setRGB(v, v, v * .97));
      }
      mesh.computeBoundingSphere();
      mesh.raycast = () => {};
      root.add(mesh);
      triangles += plants.length * (geo.index?.count ?? geo.attributes.position.count) / 3;
      batches++;
    }

    for (const kind of ['RoadOak', 'RoadPine'] as const) {
      const proto = trees[kind];
      for (const part of proto.parts)
        batch(`WP06c | ${kind}`, part.geometry, part.material, stands[kind], p => {
          const sy = p.h / proto.height;
          pose.scale.set(p.radius / proto.radius, sy, p.radius / proto.radius);
          pose.position.y -= proto.bottom * sy + .12;
        });
    }
    const fernGeo = own(foliage('fern', true));
    const fernMat = own(new T.MeshLambertMaterial({
      vertexColors: true, side: T.DoubleSide,
    }));
    batch('WP06c | Fern fans at downhill crown breaks', fernGeo, fernMat, ferns, p => {
      normal.set(-p.gx, 1, -p.gz).normalize();
      pose.quaternion.setFromUnitVectors(up, normal);
      pose.rotateY(p.yaw);
      pose.position.addScaledVector(normal, -.04);
      pose.scale.set(p.h, p.h * .82, p.h);
    });

    const arcTrees = [...stands.RoadOak, ...stands.RoadPine];

    if (arc) {
      // Extend the damp core slightly downhill under each accepted crown.
      // Only strengthen painted cells. Gaps and protected cells stay empty.
      for (const p of arcTrees) {
        const cx = p.x + .35 * p.radius, cz = p.z;
        const rx = 1.35 * p.radius, rz = 1.70 * p.radius;
        mouthCells(cx - rx, cx + rx, cz - rz, cz + rz, (k, x, z) => {
          const byte = 4 * k;
          if (blocked[k] || data[byte] < 40) return;
          const d = Math.hypot((x - cx) / rx, (z - cz) / rz);
          const shade = Math.round(225 * (1 - smoothUnit(d)));
          data[byte] = Math.max(data[byte], shade);
        });
      }
      texture.needsUpdate = true;
    }

    // The floor geometry is already in world coordinates. This temporary
    // identity mesh permits a local intersection without enabling gameplay
    // raycasts on the mounted floor or adding anything to the scene.
    const probeFloor = arc ? new T.Mesh(floorGeo, floorMat) : undefined;
    const planeAttr = floorGeo.getAttribute('mouthPlane');

    function probeWeight(x: number, y: number, z: number, id: number) {
      if (!probeFloor) return 0;
      const ray = new T.Raycaster(
        new T.Vector3(x, y + .12, z), new T.Vector3(0, -1, 0), 0, .24,
      );
      const hits = ray.intersectObject(probeFloor, false);
      for (const hit of hits) {
        if (!hit.face || planeAttr.getZ(hit.face.a) !== id) continue;
        const gx = planeAttr.getX(hit.face.a), gz = planeAttr.getY(hit.face.a);
        const ux = x - mouthGrid.x - .5, uz = z - mouthGrid.z - .5;
        const ix = Math.floor(ux), iz = Math.floor(uz);
        const tx = ux - ix, tz = uz - iz;
        function tap(col: number, row: number) {
          if (col < 0 || col >= mouthGrid.w || row < 0 || row >= mouthGrid.h) return 0;
          const k = 4 * (row * mouthGrid.w + col);
          if (data[k + 1] !== id) return 0;
          const encodedY = 32 + (256 * data[k + 2] + data[k + 3]) * .01;
          const planeY = hit.point.y + gx * (col - ux) + gz * (row - uz);
          return data[k] / 255 *
            (1 - T.MathUtils.smoothstep(Math.abs(encodedY - planeY), .10, .40));
        }
        if (!tap(Math.floor(ux + .5), Math.floor(uz + .5))) continue;
        return T.MathUtils.lerp(
          T.MathUtils.lerp(tap(ix, iz), tap(ix + 1, iz), tx),
          T.MathUtils.lerp(tap(ix, iz + 1), tap(ix + 1, iz + 1), tx), tz,
        );
      }
      return 0;
    }

    const arcWindows = arc ? shelfArcWindows.map(w => {
      const id = owners.indexOf(w.owner) + 1;
      const inside = (x: number, z: number) =>
        Math.hypot((x - w.x) / w.rx, (z - w.z) / w.rz) <= 1;
      let floorCells = 0, weightedM2 = 0;
      mouthCells(w.x - w.rx, w.x + w.rx, w.z - w.rz, w.z + w.rz, (k, x, z) => {
        const byte = 4 * k;
        if (!inside(x, z) || data[byte + 1] !== id || !data[byte]) return;
        floorCells++;
        weightedM2 += data[byte] / 255;
      });
      const crowns = arcTrees.filter(p => {
        if (!inside(p.x, p.z)) return false;
        const k = Math.floor(p.z - mouthGrid.z) * mouthGrid.w +
          Math.floor(p.x - mouthGrid.x);
        return source[k] === id;
      }).length;
      return {
        window: w.name, owner: w.owner, floorCells, weightedM2,
        crowns, probeWeight: probeWeight(w.x, w.y, w.z, id),
      };
    }) : [];

    const stats = {
      ...(arc ? { arcWindows } : {}),
      floorSquareMetresByOwner: coverage,
      floorTriangles: coords.length / 9,
      oaks: stands.RoadOak.length, pines: stands.RoadPine.length,
      ferns: ferns.length, triangles, batches,
      stands: reachCounts.map((counts, i) => ({ worldZ: designStands[i][0], ...counts })),
    };
    // A populated last stand alone cannot count as a forest approach.
    if (arc) {
      console.table(arcWindows);
      const earlyShelf = arcWindows.some(w =>
        w.owner === 'shelf' && w.weightedM2 >= 24 &&
        w.crowns >= 2 && w.probeWeight >= .25);
      const lowerFord = arcWindows.some(w =>
        w.owner === 'valley' && w.weightedM2 >= 24 && w.crowns >= 1);
      const noseApproach = arcWindows.some(w =>
        w.owner === 'joint' && w.weightedM2 >= 24 && w.crowns >= 1);
      requireValue(earlyShelf && lowerFord && noseApproach,
        `Shelf arc lacks grounded approach cover: ${JSON.stringify(arcWindows)}`);
    }
    for (const [first, end] of [[0, 3], [3, 8], [8, 11]]) {
      requireValue(reachCounts.slice(first, end).some(v => v.trees > 0),
        `WP06c empty canopy reach ${first}–${end - 1}: ${JSON.stringify(stats)}`);
    }
    root.userData.stats = stats;
    root.matrixAutoUpdate = false;
    root.matrix.copy(world.matrixWorld).invert();
    signal.addEventListener('abort', dispose, { once: true });
    signal.throwIfAborted();
    world.add(root);
    signal.throwIfAborted();
    root.updateMatrixWorld(true);
    return { dispose, stats };
  } catch (error) {
    dispose();
    throw error;
  }
}
