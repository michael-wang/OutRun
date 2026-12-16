import {gameDigest} from '../asset-digest.mjs';
import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import tree from '../generated/roadside-trees.json';
import closeouts from '../../content/stages/mountain/wr-ap08-conifer-swap-closeouts.json';
import audited from '../../content/stages/mountain/wr-production-canopy-audited.json';
import { END, FINISH, halfForSide, integration, sample, stationAtZ } from './canyon-road';

type Region = 'cedar' | 'crest';
type Outline = Record<Region, T.Object3D>;
type Plant = (typeof closeouts.crest.planting)[number];
type Edit = { vertices: number; count: number; remove: number[] };
type Plan = { edits: Record<string, Edit>; planting: Plant[] };
type Disposable = { dispose(): void };

const FIRST = 6500;
const CHUNK = 200;
const NEAR_EDGE = 65; // Distance beyond the legal shoulder, in metres.
const FULL_DETAIL = 70; // Distance to the nearest end of a station chunk.
const END_DETAIL = 165;
const DETAIL_TRIS_PER_CHUNK = 90000;
const MM = 1000;
const forestName = /^(Forest_mass_\d+)(?:_(\d+))?$/;

type Source = {
  mesh: T.Mesh;
  before: T.BufferGeometry;
  family: string;
  label: string;
  seeds: Set<number>;
  cuts: Set<number>;
};

type Face = { source: Source; face: number };
type Island = {
  faces: Face[];
  box: T.Box3;
  center: T.Vector2;
  width: number;
  rings: Ring[];
  radial: boolean;
  seeded: number;
};

type Ring = { y: number; x: number; z: number; r: number; n: number };
type Column = {
  parts: Island[];
  box: T.Box3;
  x: number;
  z: number;
  height: number;
  width: number;
  regular: boolean;
  profile: number[];
  topology: string;
};

type Planting = {
  column: Column;
  x: number;
  y: number;
  z: number;
  height: number;
  span: number;
  yaw: number;
  tint: number;
  s: number;
  clear: number;
  evidence: 'planting' | 'repeat';
};

type Miss = {
  sources: string;
  reason: string;
  station: number;
  x: number;
  z: number;
  faces: number;
};

function report(region: Region) {
  return {
    region,
    sources: [] as {
      name: string;
      vertices: number;
      faces: number;
      status: string;
      from: number;
      to: number;
    }[],
    missed: [] as Miss[],
    replaced: [] as {
      station: number;
      x: number;
      y: number;
      z: number;
      evidence: string;
      facesByMesh: Record<string, number>;
    }[],
    chunks: [] as {
      start: number;
      trees: number;
      detailed: number;
      detailTriangles: number;
      cardTriangles: number;
    }[],
    error: '',
  };
}
type Report = ReturnType<typeof report>;

function yieldToBrowser(signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, 0);
    function abort() {
      clearTimeout(timer);
      reject(new DOMException('Canopy mount aborted', 'AbortError'));
    }
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
  });
}

function sourceMatrix(mesh: T.Object3D, site: T.Object3D) {
  return new T.Matrix4().copy(site.matrixWorld).invert().multiply(mesh.matrixWorld);
}

function collect(site: T.Object3D, plan: Plan, log: Report) {
  const expected = new Map<string, string[]>();
  for (const name of Object.keys(plan.edits)) {
    const match = forestName.exec(name);
    if (!match) continue;
    const names = expected.get(match[1]) ?? [];
    names.push(name);
    expected.set(match[1], names);
  }

  const found = new Map<string, { mesh: T.Mesh; stream: string }[]>();
  site.updateWorldMatrix(true, true);
  site.traverse(object => {
    if (!(object instanceof T.Mesh)) return;
    // GLTFLoader may give a multi-primitive node a named Group.
    let owner: T.Object3D | null = object;
    while (owner && owner !== site && !forestName.test(owner.name)) owner = owner.parent;
    if (!owner || owner === site) return;
    const family = forestName.exec(owner.name)![1];
    const list = found.get(family) ?? [];
    list.push({ mesh: object, stream: owner.name });
    found.set(family, list);
  });

  const sources: Source[] = [];
  // An unverified forest batch can contain another tier of a nearby tree.
  // Keep its bounds as an exclusion, including when a known sibling is missing.
  const exclusions: T.Box3[] = [];
  for (const [family, entries] of found) {
    const names = expected.get(family);
    let exact = !!names;
    let compatible = !!names;
    let actualV = 0, actualI = 0;
    for (const { mesh } of entries) {
      const g = mesh.geometry;
      const p = g.getAttribute('position');
      const count = g.index?.count ?? p?.count ?? 0;
      actualV += p?.count ?? 0;
      actualI += count;
      if (!p || count % 3 || mesh instanceof T.SkinnedMesh ||
          mesh instanceof T.InstancedMesh || Object.keys(g.morphAttributes).length ||
          g.drawRange.start !== 0 || g.drawRange.count < count) compatible = false;
    }

    if (names) {
      exact = names.length === entries.length && names.every(name => {
        const hits = entries.filter(e => e.stream === name);
        if (hits.length !== 1) return false;
        const g = hits[0].mesh.geometry, spec = plan.edits[name];
        return g.getAttribute('position')?.count === spec.vertices &&
          (g.index?.count ?? g.getAttribute('position').count) === spec.count &&
          spec.remove.every(f => Number.isInteger(f) && f >= 0 && f < spec.count / 3);
      });
      // A material repack can preserve the family's complete vertex/index
      // inventory but invalidate every face ordinal. Use spatial evidence only.
      compatible &&= actualV === names.reduce((n, k) => n + plan.edits[k].vertices, 0) &&
        actualI === names.reduce((n, k) => n + plan.edits[k].count, 0);
    }

    for (const { mesh, stream } of entries) {
      const g = mesh.geometry, pos = g.getAttribute('position');
      const box = new T.Box3();
      if (pos) {
        const m = sourceMatrix(mesh, site), p = new T.Vector3();
        for (let i = 0; i < pos.count; i++) {
          box.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(m));
        }
      }
      const label = `${stream}/${mesh.name || 'primitive'}#${mesh.id}`;
      const status = !names ? 'outside plan' : !compatible ? 'inventory mismatch' :
        exact ? 'named stream' : 'repacked; spatial verification only';
      log.sources.push({
        name: label, vertices: pos?.count ?? 0,
        faces: (g.index?.count ?? pos?.count ?? 0) / 3, status,
        from: box.isEmpty() ? -1 : Math.round(stationAtZ(box.min.z + site.position.z)),
        to: box.isEmpty() ? -1 : Math.round(stationAtZ(box.max.z + site.position.z)),
      });
      if (!compatible) {
        if (!box.isEmpty()) exclusions.push(box);
        continue;
      }
      sources.push({
        mesh, before: g, family, label,
        seeds: new Set(exact ? plan.edits[stream].remove : []), cuts: new Set(),
      });
    }
  }
  for (const [family, names] of expected) {
    if (!found.has(family)) {
      for (const name of names) log.sources.push({
        name, vertices: 0, faces: 0, status: 'missing', from: -1, to: -1,
      });
    }
  }
  return { sources, exclusions };
}

class Sets {
  parent: number[] = [];
  add() {
    const id = this.parent.length;
    this.parent.push(id);
    return id;
  }
  root(i: number) {
    while (i !== this.parent[i]) {
      this.parent[i] = this.parent[this.parent[i]];
      i = this.parent[i];
    }
    return i;
  }
  join(a: number, b: number) {
    a = this.root(a);
    b = this.root(b);
    if (a !== b) this.parent[Math.max(a, b)] = Math.min(a, b);
  }
}

function describe(faces: Face[], points: T.Vector3[]): Island {
  const box = new T.Box3().setFromPoints(points);
  const levels = new Map<number, T.Vector3[]>();
  for (const p of points) {
    const k = Math.round(p.y * MM);
    const row = levels.get(k) ?? [];
    row.push(p);
    levels.set(k, row);
  }
  let regular = true;
  const rings: Ring[] = [];
  for (const [key, row] of levels) {
    const x = row.reduce((v, p) => v + p.x, 0) / row.length;
    const z = row.reduce((v, p) => v + p.z, 0) / row.length;
    const distances = row.map(p => Math.hypot(p.x - x, p.z - z));
    const r = Math.max(...distances);
    // A triangulated cap may also have a center vertex.
    const rim = row.filter((_, i) => distances[i] > Math.max(.015, r * .08));
    if (r > .05) {
      if (rim.length < 3 || distances.some(d => d > .08 * r && d < .73 * r)) regular = false;
      const angles = rim.map(p => Math.atan2(p.z - z, p.x - x)).sort((a, b) => a - b);
      for (let i = 0; i < angles.length; i++) {
        const next = i + 1 < angles.length ? angles[i + 1] : angles[0] + 2 * Math.PI;
        if (next - angles[i] > 2 * Math.PI / angles.length * 1.45) regular = false;
      }
    }
    rings.push({ y: key / MM, x, z, r, n: rim.length });
  }
  rings.sort((a, b) => a.y - b.y);
  const widest = rings.reduce((a, b) => a.r > b.r ? a : b);
  const center = new T.Vector2(widest.x, widest.z);
  const width = Math.max(box.max.x - box.min.x, box.max.z - box.min.z);
  const radial = regular && widest.r > .07 && rings.length >= 2 &&
    rings.every(r => Math.hypot(r.x - center.x, r.z - center.y) <= .13 * width + .05);
  return { faces, box, center, width, rings, radial,
    seeded: faces.reduce((n, f) => n + Number(f.source.seeds.has(f.face)), 0) };
}

async function islands(sources: Source[], site: T.Object3D, signal: AbortSignal) {
  const sets = new Sets(), ids = new Map<string, number>();
  const positions: T.Vector3[] = [], refs: Face[] = [], first: number[] = [];
  for (const source of sources) {
    signal.throwIfAborted();
    const g = source.before, a = g.getAttribute('position');
    const transform = sourceMatrix(source.mesh, site), p = new T.Vector3();
    const welded = new Uint32Array(a.count);
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i).applyMatrix4(transform);
      if (![p.x, p.y, p.z].every(Number.isFinite)) throw Error(`Invalid vertex in ${source.label}`);
      const key = `${Math.round(p.x * MM)},${Math.round(p.y * MM)},${Math.round(p.z * MM)}`;
      let id = ids.get(key);
      if (id === undefined) {
        id = sets.add();
        ids.set(key, id);
        positions.push(p.clone());
      }
      welded[i] = id;
    }
    const ix = g.index, length = ix?.count ?? a.count;
    for (let i = 0; i < length; i += 3) {
      const a0 = welded[ix ? ix.getX(i) : i];
      const b = welded[ix ? ix.getX(i + 1) : i + 1];
      const c = welded[ix ? ix.getX(i + 2) : i + 2];
      if (a0 === undefined || b === undefined || c === undefined) throw Error(`Invalid index in ${source.label}`);
      sets.join(a0, b);
      sets.join(a0, c);
      refs.push({ source, face: i / 3 });
      first.push(a0);
    }
    await yieldToBrowser(signal);
  }

  const buckets = new Map<number, { faces: Face[]; points: T.Vector3[] }>();
  for (let i = 0; i < refs.length; i++) {
    const root = sets.root(first[i]);
    const bucket = buckets.get(root) ?? { faces: [], points: [] };
    bucket.faces.push(refs[i]);
    buckets.set(root, bucket);
  }
  positions.forEach((p, i) => buckets.get(sets.root(i))?.points.push(p));
  return Array.from(buckets.values(), b => describe(b.faces, b.points));
}

function columns(parts: Island[]): Column[] {
  const sets = new Sets();
  parts.forEach(() => sets.add());
  const sorted = parts.map((p, i) => ({ p, i })).sort((a, b) => a.p.center.x - b.p.center.x);
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i];
    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j];
      if (b.p.center.x - a.p.center.x > 1.3) break;
      const tolerance = Math.min(1.3, .14 + .11 * Math.max(a.p.width, b.p.width));
      if (a.p.center.distanceTo(b.p.center) <= tolerance &&
          a.p.box.min.y <= b.p.box.max.y + 2 && b.p.box.min.y <= a.p.box.max.y + 2) {
        sets.join(a.i, b.i);
      }
    }
  }
  const groups = new Map<number, Island[]>();
  parts.forEach((part, i) => {
    const id = sets.root(i), group = groups.get(id) ?? [];
    group.push(part);
    groups.set(id, group);
  });

  return Array.from(groups.values(), group => {
    const box = new T.Box3();
    group.forEach(p => box.union(p.box));
    const height = box.max.y - box.min.y;
    const rings = group.flatMap(p => p.rings).sort((a, b) => a.y - b.y);
    const widest = rings.reduce((a, b) => a.r > b.r ? a : b);
    const width = Math.max(.001, widest.r * 2);
    const base = rings[0];
    const profile = rings.flatMap(r => [
      (r.y - box.min.y) / Math.max(.001, height), r.r / width,
    ]);
    const topology = group.map(p =>
      `${p.faces.length}/${p.rings.map(r => r.n).join('.')}`
    ).sort().join('|');
    // Require a supported crown, a reduced tip and a single vertical axis.
    // Two stacked crowns with independent stems fail the later overlap check
    // unless their complete profile also agrees with a trusted exemplar.
    const top = rings.filter(r => r.y >= box.max.y - .02);
    const regular = height >= 4 && height <= 36 && width >= 1 && width <= 25 &&
      width < height * 1.6 && group.every(p => p.radial) &&
      rings.every(r => Math.hypot(r.x - base.x, r.z - base.z) <= .12 * width + .08) &&
      top.every(r => r.r < widest.r * .48);
    return { parts: group, box, x: base.x, z: base.z, width, height, regular, profile, topology };
  });
}

function sameShape(a: Column, b: Column) {
  return a.topology === b.topology && a.profile.length === b.profile.length &&
    a.profile.every((v, i) => Math.abs(v - b.profile[i]) <= .055);
}

function roadStrip() {
  const rows: ReturnType<typeof sample>[] = [];
  const start = Math.max(0, FIRST - 250), end = Math.min(END, FINISH + 250);
  for (let s = start; s < end; s += 2) rows.push(sample(s));
  rows.push(sample(end));
  return { start, rows };
}
type Strip = ReturnType<typeof roadStrip>;

function roadDistance(x: number, z: number, strip: Strip) {
  let s = 0, clear = Infinity, nearest = Infinity;
  for (let i = 1; i < strip.rows.length; i++) {
    const a = strip.rows[i - 1], b = strip.rows[i];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = T.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) /
      Math.max(1e-9, dx * dx + dz * dz), 0, 1);
    const rx = x - a.x - t * dx, rz = z - a.z - t * dz;
    const d = Math.hypot(rx, rz);
    const lateral = -rx * Math.cos(a.heading) - rz * Math.sin(a.heading);
    const edge = Math.max(halfForSide(a, lateral) + a.shoulder,
      halfForSide(b, lateral) + b.shoulder);
    const station = stationAtZ(a.z + t * dz);
    // The finish turnout extends beyond the standard left shoulder.
    const turnout = lateral < 0 && station >= FINISH - 78 && station <= FINISH + 88;
    clear = Math.min(clear, d - Math.max(edge, turnout ? 17 : 0));
    if (d < nearest) {
      nearest = d;
      s = station;
    }
  }
  return { s, clear };
}

function selectTrees(
  all: Column[], site: T.Object3D, plan: Plan, excluded: T.Box3[], strip: Strip, log: Report,
) {
  const anchors = new Map<Column, Plant>();
  const miss = (c: Column, reason: string) => {
    log.missed.push({
      sources: [...new Set(c.parts.flatMap(p => p.faces.map(f => f.source.label)))].join(', '),
      reason, station: Math.round(stationAtZ(c.z + site.position.z)), x: c.x, z: c.z,
      faces: c.parts.reduce((n, p) => n + p.faces.length, 0),
    });
  };

  // Bind an audited root only if both directions of the match are unique.
  const matches = new Map<Column, Plant[]>();
  for (const a of plan.planting) {
    const hits = all.filter(c =>
      c.height >= 3 && Math.hypot(c.x - a.x, c.z - a.z) <= Math.min(1.8, .18 * a.span + .15) &&
      Math.abs(c.box.min.y - a.y) <= Math.min(2.2, .16 * a.height + .15) &&
      c.height >= a.height * .55 && c.height <= a.height * 2.1);
    if (hits.length === 1) {
      const list = matches.get(hits[0]) ?? [];
      list.push(a);
      matches.set(hits[0], list);
    } else {
      log.missed.push({ sources: 'AP06 planting', reason: `root matches ${hits.length} columns`,
        station: Math.round(a.s), x: a.x, z: a.z, faces: 0 });
    }
  }
  for (const [c, list] of matches) if (list.length === 1) anchors.set(c, list[0]);

  function isolated(c: Column) {
    if (excluded.some(b => b.intersectsBox(c.box))) return false;
    // An unassigned island inside this crown may be a loose tier or stem.
    // Ordinary overlapping boughs on independently rooted trees are allowed.
    const margin = Math.max(.55, .24 * c.width);
    return !all.some(other => other !== c &&
      other.box.min.y <= c.box.max.y + 1 && other.box.max.y >= c.box.min.y - 1 &&
      ((Math.hypot(c.x - other.x, c.z - other.z) < margin) ||
       (!other.regular && other.box.intersectsBox(c.box))));
  }

  const trusted = new Set<Column>();
  for (const [c] of anchors) {
    const allSeeded = c.parts.every(p => p.seeded === p.faces.length);
    const everyPartSeeded = c.parts.every(p => p.seeded > 0);
    const repacked = c.parts.every(p => p.faces.every(f => f.source.seeds.size === 0));
    const base = c.parts.flatMap(p => p.rings).filter(r => r.y <= c.box.min.y + .02);
    const stem = base.every(r => r.r <= c.width * .19);
    // A repack lacks safe ordinals. Require independent stem/crown evidence
    // and a multi-level silhouette before accepting its audited root.
    const verified = allSeeded || (c.regular && everyPartSeeded) ||
      (c.regular && repacked && stem && c.profile.length >= 8);
    if (verified && isolated(c)) trusted.add(c);
  }

  const templates = [...trusted].filter(c => c.regular);
  const result: Planting[] = [];
  for (const c of all) {
    const approximate = stationAtZ(c.z + site.position.z);
    if (approximate < FIRST - 150 || approximate > FINISH + 150) continue;
    const a = anchors.get(c);
    const exemplar = trusted.has(c) ? c : templates.find(t => sameShape(c, t));
    if (!exemplar || (!trusted.has(c) && (!c.regular || !isolated(c)))) {
      miss(c, exemplar ? 'overlap or ambiguous axis' : 'no verified whole-tree match');
      continue;
    }
    const ref = anchors.get(exemplar)!;
    const atRoot = trusted.has(c);
    // Inferred repeats use the measured base. Only learn a base if the
    // original audited plant actually sits at that base.
    if (!atRoot && Math.abs(ref.y - exemplar.box.min.y) > .45) {
      miss(c, 'repeat has no reliable ground datum');
      continue;
    }
    const x = atRoot ? ref.x : c.x, z = atRoot ? ref.z : c.z;
    const y = atRoot ? ref.y : c.box.min.y;
    const span = atRoot ? ref.span : Math.min(c.width, ref.span * c.width / exemplar.width);
    const height = atRoot ? ref.height : c.height;
    const { s, clear } = roadDistance(x + site.position.x, z + site.position.z, strip);
    if (s < FIRST || s > FINISH || clear > NEAR_EDGE) {
      miss(c, 'outside station or lateral window');
      continue;
    }
    if (![x, y, z, span, height, clear].every(Number.isFinite) ||
        span <= 0 || height <= 0 || clear <= span * .5 + .55) {
      miss(c, 'insufficient shoulder clearance or invalid scale');
      continue;
    }
    result.push({ column: c, x, y, z, s, clear, span, height,
      yaw: atRoot ? ref.yaw : (s * .61803398875) % (2 * Math.PI),
      tint: a?.tint ?? .5, evidence: atRoot ? 'planting' : 'repeat' });
  }
  return result;
}

async function loadMap(name: string, signal: AbortSignal) {
  signal.throwIfAborted();
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    const finish = (err?: Error) => {
      signal.removeEventListener('abort', abort);
      img.onload = null;
      img.onerror = null;
      if (err) reject(err);
      else resolve();
    };
    const abort = () => {
      finish(new DOMException('Canopy texture aborted', 'AbortError'));
      img.removeAttribute('src');
    };
    signal.addEventListener('abort', abort, { once: true });
    img.onload = () => finish();
    img.onerror = () => finish(Error(`Cannot load RoadPine texture ${name}`));
    img.src = import.meta.env.BASE_URL + 'assets/coast-nature/' + name;
  });
  signal.throwIfAborted();
  const map = new T.Texture(img);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

type AssetPart = { geometry: T.BufferGeometry; map: T.Texture; foliage: boolean };

function pine(region: Region, maps: Map<string, T.Texture>, own: <D extends Disposable>(d: D) => D) {
  const parts: AssetPart[] = [];
  const bounds = new T.Box3();
  for (const [i, part] of tree.RoadPine.parts.entries()) {
    const foliage = i > 0, data = part.position.slice();
    if (!data.length || data.length % 3 || part.uv.length !== data.length / 3 * 2 ||
        !part.index.length || part.index.length % 3 ||
        part.index.some(n => !Number.isInteger(n) || n < 0 || n >= data.length / 3)) {
      throw Error(`Invalid RoadPine part ${i}`);
    }
    for (let j = 0; j < data.length; j += 3) {
      const x = data[j], y = data[j + 1], z = data[j + 2];
      if (region === 'cedar') {
        const taper = foliage ? .74 + .26 * T.MathUtils.smoothstep(y, .24, .82) : .9;
        data[j] = x * taper + .035 * y * y;
        data[j + 1] = foliage ? .17 + .83 * y : y;
        data[j + 2] = z * taper;
      } else {
        data[j] = x * (x < 0 ? .70 : 1) + .12 * y * y;
        data[j + 1] = foliage ? .08 + .85 * y + .05 * x : .94 * y;
        data[j + 2] = z * .86;
      }
    }
    const g = own(new T.BufferGeometry());
    g.setAttribute('position', new T.Float32BufferAttribute(data, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(part.uv, 2));
    g.setIndex(part.index);
    g.computeBoundingBox();
    bounds.union(g.boundingBox!);
    parts.push({ geometry: g, map: maps.get(part.texture)!, foliage });
  }
  const h = bounds.max.y - bounds.min.y;
  let radius = 0;
  for (const { geometry } of parts) {
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)));
  }
  if (!(h > 0 && radius > 0 && Number.isFinite(h + radius))) throw Error('Invalid RoadPine bounds');
  for (const { geometry } of parts) {
    geometry.translate(0, -bounds.min.y, 0);
    geometry.scale(.5 / radius, 1 / h, .5 / radius);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  return parts;
}

// Bake one cutout from the actual textured triangles for each regional variant.
// The Z buffer keeps nearer branches, and leaf alpha preserves canopy gaps.
function bakeCard(parts: AssetPart[]) {
  const w = 96, h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw Error('Canopy card canvas unavailable');
  const pixels = ctx.createImageData(w, h);
  const depth = new Float32Array(w * h).fill(-Infinity);
  let covered = 0;
  for (const { geometry: g, map, foliage } of parts) {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(map.image as HTMLImageElement, 0, 0, w, h);
    const src = ctx.getImageData(0, 0, w, h).data;
    const p = g.getAttribute('position'), uv = g.getAttribute('uv'), ix = g.index!;
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2);
      const ax = (p.getX(a) + .5) * w, ay = (1 - p.getY(a)) * h;
      const bx = (p.getX(b) + .5) * w, by = (1 - p.getY(b)) * h;
      const cx = (p.getX(c) + .5) * w, cy = (1 - p.getY(c)) * h;
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(det) < 1e-7) continue;
      const loX = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
      const hiX = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx)));
      const loY = Math.max(0, Math.floor(Math.min(ay, by, cy)));
      const hiY = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
      for (let y = loY; y <= hiY; y++) for (let x = loX; x <= hiX; x++) {
        const l = ((by - cy) * (x + .5 - cx) + (cx - bx) * (y + .5 - cy)) / det;
        const m = ((cy - ay) * (x + .5 - cx) + (ax - cx) * (y + .5 - cy)) / det;
        const n = 1 - l - m;
        if (Math.min(l, m, n) < 0) continue;
        const z = l * p.getZ(a) + m * p.getZ(b) + n * p.getZ(c), k = y * w + x;
        if (z <= depth[k]) continue;
        const u = l * uv.getX(a) + m * uv.getX(b) + n * uv.getX(c);
        const v = l * uv.getY(a) + m * uv.getY(b) + n * uv.getY(c);
        const tx = T.MathUtils.clamp(Math.floor(u * w), 0, w - 1);
        const ty = T.MathUtils.clamp(Math.floor((1 - v) * h), 0, h - 1);
        const q = (ty * w + tx) * 4;
        if (foliage && src[q + 3] < 122) continue;
        if (depth[k] === -Infinity) covered++;
        depth[k] = z;
        pixels.data[k * 4] = src[q] * (foliage ? .77 : .71);
        pixels.data[k * 4 + 1] = src[q + 1] * (foliage ? .83 : .66);
        pixels.data[k * 4 + 2] = src[q + 2] * (foliage ? .71 : .59);
        pixels.data[k * 4 + 3] = 255;
      }
    }
  }
  if (covered < w * h * .025) throw Error('RoadPine card has insufficient visible coverage');
  ctx.putImageData(pixels, 0, 0);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

function lodMaterial(map: T.Texture, foliage: boolean, card: boolean, fade: { value: number }, anchored = false) {
  const m = new T.MeshLambertMaterial({
    map, color: card ? 0xffffff : foliage ? 0xb0baa5 : 0xa49c8f,
    alphaTest: card ? .30 : foliage ? .48 : 0,
    side: card || foliage ? T.DoubleSide : T.FrontSide,
  });
  m.customProgramCacheKey = () => (card ? 'wr-pine-card-v1' : 'wr-pine-detail-v1')+(anchored?'|anchored':'');
  m.onBeforeCompile = shader => {
    shader.uniforms.wrDetail = fade;
    shader.fragmentShader = (anchored?'varying vec3 wrPlantCell;\n':'')+'uniform float wrDetail;\n' + shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `#include <alphatest_fragment>
       vec2 cell = mod(floor(${anchored?'wrPlantCell.xy+vec2(1.7,.37)*wrPlantCell.z':'gl_FragCoord.xy'}), 4.0);
       vec2 low = mod(cell, 2.0);
       vec2 high = floor(cell * 0.5);
       float d = (4.0 * (2.0 * mod(low.x + low.y, 2.0) + low.y)
                    + 2.0 * mod(high.x + high.y, 2.0) + high.y + 0.5) / 16.0;
       if (${card ? 'd < wrDetail' : 'd >= wrDetail'}) discard;`
    );
    if (card) {
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        mat4 wrWorld = modelMatrix * instanceMatrix;
        vec3 wrEye = cameraPosition - wrWorld[3].xyz;
        vec2 dir = vec2(dot(wrEye, normalize(wrWorld[0].xyz)),
                        dot(wrEye, normalize(wrWorld[2].xyz)));
        dir = length(dir) > 0.001 ? normalize(dir) : vec2(0.0, 1.0);
        transformed.xz = vec2(dir.y, -dir.x) * position.x;
      `);
    }
    if(anchored){
      shader.vertexShader='varying vec3 wrPlantCell;\n'+shader.vertexShader.replace(
        '#include <project_vertex>',
        'wrPlantCell=vec3(position.x*34.,position.y*72.,position.z*19.);\n#include <project_vertex>');
    }
  };
  return m;
}

function cutGeometry(source: Source) {
  const g = source.before, ix = g.index;
  const total = ix?.count ?? g.getAttribute('position').count;
  const kept: number[] = [], prefix = new Uint32Array(total / 3 + 1);
  for (let i = 0; i < total; i += 3) {
    if (!source.cuts.has(i / 3)) {
      for (let j = 0; j < 3; j++) kept.push(ix ? ix.getX(i + j) : i + j);
    }
    prefix[i / 3 + 1] = kept.length;
  }
  if (kept.length !== total - 3 * source.cuts.size) throw Error(`Invalid cut in ${source.label}`);
  for (const group of g.groups) {
    if (group.start % 3 || group.count % 3 || group.start < 0 ||
        group.start + group.count > total) throw Error(`Invalid material group in ${source.label}`);
  }
  const next = g.clone();
  next.setIndex(kept);
  next.clearGroups();
  for (const group of g.groups) {
    const start = prefix[group.start / 3], end = prefix[(group.start + group.count) / 3];
    if (end > start) next.addGroup(start, end - start, group.materialIndex);
  }
  next.setDrawRange(0, kept.length);
  return next;
}

async function crestCacheSources(sources:Source[],site:T.Object3D) {
  return Promise.all(sources.map(async source=>{
    const geometry=source.before;
    const p=geometry.getAttribute('position'),i=geometry.index;
    if(p instanceof T.InterleavedBufferAttribute||!i)throw Error('Crest cache expects contiguous indexed geometry');
    const pose=sourceMatrix(source.mesh,site).toArray();
    const metadata=new TextEncoder().encode(JSON.stringify([pose,p.count,p.itemSize,p.normalized,p.array.constructor.name,i.count,i.array.constructor.name]));
    const bytes=new Uint8Array(metadata.length+p.array.byteLength+i.array.byteLength);
    bytes.set(metadata);bytes.set(new Uint8Array(p.array.buffer,p.array.byteOffset,p.array.byteLength),metadata.length);
    bytes.set(new Uint8Array(i.array.buffer,i.array.byteOffset,i.array.byteLength),metadata.length+p.array.byteLength);
    const h=await gameDigest('SHA-256',bytes);
    return {label:source.label,count:i.count,sha256:Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join(''),cuts:[...source.cuts].sort((a,b)=>a-b)};
  }));
}


type CrestBake = {
  version: 1;
  route: number[];
  placements: Omit<Planting,'column'>[];
  sources: Awaited<ReturnType<typeof crestCacheSources>>;
  replaced: ReturnType<typeof report>['replaced'];
};
async function loadCrestBake(sources:Source[],site:T.Object3D,signal:AbortSignal):Promise<CrestBake|null> {
  try{
    const response=await fetch(import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/crest-canopy-plan-v1.json',{signal});
    if(!response.ok)return null;
    const v=await response.json() as CrestBake;
    if(v.version!==1||v.placements.length!==270||v.replaced.length!==v.placements.length||v.route.join(',')!==site.position.toArray().join(','))return null;
    const current=await crestCacheSources(sources,site);
    if(new Set(current.map(s=>s.label.replace(/#\d+$/,''))).size!==current.length||current.length!==v.sources.length||current.some((a,i)=>{
      const b=v.sources[i];return a.label.replace(/#\d+$/,'')!==b.label.replace(/#\d+$/,'')||a.count!==b.count||a.sha256!==b.sha256||
        b.cuts.some((n,j)=>!Number.isInteger(n)||n<0||n>=a.count/3||(j>0&&b.cuts[j-1]>=n));
    }))return null;
    if(v.placements.some(t=>![t.x,t.y,t.z,t.s,t.height,t.span,t.yaw,t.clear,t.tint].every(Number.isFinite)||t.height<=0||t.span<=0))return null;
    signal.throwIfAborted();
    return v;
  }catch(error){signal.throwIfAborted();return null;}
}

const mounted = new WeakSet<T.Object3D>();

export async function mountWrProductionCanopy(outline: Outline, signal: AbortSignal, only?:Region) {
  signal.throwIfAborted();
  if (!integration) throw Error('Canopy requires the Wild Ridge integrated route');
  if (outline.cedar === outline.crest || mounted.has(outline.cedar) || mounted.has(outline.crest)) {
    throw Error('Wild Ridge canopy already mounted or region roots overlap');
  }

  const stats = { cedar: report('cedar'), crest: report('crest') };
  const resources = new Set<Disposable>();
  const roots: T.Group[] = [];
  const edits: { source: Source; next: T.BufferGeometry }[] = [];
  const ticks: ((s: number) => void)[] = [];
  let disposed = false;
  function own<D extends Disposable>(resource: D): D {
    resources.add(resource);
    return resource;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    signal.removeEventListener('abort', dispose);
    for (const root of roots) root.removeFromParent();
    for (const { source, next } of edits) {
      if (source.mesh.geometry === next) source.mesh.geometry = source.before;
    }
    for (const resource of resources) resource.dispose();
    resources.clear();
    roots.length = edits.length = ticks.length = 0;
    mounted.delete(outline.cedar);
    mounted.delete(outline.crest);
  }
  mounted.add(outline.cedar);
  mounted.add(outline.crest);
  signal.addEventListener('abort', dispose, { once: true });

  const trace=(name:string)=>{if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-prodcanopy-'+name);};
  try {
    trace('maps-start');
    const maps = new Map<string, T.Texture>();
    for (const name of new Set(tree.RoadPine.parts.map(p => p.texture))) {
      const texture = await loadMap(name, signal);
      if (signal.aborted) {
        texture.dispose();
        signal.throwIfAborted();
      }
      maps.set(name, own(texture));
    }
    trace('maps-done');
    const strip = roadStrip();
    for (const region of ['cedar', 'crest'] as const) {
      if(only&&only!==region)continue;
      const site = outline[region], log = stats[region];
      const regionOwned: Disposable[] = [];
      const keep = <D extends Disposable>(d: D) => {
        regionOwned.push(d);
        return d;
      };
      const pending: typeof edits = [];
      const updates: typeof ticks = [];
      const root = new T.Group();
      root.name = `WR production canopy | ${region}`;
      try {
        // The supplied loader integrates native region roots by translation.
        // Child-node transforms are included in every positional weld.
        site.updateMatrix();
        const translation = new T.Matrix4().makeTranslation(site.position.x, site.position.y, site.position.z);
        if (!site.matrix.equals(translation)) throw Error('Unsupported region transform');
        const plan: Plan = wildRidgeLocalQuery().get('wrProductionCanopy')==='2' ? audited[region] : closeouts[region];
        trace(region+'-collect-start');
        const { sources, exclusions } = collect(site, plan, log);
        trace(region+'-collect-done');
        const bake = region==='crest'&&only==='crest'&&wildRidgeLocalQuery().get('wrProductionCanopy')==='3'&&
          import.meta.env.VITE_WR_CREST_CANOPY_BAKED==='1'?await loadCrestBake(sources,site,signal):null;
        if(region==='crest'&&!bake)throw Error('Prepared 270-tree Crest plan unavailable or changed');
        const live = bake?null:selectTrees(columns(await islands(sources,site,signal)),site,plan,exclusions,strip,log);
        const trees = bake?.placements??live!;
        trace(region+(bake?'-baked-':'-native-')+trees.length);
        if (!trees.length) continue;
        signal.throwIfAborted();

        const parts = pine(region, maps, keep);
        const cardMap = keep(bakeCard(parts));
        const plane = keep(new T.PlaneGeometry(1, 1));
        plane.translate(0, .5, 0);
        const cost = parts.reduce((v, p) => v + p.geometry.index!.count / 3, 0);
        const bins = new Map<number, Omit<Planting,'column'>[]>();
        for (const t of trees) {
          const start = Math.floor(t.s / CHUNK) * CHUNK, batch = bins.get(start) ?? [];
          batch.push(t);
          bins.set(start, batch);
        }

        for (const [start, batch] of bins) {
          signal.throwIfAborted();
          batch.sort((a, b) => a.clear - b.clear || a.s - b.s);
          const n = Math.min(batch.length, Math.floor(DETAIL_TRIS_PER_CHUNK / cost));
          const detail = batch.slice(0, n), coarse = batch.slice(n);
          const fade = { value: 0 }, fixed = { value: 0 };
          const hi: T.InstancedMesh[] = [], lo: T.InstancedMesh[] = [];
          function layer(
            rows: Omit<Planting,'column'>[], geometry: T.BufferGeometry, material: T.Material, label: string,
            card: boolean,
          ) {
            const mesh = keep(new T.InstancedMesh(geometry, material, rows.length));
            mesh.name = `WR ${region} ${start}m | ${label}`;
            const pose = new T.Object3D(), color = new T.Color();
            for (const [i, t] of rows.entries()) {
              pose.position.set(t.x, t.y, t.z);
              pose.rotation.y = card ? 0 : t.yaw;
              pose.scale.set(t.span, t.height, t.span);
              pose.updateMatrix();
              if (!pose.matrix.elements.every(Number.isFinite)) throw Error('Invalid planting matrix');
              mesh.setMatrixAt(i, pose.matrix);
              const v = .82 + .18 * T.MathUtils.clamp(t.tint, 0, 1);
              mesh.setColorAt(i, color.setRGB(v, v, v * (region === 'crest' ? .94 : .98)));
            }
            mesh.computeBoundingSphere();
            if (!mesh.boundingSphere || !Number.isFinite(mesh.boundingSphere.radius)) {
              throw Error(`Invalid bounds on ${mesh.name}`);
            }
            root.add(mesh);
            return mesh;
          }
          if (detail.length) {
            for (const [i, p] of parts.entries()) {
              const mat = keep(lodMaterial(p.map, p.foliage, false, fade));
              hi.push(layer(detail, p.geometry, mat, `RoadPine ${i}`, false));
            }
            lo.push(layer(detail, plane, keep(lodMaterial(cardMap, true, true, fade)), 'far crowns', true));
          }
          if (coarse.length) {
            layer(coarse, plane, keep(lodMaterial(cardMap, true, true, fixed)), 'budget crowns', true);
          }
          const tick = (s: number) => {
            const distance = Math.max(start - s, s - start - CHUNK, 0);
            fade.value = 1 - T.MathUtils.smoothstep(distance, FULL_DETAIL, END_DETAIL);
            for (const m of hi) m.visible = fade.value > 0;
            for (const m of lo) m.visible = fade.value < 1;
          };
          tick(0);
          updates.push(tick);
          log.chunks.push({ start, trees: batch.length, detailed: n,
            detailTriangles: n * cost, cardTriangles: 2 * batch.length });
        }

        // Every tree now has a validated replacement matrix and a far card.
        // Cuts are private staging data until the complete region can commit.
        if(bake){
          for(const [i,s] of sources.entries())for(const face of bake.sources[i].cuts)s.cuts.add(face);
          for(const row of bake.replaced)log.replaced.push(row);
        }
        for (const t of live??[]) {
          const facesByMesh: Record<string, number> = {};
          for (const part of t.column.parts) for (const { source, face } of part.faces) {
            if (source.cuts.has(face)) throw Error(`Face paired twice in ${source.label}`);
            source.cuts.add(face);
            facesByMesh[source.label] = (facesByMesh[source.label] ?? 0) + 1;
          }
          log.replaced.push({ station: Math.round(t.s), x: t.x, y: t.y, z: t.z,
            evidence: t.evidence, facesByMesh });
        }
        if(import.meta.env.VITE_WR_CREST_CANOPY_CAPTURE==='1'&&region==='crest'){
          const placement=({column:_,...row}:Planting)=>row;
          if(!live)throw Error('Capture requires native placements');
          Object.assign(window,{wrCrestCanopyCapture:{version:1,route:site.position.toArray(),placements:live.map(placement),sources:await crestCacheSources(sources,site),replaced:log.replaced}});
        }

        for (const source of sources) {
          if (!source.cuts.size) continue;
          if (source.mesh.geometry !== source.before) throw Error(`Source changed during mount: ${source.label}`);
          pending.push({ source, next: keep(cutGeometry(source)) });
        }
        signal.throwIfAborted();
        trace(region+'-prepare-done');
        for (const e of pending) e.source.mesh.geometry = e.next;
        site.add(root);
        trace(region+'-attached');
        roots.push(root);
        edits.push(...pending);
        ticks.push(...updates);
        for (const d of regionOwned) own(d);
      } catch (error) {
        root.removeFromParent();
        for (const e of pending) if (e.source.mesh.geometry === e.next) e.source.mesh.geometry = e.source.before;
        for (const d of regionOwned) d.dispose();
        log.replaced.length = log.chunks.length = 0;
        signal.throwIfAborted();
        log.error = error instanceof Error ? error.message : String(error);
      }
      await yieldToBrowser(signal);
    }
    signal.throwIfAborted();
    return {
      stats, dispose,
      update(z: number) {
        if (disposed || !Number.isFinite(z)) return;
        const s = stationAtZ(z);
        for (const tick of ticks) tick(s);
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

export { bakeCard, lodMaterial };
