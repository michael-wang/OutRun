import {artGroundKey} from './wr-r9-art-ground';
import cedarBankBake from '../../content/stages/mountain/wr-cedar-bank-bake.json';
import {wildRidgeLocalQuery} from './wr-local-query';
// src/mountain/wr-cedar-entry-canopy.ts
//
// Capture the native Cedar scene before openWildlifeVerge. Mount against the
// finished scene after WP04, WP05 and the existing canopy selections.
// No separate bake. The downstream audit supplies whole-tree exemplars.
// Its face ordinals are never applied to an entry mesh.
//
// Main-menu comparison landmarks, in HUD metres:
// 6140 rock nose, 6200 CP3 entry, 6334 and 6462 WP04 benches,
// 6550 outwash exit, 6740 tributary reach, 6920 WP05B handoff.
// The reported 166.6226 s / 4 CP run is the existing comparison baseline.
// Entry coverage, PC views and race results require a run of this source.

import * as T from 'three';
import {r8Art} from './canyon-road';
import {cedarCompanion} from './wr-r8-landscape';
import assets from '../generated/roadside-trees.json';
import audit from '../../content/stages/mountain/wr-production-canopy-audited.json';
import { halfForSide, highwayCenter, integration, sample } from './canyon-road';
import { bakeCard, lodMaterial } from './wr-production-canopy';

const FROM = 6200;
const TO = 6920; // Exclusive. WP05B owns the continuation.
const ENTRY = new Set([38, 148, 258, 368, 478, 588, 698]);
const STREAM = /^Forest_mass_(\d+)_(\d+)$/;
const CELL = 16;
const CHUNK = 80;
const MARGIN = 2.65;

type Model = 'RoadPine' | 'RoadOak';
type Edit = { vertices: number; count: number; remove: number[] };
type Disposable = { dispose(): void };
type Own = <D extends Disposable>(d: D) => D;

const downstream: Record<string, Edit> = audit.cedar.edits;
const active = new WeakSet<T.Object3D>();

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw Error(`WR cedar entry | ${message}`);
}

function yieldFrame() {
  return new Promise<void>(resolve => setTimeout(resolve, 0));
}

function key(x: number, z: number) {
  return `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
}

function random(n: number) {
  const v = Math.sin(n * 19.417 + 43.71) * 43758.5453;
  return v - Math.floor(v);
}

function relativeTo(mesh: T.Object3D, site: T.Object3D) {
  return new T.Matrix4().copy(site.matrixWorld).invert().multiply(mesh.matrixWorld);
}

function translationOnly(site: T.Object3D) {
  const v = new T.Vector3().setFromMatrixPosition(site.matrixWorld);
  check(site.matrixWorld.equals(new T.Matrix4().makeTranslation(v.x, v.y, v.z)),
    'unsupported Cedar world transform');
  return v;
}

function supported(mesh: T.Mesh) {
  const g = mesh.geometry;
  const p = g.getAttribute('position');
  const count = g.index?.count ?? p?.count ?? 0;
  return mesh.type === 'Mesh' && !!p && p.itemSize === 3 && count > 0 &&
    count % 3 === 0 && !Object.keys(g.morphAttributes).length &&
    g.drawRange.start === 0 && g.drawRange.count >= count &&
    g.groups.every(group => Number.isInteger(group.start) &&
      Number.isInteger(group.count) && group.start >= 0 && group.count >= 0 &&
      group.start % 3 === 0 && group.count % 3 === 0 && group.start + group.count <= count);
}

type Source = {
  mesh: T.Mesh;
  family: number;
  suffix: number;
  matrix: T.Matrix4;
  original: T.BufferGeometry;
  seeds: Set<number>;
};

type Shape = {
  topology: string;
  // Sorted normalized vertex heights and horizontal edge lengths.
  levels: number[];
  edges: number[];
};

type Part = {
  src: Source;
  faces: number[];
  box: T.Box3;
  x: number;
  z: number;
  h: number;
  w: number;
  seeded: boolean;
  partial: boolean;
  shape?: Shape;
};

type Owner = {
  stem: Part;
  parts: Part[];
  uncertain: boolean;
};

function split(src: Source): Part[] {
  const g = src.original, p = g.getAttribute('position'), ix = g.index;
  const count = ix?.count ?? p.count;
  const parent = Uint32Array.from({ length: p.count }, (_, i) => i);
  const book = new Map<string, number>();
  const v = new T.Vector3();

  function root(i: number) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  const at = (i: number) => ix ? ix.getX(i) : i;

  // Use the weld precision of the supplied Cedar bake. Never weld siblings
  // across material streams or across forest families.
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    check(Number.isFinite(v.x + v.y + v.z), `invalid position in ${src.mesh.name}`);
    const k = `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`;
    const seen = book.get(k);
    if (seen === undefined) book.set(k, i);
    else parent[i] = root(seen);
  }
  for (let i = 0; i < count; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    check([a, b, c].every(j => Number.isInteger(j) && j >= 0 && j < p.count),
      `invalid triangle in ${src.mesh.name}`);
    parent[root(b)] = root(a);
    parent[root(c)] = root(a);
  }

  const bins = new Map<number, { faces: number[]; box: T.Box3; seeds: number }>();
  for (let i = 0; i < count; i += 3) {
    const id = root(at(i));
    let bin = bins.get(id);
    if (!bin) {
      bin = { faces: [], box: new T.Box3(), seeds: 0 };
      bins.set(id, bin);
    }
    bin.faces.push(i / 3);
    if (src.seeds.has(i / 3)) bin.seeds++;
    for (let j = 0; j < 3; j++) {
      bin.box.expandByPoint(v.fromBufferAttribute(p, at(i + j)).applyMatrix4(src.matrix));
    }
  }

  return Array.from(bins.values(), ({ faces, box, seeds }) => ({
    src, faces, box,
    x: (box.min.x + box.max.x) / 2,
    z: (box.min.z + box.max.z) / 2,
    h: box.max.y - box.min.y,
    w: Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z),
    seeded: seeds === faces.length,
    partial: seeds > 0 && seeds !== faces.length,
  }));
}

// Compare the actual welded triangle connectivity, not just face count.
// First-use numbering tolerates different glTF vertex offsets. A reordered
// primitive can conservatively miss a template.
function shape(part: Part): Shape {
  if (part.shape) return part.shape;
  const g = part.src.original, p = g.getAttribute('position');
  const ids = new Map<string, number>();
  const verts: T.Vector3[] = [], path: number[] = [], edges: number[] = [];
  const v = new T.Vector3();
  for (const f of part.faces) {
    const corners: number[] = [];
    for (let j = 0; j < 3; j++) {
      v.fromBufferAttribute(p, g.index?.getX(f * 3 + j) ?? f * 3 + j);
      const k = `${Math.round(v.x * 1e4)},${Math.round(v.y * 1e4)},${Math.round(v.z * 1e4)}`;
      let id = ids.get(k);
      if (id === undefined) {
        id = verts.length;
        verts.push(v.clone().applyMatrix4(part.src.matrix));
        ids.set(k, id);
      }
      corners.push(id);
      path.push(id);
    }
    for (let j = 0; j < 3; j++) {
      const a = verts[corners[j]], b = verts[corners[(j + 1) % 3]];
      edges.push(Math.hypot(a.x - b.x, a.z - b.z));
    }
  }
  const asc = (a: number, b: number) => a - b;
  edges.sort(asc);
  const max = Math.max(.0001, edges[edges.length - 1]);
  const levels = verts.map(a => (a.y - part.box.min.y) / Math.max(.0001, part.h)).sort(asc);
  part.shape = {
    topology: `${part.src.suffix}/${path.join('.')}`,
    levels,
    edges: edges.map(d => d / max),
  };
  return part.shape;
}

function samePart(a: Part, b: Part) {
  if (a.src.suffix !== b.src.suffix || a.faces.length !== b.faces.length) return false;
  const x = shape(a), y = shape(b);
  return x.topology === y.topology &&
    x.levels.every((v, i) => Math.abs(v - y.levels[i]) <= .12) &&
    x.edges.every((v, i) => Math.abs(v - y.edges[i]) <= .13);
}

function ownerIndex(parts: Part[]) {
  const owners: Owner[] = [];
  const stems = new Set<Part>();
  const grid = new Map<string, Owner[]>();
  for (const stem of parts) {
    if (stem.src.suffix !== 2 || stem.faces.length !== 24) continue;
    // Keep out-of-window stems as competing owners too.
    const owner = { stem, parts: [stem], uncertain: false };
    owners.push(owner);
    stems.add(stem);
    const k = key(stem.x, stem.z), bin = grid.get(k) ?? [];
    bin.push(owner);
    grid.set(k, bin);
  }
  function nearby(p: Part) {
    const found: Owner[] = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const bin = grid.get(key(p.x + dx * CELL, p.z + dz * CELL));
      if (bin) found.push(...bin);
    }
    return found;
  }

  for (const p of parts) {
    if (stems.has(p)) continue;
    const choices: { o: Owner; d: number }[] = [];
    for (const o of nearby(p)) {
      const t = o.stem, d = Math.hypot(p.x - t.x, p.z - t.z);
      if (p.box.max.y < t.box.min.y + .30 || p.box.min.y > t.box.max.y + 7.2) continue;

      // Out-of-vocabulary tiers on this axis veto a swap. A low, separately
      // rooted shrub off the axis can survive underneath adjacent branches.
      if (p.src.suffix > 2 || p.h > 18 || p.w > 20) {
        const axis = Math.max(.55, Math.min(4.7, p.w * .46));
        if (d <= axis && (d <= .65 || p.box.min.y >= t.box.min.y + .30))
          o.uncertain = true;
        continue;
      }
      if (p.src.suffix === 2) {
        if (d >= Math.max(1.1, p.w * .73) ||
            p.box.min.y <= t.box.min.y + .30 || p.box.min.y >= t.box.max.y) continue;
      } else if (d > Math.max(2, Math.min(4.7, p.w * .46)) ||
          p.box.min.y < t.box.min.y - .15) continue;
      choices.push({ o, d });
    }
    choices.sort((a, b) => a.d - b.d);
    const first = choices[0];
    if (!first) continue;
    const tolerance = p.src.suffix === 2 ? .22 : .43;
    const tied = choices.filter(a => a.d <= first.d + tolerance);
    if (tied.length > 1 || p.src.family !== first.o.stem.src.family) {
      for (const a of tied) a.o.uncertain = true;
    } else {
      first.o.parts.push(p);
    }
  }
  for (const o of owners) {
    if (nearby(o.stem).some(n => n !== o &&
        Math.hypot(n.stem.x - o.stem.x, n.stem.z - o.stem.z) < .65 &&
        n.stem.box.intersectsBox(o.stem.box))) o.uncertain = true;
  }
  return owners;
}

function plausible(o: Owner) {
  return !o.uncertain && o.stem.h >= 1.65 && o.stem.h <= 23 && o.stem.w <= 9 &&
    o.parts.some(p => p.src.suffix === 0) && o.parts.some(p => p.src.suffix === 1);
}

function bounds(o: Owner) {
  const box = new T.Box3();
  for (const p of o.parts) box.union(p.box);
  return box;
}

// A complete example must have the same inventory and a one-to-one match of
// parts at corresponding levels. No subset match and no nearest-tree fill.
function repeats(o: Owner, ref: Owner) {
  if (o.parts.length !== ref.parts.length || !samePart(o.stem, ref.stem)) return false;
  const used = new Set<Part>([ref.stem]);
  const base = o.stem.box.min.y, rb = ref.stem.box.min.y;
  for (const p of o.parts) {
    if (p === o.stem) continue;
    const level = (p.box.min.y - base) / o.stem.h;
    const radial = Math.hypot(p.x - o.stem.x, p.z - o.stem.z) / Math.max(.5, p.w);
    const matches = ref.parts.filter(q => !used.has(q) && samePart(p, q) &&
      Math.abs(level - (q.box.min.y - rb) / ref.stem.h) <= .24 &&
      Math.abs(radial - Math.hypot(q.x - ref.stem.x, q.z - ref.stem.z) /
        Math.max(.5, q.w)) <= .23 &&
      Math.abs(p.h / o.stem.h - q.h / ref.stem.h) <= .32);
    if (!matches.length) return false;
    matches.sort((a, b) =>
      Math.abs(level - (a.box.min.y - rb) / ref.stem.h) -
      Math.abs(level - (b.box.min.y - rb) / ref.stem.h));
    used.add(matches[0]);
  }
  return used.size === ref.parts.length;
}

function strip() {
  const rows = [];
  const reach = (p: ReturnType<typeof sample>) =>
    Math.max(halfForSide(p, -1), halfForSide(p, 1)) + p.shoulder;
  for (let s = FROM - 160; s <= TO + 160; s += 2) {
    const r = sample(s), h = highwayCenter(r.z);
    rows.push({ s, x: r.x, z: r.z, h: h.x, edge: reach(r), heading: r.heading });
  }
  return rows;
}

function roadAt(x: number, z: number, rows: ReturnType<typeof strip>) {
  let near = Infinity, station = NaN, side = 0, clear = Infinity;
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i], dz = b.z - a.z;
    for (const highway of [false, true]) {
      const ax = highway ? a.h : a.x, dx = (highway ? b.h : b.x) - ax;
      const t = T.MathUtils.clamp(((x - ax) * dx + (z - a.z) * dz) /
        Math.max(1e-9, dx * dx + dz * dz), 0, 1);
      const rx = x - ax - t * dx, rz = z - a.z - t * dz, d = Math.hypot(rx, rz);
      clear = Math.min(clear, d - (highway ? 7.9 : Math.max(a.edge, b.edge)));
      if (!highway && d < near) {
        near = d;
        station = a.s + t * (b.s - a.s);
        side = -rx * Math.cos(a.heading) - rz * Math.sin(a.heading);
      }
    }
  }
  return { station, side, clear };
}

// Lossless ordered triangle keys let existing wildlife / WP05 masks compact,
// clone or re-index a mesh. All three corners of every original face must
// still occur exactly once in visible geometry at commit time.
function vertexKeys(g: T.BufferGeometry) {
  const p = g.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => `${p.getX(i)},${p.getY(i)},${p.getZ(i)}`);
}

function triangle(g: T.BufferGeometry, keys: string[], face: number) {
  const i = face * 3, ix = g.index;
  const a = keys[ix?.getX(i) ?? i], b = keys[ix?.getX(i + 1) ?? i + 1];
  const c = keys[ix?.getX(i + 2) ?? i + 2];
  // Preserve winding while allowing a cyclic rotation of the first corner.
  if (b < a && b <= c) return `${b}|${c}|${a}`;
  if (c < a && c < b) return `${c}|${a}|${b}`;
  return `${a}|${b}|${c}`;
}

type Mask = { src: Source; keys: string[] };
type Tree = {
  band?: number;
  x: number; y: number; z: number; s: number; side: number; clear: number;
  height: number; radius: number; yaw: number; tone: number; model: Model;
  masks: Mask[];
};

async function survey(site: T.Object3D, signal: AbortSignal) {
  site.updateWorldMatrix(true, true);
  const offset = translationOnly(site);
  const known = new Set(Object.keys(downstream).map(n => Number(STREAM.exec(n)?.[1])));
  const sources: Source[] = [], names = new Set<string>();
  const unsupported = new Set<number>();
  site.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    let node: T.Object3D | null = o;
    while (node && node !== site && !STREAM.test(node.name)) node = node.parent;
    if (!node || node === site) return;
    const [, f, n] = STREAM.exec(node.name)!;
    const family = Number(f), suffix = Number(n);
    if (!known.has(family) && !ENTRY.has(family)) return;
    if (!supported(o) || names.has(node.name)) {
      unsupported.add(family);
      return;
    }
    names.add(node.name);
    const g = o.geometry, edit = downstream[node.name];
    const count = g.index?.count ?? g.getAttribute('position').count;
    const exact = edit && edit.vertices === g.getAttribute('position').count && edit.count === count;
    sources.push({ mesh: o, family, suffix, original: g, matrix: relativeTo(o, site),
      seeds: new Set(exact ? edit.remove : []) });
  });

  const parts: Part[] = [];
  for (const src of sources) {
    if (unsupported.has(src.family)) continue;
    signal.throwIfAborted();
    for (const part of split(src)) parts.push(part);
    await yieldFrame();
  }
  signal.throwIfAborted();
  const owners = ownerIndex(parts);
  const plants = audit.cedar.planting;
  const examples: Owner[] = [];
  for (const o of owners) {
    if (!plausible(o) || !o.parts.every(p => p.seeded && !p.partial)) continue;
    // The supplied offline authoring script placed each plant at its exact
    // stem XZ, in Cedar-local metres.
    const anchors = plants.filter(a => a.s >= TO && a.s <= 8109 &&
      Math.hypot(a.x - o.stem.x, a.z - o.stem.z) < .04);
    if (anchors.length === 1) examples.push(o);
  }
  check(examples.length, 'no complete downstream audit exemplars');

  const rows = strip(), trees: Tree[] = [];
  const strings = new Map<Source, string[]>();
  const rejected: Record<string, number> = {};
  const reject = (reason: string) => { rejected[reason] = (rejected[reason] ?? 0) + 1; };

  for (const o of owners) {
    const p = o.stem;
    if (!ENTRY.has(p.src.family)) continue;
    const at = roadAt(p.x + offset.x, p.z + offset.z, rows);
    if (at.station < FROM || at.station >= TO || at.clear > 65) continue;
    if (!plausible(o)) { reject('incomplete or ambiguous owner'); continue; }
    if (o.parts.some(q => q.partial || q.seeded)) { reject('downstream mask'); continue; }
    if (!examples.some(ref => repeats(o, ref))) { reject('whole shape unmatched'); continue; }

    const box = bounds(o);
    const seed = p.x * .791 + p.z * 1.727;
    const pocket = Math.floor((at.station + (at.side < 0 ? 31 : 0)) / 43);
    const moistPocket = random(pocket * 7.1 + Math.sign(at.side)) > .61;
    const model = moistPocket && at.clear > 13 && random(seed) < .58 ? 'RoadOak' : 'RoadPine';
    const nativeHeight = box.max.y - p.box.min.y;
    const height = Math.min(24, nativeHeight * (.91 + .09 * random(seed + 1)));
    // Fit the crown inside both native horizontal extents. The exact
    // normalized asset radius is used below, including off-axis branches.
    const radius = Math.min(at.clear - MARGIN,
      p.x - box.min.x, box.max.x - p.x, p.z - box.min.z, box.max.z - p.z,
      height * (model === 'RoadOak' ? .38 : .31) * (.88 + .12 * random(seed + 2)));
    if (radius < height * .105 || radius < 1 || height < 5) {
      reject('crown clearance'); continue;
    }
    const masks = o.parts.map(q => {
      let keys = strings.get(q.src);
      if (!keys) {
        keys = vertexKeys(q.src.original);
        strings.set(q.src, keys);
      }
      return { src: q.src, keys: q.faces.map(f => triangle(q.src.original, keys, f)) };
    });
    trees.push({ x: p.x, y: p.box.min.y, z: p.z, s: at.station, side: at.side,
      clear: at.clear, height, radius, yaw: random(seed + 3) * 2 * Math.PI,
      model, tone: .86 + .12 * random(seed + pocket), masks });
  }
  return { trees, offset, examples: examples.length, rejected, unsupported: [...unsupported] };
}

// WP05D: replace whole *verified visual-only* bands; don't infer ownership
// from overlapping crowns. The mixed 588 band and downstream are untouched.
async function surveyWholeBands(site: T.Object3D, signal: AbortSignal) {
  site.updateWorldMatrix(true, true);
  const offset = translationOnly(site);
  const expected: Record<number, number[]> = {
    38: [0, 0, 6216, 7207, 7200],
    148: [0, 0, 6260, 7296, 7296],
    258: [828, 762, 10124, 10704, 10704],
    368: [3738, 4002, 8608, 6096, 6096],
    478: [7554, 7356, 10920, 3696, 3696],
  };
  const materials = ['Conifer shade', 'Conifer light', 'Bark', 'Broadleaf light', 'Broadleaf shade'];
  const hide = new Map<number, T.Mesh[]>();
  const trunks: Source[] = [];
  const names = new Set<string>();
  site.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    const m = STREAM.exec(o.name);
    if (!m || !expected[+m[1]]) return;
    const f = +m[1], k = +m[2], g = o.geometry;
    check(!names.has(o.name) && supported(o) && !downstream[o.name] &&
      !Array.isArray(o.material) && o.material.name === materials[k] &&
      (g.index?.count ?? g.getAttribute('position').count) / 3 === expected[f][k],
      'native visual band drift ' + o.name);
    names.add(o.name);
    const bin = hide.get(f) ?? [];
    bin.push(o); hide.set(f, bin);
    if(k === 2) trunks.push({mesh:o, family:f, suffix:k, original:g,
      matrix:relativeTo(o,site), seeds:new Set()});
  });
  for (const [key, counts] of Object.entries(expected)) for (const [i, n] of counts.entries()) {
    check(!n || names.has('Forest_mass_' + key + '_' + i), 'missing native visual band');
  }
  const rows=strip(), trees: Tree[]=[];
  const rejected: Record<string,number> = {};
  const occupied: {x:number,z:number}[]=[];
  for (const src of trunks) {
    signal.throwIfAborted();
    for(const p of split(src)) {
      if(p.faces.length!==24 || p.h<7 || p.h>19 || p.w<.35 || p.w>3) continue;
      const at=roadAt(p.x+offset.x,p.z+offset.z,rows);
      if(!(at.station>=FROM && at.station<6890) || at.clear<4.15) continue;
      if (occupied.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<2.45)) continue;
      const seed=p.x*.791+p.z*1.727;
      // The far population is thinner and rendered as cards; hold open the
      // forest breaks of the original ecology instead of filling a grid.
      if (at.clear>88 && random(seed+11)<.48) continue;
      const mix=T.MathUtils.smoothstep(at.station,6470,6810);
      const model=random(seed+4)<mix ? 'RoadPine' : 'RoadOak';
      const height=T.MathUtils.clamp(p.h*(1.30+random(seed+2)*.28),11,24);
      const radius=Math.min(at.clear-2.65,height*(model==='RoadOak'?.28:.21),
        3.5+2.3*random(seed+7));
      if(radius<1.15) continue;
      occupied.push(p);
      trees.push({x:p.x,y:p.box.min.y,z:p.z,s:at.station,side:at.side,clear:at.clear,
        height,radius,model,yaw:random(seed+3)*Math.PI*2,tone:.80+.21*random(seed+6),masks:[],band:src.family});
    }
    await yieldFrame();
  }
  return {trees,offset,examples:0,rejected,unsupported:[] as number[],hide};
}

type Survey = Awaited<ReturnType<typeof survey>> & {hide?: Map<number,T.Mesh[]>};

function visibleOrdinals(mesh: T.Mesh, wanted: Set<string>) {
  const g = mesh.geometry, count = g.index?.count ?? g.getAttribute('position').count;
  const keys = vertexKeys(g), result = new Map<string, number>();
  const materials = Array.isArray(mesh.material) ? mesh.material : null;
  // A duplicate is ambiguous even if only one occurrence is currently drawn.
  for (let f = 0; f < count / 3; f++) {
    const k = triangle(g, keys, f);
    if (!wanted.has(k)) continue;
    const visible = materials ? g.groups.some(group =>
      group.start <= f * 3 && f * 3 < group.start + group.count &&
      materials[group.materialIndex ?? 0]?.visible) : (mesh.material as T.Material).visible;
    result.set(k, result.has(k) || !visible ? -1 : f);
  }
  return result;
}

function cut(before: T.BufferGeometry, remove: Set<number>, own: Own) {
  const count = before.index?.count ?? before.getAttribute('position').count;
  const kept: number[] = [], prefix = new Uint32Array(count / 3 + 1);
  for (let f = 0; f < count / 3; f++) {
    if (!remove.has(f)) for (let j = 0; j < 3; j++)
      kept.push(before.index?.getX(f * 3 + j) ?? f * 3 + j);
    prefix[f + 1] = kept.length;
  }
  check(kept.length === count - 3 * remove.size, 'invalid native triangle mask');
  const next = own(before.clone());
  next.setIndex(kept);
  next.clearGroups();
  for (const group of before.groups) {
    const a = prefix[group.start / 3], b = prefix[(group.start + group.count) / 3];
    if (a < b) next.addGroup(a, b - a, group.materialIndex);
  }
  next.setDrawRange(0, kept.length);
  return next;
}

function bankProbe(world: T.Group, site: T.Object3D) {
  const banks: T.Mesh[] = [];
  const native = site.getObjectByName('Terrain');
  const wp04 = world.getObjectByName('WP04 | Shingle shelves, exposed risers and back benches');
  const bankName = /^(?:ford_to_cedar_graded_bank(?:_|$)|Valley_right_graded_banks_and_main_road_bed$)/i;
  const ford = world.getObjectByName('Wild Ridge ford');
  world.traverseVisible(o => {
    if (!(o instanceof T.Mesh) || o.type !== 'Mesh') return;
    let terrain = false, namedBank = false, inRegion = false;
    for (let n: T.Object3D | null = o; n && n !== world; n = n.parent) {
      terrain ||= n === native || n === wp04;
      namedBank ||= bankName.test(n.name);
      inRegion ||= n === site || n === ford;
    }
    if (terrain || (namedBank && inRegion)) banks.push(o);
  });
  check(banks.length, 'no visible Cedar bank surfaces');
  const ray = new T.Raycaster(), normal = new T.Vector3(), matrix = new T.Matrix3();
  ray.ray.direction.set(0, -1, 0);
  const cast = (x: number, base: number, z: number) => {
    ray.ray.origin.set(x, base + 12, z);
    ray.far = 21;
    for (const hit of ray.intersectObjects(banks, false)) {
      if (!hit.face || !(hit.object instanceof T.Mesh)) continue;
      const m = Array.isArray(hit.object.material)
        ? hit.object.material[hit.face.materialIndex] : hit.object.material;
      if (!m?.visible || m.transparent || /water|skirt|underside/i.test(m.name)) continue;
      normal.copy(hit.face.normal).applyNormalMatrix(matrix.getNormalMatrix(hit.object.matrixWorld));
      if (normal.y < .42 || Math.abs(hit.point.y - base) > 8) return;
      return hit.point.y;
    }
  };
  if(import.meta.env.VITE_WR_CEDAR_BANK_BAKE!=='1'&&import.meta.env.VITE_WR_CEDAR_BANK_CAPTURE!=='1')return cast;
  // Same post-art surfaces, transforms, triangle topology and material filters.
  // If anything has changed, keep using the original raycaster.
  const geometry=artGroundKey(banks,false);
  const materials=JSON.stringify(banks.map(({material})=>(Array.isArray(material)?material:[material]).map(m=>[m.name,m.visible,m.transparent])));
  const key=geometry===null?null:geometry+'|'+materials;
  type Bake={key:string|null;rows:[number,number,number,number|null][]};
  const saved:Bake=cedarBankBake as Bake;
  if(import.meta.env.VITE_WR_CEDAR_BANK_CAPTURE==='1'){
    const capture:Bake={key,rows:[]};Object.assign(window,{wrCedarBankBakeCapture:capture});
    return (x:number,base:number,z:number)=>{
      const y=cast(x,base,z);capture.rows.push([x,base,z,y??null]);return y;
    };
  }
  if(!key||saved.key!==key)return cast;
  let i=0;
  return (x:number,base:number,z:number)=>{
    const row=saved.rows[i++];
    if(!row||row[0]!==x||row[1]!==base||row[2]!==z){i=saved.rows.length;return cast(x,base,z);}
    if(import.meta.env.VITE_WR_MOBILE_VERIFY==='1'&&(cast(x,base,z)??null)!==row[3])throw Error('WR Cedar bank bake differs');
    if(import.meta.env.VITE_WR_MOBILE_TIMING==='1'&&i===saved.rows.length)performance.mark('wr-cedar-bake-all-'+i);
    return row[3]??undefined;
  };
}

async function asset(kind: Model, maps: Map<string, T.Texture>, signal: AbortSignal, own: Own) {
  const parts: { geometry: T.BufferGeometry; map: T.Texture; foliage: boolean }[] = [];
  let bottom = Infinity, top = -Infinity, radius = 0, triangles = 0;
  for (const [i, part] of assets[kind].parts.entries()) {
    signal.throwIfAborted();
    const p = part.position;
    check(p.length > 0 && p.length % 3 === 0 && part.uv.length === p.length / 3 * 2 &&
      part.index.length > 0 && part.index.length % 3 === 0 &&
      p.every(Number.isFinite) && part.uv.every(Number.isFinite) &&
      part.index.every(j => Number.isInteger(j) && j >= 0 && j < p.length / 3), `${kind} part ${i}`);
    for (let j = 0; j < p.length; j += 3) {
      radius = Math.max(radius, Math.hypot(p[j], p[j + 2]));
      bottom = Math.min(bottom, p[j + 1]);
      top = Math.max(top, p[j + 1]);
    }
    let map = maps.get(part.texture);
    if (!map) {
      map = own(await new T.TextureLoader().loadAsync(
        import.meta.env.BASE_URL + 'assets/coast-nature/' + part.texture));
      signal.throwIfAborted();
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      maps.set(part.texture, map);
    }
    const geometry = own(new T.BufferGeometry());
    geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(part.uv, 2));
    geometry.setIndex(part.index);
    triangles += part.index.length / 3;
    parts.push({ geometry, map, foliage: i > 0 });
  }
  check(radius > 0 && top > bottom, `${kind} bounds`);
  for (const { geometry } of parts) {
    geometry.translate(0, -bottom, 0);
    geometry.scale(.5 / radius, 1 / (top - bottom), .5 / radius);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  const detail = parts.map(p => ({
    geometry: p.geometry,
    material: own(new T.MeshLambertMaterial({
      map: p.map, color: p.foliage ? (kind === 'RoadOak' ? 0xc0c6a9 : 0xb1bda9) : 0xb1a18f,
      alphaTest: p.foliage ? .47 : 0, side: p.foliage ? T.DoubleSide : T.FrontSide,
    })),
  }));
  const geometry = own(new T.PlaneGeometry(1, 1));
  geometry.translate(0, .5, 0);
  const card = { geometry, material: own(lodMaterial(own(bakeCard(parts)), true, true, { value: 0 })) };
  return { detail, card, triangles };
}

type Asset = Awaited<ReturnType<typeof asset>>;
type Placed = { t: Tree; y: number };

function layer(
  rows: Placed[], center: T.Vector3, part: Asset['card'] | Asset['detail'][number],
  card: boolean, own: Own,
) {
  const mesh = own(new T.InstancedMesh(part.geometry, part.material, rows.length));
  const pose = new T.Object3D(), color = new T.Color();
  for (const [i, { t, y }] of rows.entries()) {
    pose.position.set(t.x - center.x, y - center.y, t.z - center.z);
    pose.rotation.y = card ? 0 : t.yaw;
    pose.scale.set(2 * t.radius, t.height, 2 * t.radius);
    pose.updateMatrix();
    check(pose.matrix.elements.every(Number.isFinite), 'invalid model pose');
    mesh.setMatrixAt(i, pose.matrix);
    mesh.setColorAt(i, color.setRGB(t.tone, t.tone, t.tone * .98));
  }
  mesh.computeBoundingSphere();
  mesh.raycast = () => {};
  return mesh;
}

// Inbound R5 switches from a card at 175 * (1 - .10) metres.
const entryBlendFar = 157.5;
const entryBlendNear = 129;

function blendRightEntry(lod:T.LOD, detail:ReturnType<typeof layer>[],
  card:ReturnType<typeof layer>, own:Own) {
  const weight={value:0};
  const passes=[...detail,card].map(mesh=>{
    const original=mesh.material;
    check(original.map, 'missing Cedar LOD texture');
    const tinted=own(lodMaterial(original.map!,original.alphaTest>0,mesh===card,weight,true));
    tinted.copy(original);
    return {mesh,original,tinted};
  });
  const eye=new T.Vector3(),center=new T.Vector3(),select=lod.update;
  let blending=false;
  lod.update=function(camera){
    select.call(this,camera);
    const zoom=camera instanceof T.PerspectiveCamera || camera instanceof T.OrthographicCamera
      ? camera.zoom : 1;
    const distance=eye.setFromMatrixPosition(camera.matrixWorld)
      .distanceTo(center.setFromMatrixPosition(this.matrixWorld))/zoom;
    const inside=distance>entryBlendNear && distance<entryBlendFar;
    if(inside!==blending){
      for(const p of passes)p.mesh.material=inside?p.tinted:p.original;
      blending=inside;
    }
    if(inside){
      weight.value=1-T.MathUtils.smoothstep(distance,entryBlendNear,entryBlendFar);
      card.visible=true;
    }
  };
}

async function mount(world: T.Group, site: T.Object3D, plan: Survey, signal: AbortSignal) {
  signal.throwIfAborted();
  check(!active.has(site), 'duplicate mount');
  active.add(site);
  const owned = new Set<Disposable>();
  const own: Own = d => { owned.add(d); return d; };
  const root = new T.Group();
  root.name = 'WR | CP3 cedar entry canopy 6200–6920';
  const edits: { mesh: T.Mesh; before: T.BufferGeometry; next: T.BufferGeometry }[] = [];
  const hidden: T.Mesh[]=[];
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal.removeEventListener('abort', dispose);
    root.removeFromParent();
    for(const mesh of hidden) mesh.visible=true;
    for (const e of edits) if (e.mesh.geometry === e.next) e.mesh.geometry = e.before;
    for (const d of owned) d.dispose();
    owned.clear();
    edits.length = 0;
    active.delete(site);
  }

  try {
    // Finish all asynchronous work first. Visibility checks, bank hits,
    // geometry cuts and attachment then form one synchronous transaction.
    const models = new Map<Model, Asset>(), maps = new Map<string, T.Texture>();
    for (const kind of new Set(plan.trees.map(t => t.model))) {
      models.set(kind, await asset(kind, maps, signal, own));
    }
    signal.throwIfAborted();
    world.updateWorldMatrix(true, true);
    const offset = translationOnly(site);
    check(offset.distanceTo(plan.offset) < .00001, 'Cedar moved after survey');
    const visible = new Set<T.Object3D>();
    world.traverseVisible(o => visible.add(o));
    const ground = bankProbe(world, site);
    const wanted = new Map<Source, Set<string>>();
    for (const t of plan.trees) for (const mask of t.masks) {
      const set = wanted.get(mask.src) ?? new Set<string>();
      for (const k of mask.keys) {
        check(!set.has(k), `ambiguous surveyed face in ${mask.src.mesh.name}`);
        set.add(k);
      }
      wanted.set(mask.src, set);
    }
    const live = new Map<Source, Map<string, number>>();
    for (const [src, keys] of wanted) {
      if (visible.has(src.mesh) && supported(src.mesh) &&
          src.matrix.equals(relativeTo(src.mesh, site))) {
        live.set(src, visibleOrdinals(src.mesh, keys));
      }
    }

    const rejected = { ...plan.rejected };
    const reject = (reason: string) => { rejected[reason] = (rejected[reason] ?? 0) + 1; };
    const cuts = new Map<Source, Set<number>>();
    const placed: Placed[] = [];
    for (const t of plan.trees) {
      const faces: [Source, number][] = [];
      let complete = true;
      for (const mask of t.masks) {
        const lookup = live.get(mask.src);
        for (const k of mask.keys) {
          const f = lookup?.get(k);
          if (f === undefined || f < 0) { complete = false; break; }
          faces.push([mask.src, f]);
        }
        if (!complete) break;
      }
      if (!complete) { reject('already cleared, hidden or changed'); continue; }
      const y = ground(t.x + offset.x, t.y + offset.y, t.z + offset.z);
      if (y === undefined) { reject('bank unverified'); continue; }
      placed.push({ t, y: y - offset.y - .16 });
      for (const [src, f] of faces) {
        const set = cuts.get(src) ?? new Set<number>();
        check(!set.has(f), `duplicate live face in ${src.mesh.name}`);
        set.add(f);
        cuts.set(src, set);
      }
    }

    if(plan.hide) {
      for (const [band, meshes] of plan.hide) {
        const picked=placed.filter(p=>p.t.band===band);
        const requested=plan.trees.filter(t=>t.band===band);
        check(picked.length>=16 && picked.length>=requested.length*.46 &&
          meshes.every(m=>m.visible===visible.has(m)), 'insufficient ground or visibility for band '+band+': '+picked.length+'/'+requested.length);
      }
      for(const meshes of plan.hide.values()) for(const mesh of meshes)
        if(mesh.visible){hidden.push(mesh);mesh.visible=false;}
    }
    const bins = new Map<string, Placed[]>();
    let young=0;
    for (const p of placed) {
      const k = `${Math.floor((p.t.s - FROM) / CHUNK)}/${p.t.side < 0 ? 'L' : 'R'}/${p.t.model}`;
      const bin = bins.get(k) ?? [];
      bin.push(p);
      if(r8Art&&young<35){
        const seat=cedarCompanion({...p.t,y:p.y},offset,ground);
        if(seat&&!placed.some(q=>Math.hypot(q.t.x-seat.x,q.t.z-seat.z)<2.6)){
          bin.push({y:seat.y,t:{...p.t,...seat,height:p.t.height*.66,radius:p.t.radius*.72,yaw:p.t.yaw+1.4}});
          young++;
        }
      }
      bins.set(k, bin);
    }
    const soften=!!plan.hide && wildRidgeLocalQuery().get('wrCedarEntryBlend')==='1';
    const chunks = [];
    for (const [name, rows] of bins) {
      const model = models.get(rows[0].t.model)!;
      const center = new T.Vector3();
      for (const { t, y } of rows) {
        center.x += t.x; center.y += y + t.height * .45; center.z += t.z;
      }
      center.divideScalar(rows.length);
      // Three selects LOD from the actual rendering camera. Orbit, replay
      // and photo mode can approach from either direction without a HUD hook.
      const lod = new T.LOD(), near = new T.Group();
      lod.name = `Cedar entry | ${name}`;
      lod.position.copy(center);
      const detail=model.detail.map(part=>layer(rows,center,part,false,own));
      const card=layer(rows,center,model.card,true,own);
      near.add(...detail);
      lod.addLevel(near,0);
      if(soften && rows[0].t.side>0){
        lod.addLevel(card,entryBlendFar,0);
        blendRightEntry(lod,detail,card,own);
      }else{
        lod.addLevel(card,175,.10);
      }
      root.add(lod);
      chunks.push({ bin: name, trees: rows.length, nearTriangles: rows.length * model.triangles,
        farTriangles: 2 * rows.length });
    }

    const removed: Record<string, number> = {};
    for (const [src, faces] of cuts) {
      const before = src.mesh.geometry;
      edits.push({ mesh: src.mesh, before, next: cut(before, faces, own) });
      removed[src.mesh.name] = faces.size;
    }
    for (const e of edits) e.mesh.geometry = e.next;
    if (placed.length) site.add(root);
    signal.addEventListener('abort', dispose, { once: true });

    const stats = {
      r8Companions:young,scope: '[6200,6920)', downstream: '[6920,8109] existing WP05B',
      wholeBands: [...(plan.hide?.keys() ?? [])], hiddenNativeMeshes: hidden.length,
      templates: plan.examples, unsupportedFamilies: plan.unsupported, rejected,
      queriedOwnersWithWholeShapeAndClearance: plan.trees.length,
      committed: placed.length,
      RoadPine: placed.filter(p => p.t.model === 'RoadPine').length,
      RoadOak: placed.filter(p => p.t.model === 'RoadOak').length,
      removedFacesByNativeMesh: removed, chunks,
      poses: placed.map(({ t, y }) => ({
        station: Math.round(t.s), side: t.side < 0 ? 'left' : 'right', model: t.model,
        cedarLocal: [t.x, y, t.z], height: t.height, radius: t.radius,
        crownToRoad: t.clear - t.radius,
      })),
    };
    root.userData.stats = stats;
    return { dispose, stats };
  } catch (error) {
    dispose();
    throw error;
  }
}

export async function prepareWrCedarEntryCanopy(site: T.Object3D, signal: AbortSignal) {
  const mode=wildRidgeLocalQuery().get('wrCedarEntryCanopy');
  check((import.meta.env.DEV||import.meta.env.PROD) && integration && (mode==='1'||mode==='2'),
    'entry preview is disabled');
  signal.throwIfAborted();
  const plan = mode==='2' ? await surveyWholeBands(site,signal) : await survey(site, signal);
  return (world: T.Group) => mount(world, site, plan, signal);
}
