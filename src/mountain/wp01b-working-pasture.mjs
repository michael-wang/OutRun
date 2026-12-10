// src/mountain/wp01b-working-pasture.mjs
import * as T from 'three';
import { CP1, FIELD, PHOTO } from './wp01-ground.mjs';

export function mountWorkingPasture(ranch, survey, { signal } = {}) {
  signal?.throwIfAborted();
  ranch.updateWorldMatrix(true, true);

  // The verge survey deliberately stops at the first cut. A maintained
  // upper meadow can start again beyond that cut on a real, continuous bench.
  const rows = survey.rows;
  for (const r of rows) {
    const q=r.right;
    q.fieldStart=0;
    let best=0,start=0,last=null,stop=0,chosenStart=0,chosenStop=0;
    for(let d=Math.max(q.legal,q.edge)+3.4;d<=56;d+=0.8){
      const h=survey.ground(r.x+r.rx*d,r.z+r.rz*d);
      if(!h||h.ny<.88||h.y-r.y>18){start=0;last=null;continue;}
      if(!start||!last||Math.abs(h.y-last.y)>.52){start=d;}
      last=h;stop=d;
      const span=stop-start;
      if(span>best){best=span;chosenStart=start;chosenStop=stop;}
    }
    if(best>=5){q.fieldStart=chosenStart;q.fieldEnd=chosenStop;}
  }
  const limit = 39000;
  const eps = 1e-8;
  const stats = {
    level: 2,
    triangles: 0,
    batches: 0,
    gate: null,
    stands: [],
    parcels: {},
    attempts: {},
    rejects: {},
    rejectedSites: [],
    support: [],
  };

  // Input polygons are convex XZ footprints. Rendered coordinates are XYZ.
  const xz = (x, z) => ({ x, z });
  const cross = (a, b, p) =>
    (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);

  function twiceArea(poly) {
    let area = 0;
    for (let i = 1; i + 1 < poly.length; i++) {
      area += cross(poly[0], poly[i], poly[i + 1]);
    }
    return area;
  }

  function clean(poly) {
    if (poly.length < 3) return [];
    const area = twiceArea(poly);
    if (Math.abs(area) < eps) return [];
    return area > 0 ? poly : poly.slice().reverse();
  }

  function bounds(poly) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const p of poly) {
      x0 = Math.min(x0, p.x);
      z0 = Math.min(z0, p.z);
      x1 = Math.max(x1, p.x);
      z1 = Math.max(z1, p.z);
    }
    return { x0, z0, x1, z1 };
  }

  function overlaps(a, b) {
    return a.x0 <= b.x1 && a.x1 >= b.x0 &&
      a.z0 <= b.z1 && a.z1 >= b.z0;
  }

  function index() {
    const bins = new Map(), wide = [];
    const cell = v => Math.floor(v / 24);

    function visit(b, fn) {
      for (let x = cell(b.x0); x <= cell(b.x1); x++) {
        for (let z = cell(b.z0); z <= cell(b.z1); z++) fn(`${x},${z}`);
      }
    }

    return {
      add(poly, data = {}) {
        poly = clean(poly);
        if (!poly.length) return;
        const box = bounds(poly);
        const item = { ...data, poly, box };
        const cells = (cell(box.x1) - cell(box.x0) + 1) *
          (cell(box.z1) - cell(box.z0) + 1);
        if (cells > 100) {
          wide.push(item);
        } else {
          visit(box, key => {
            if (!bins.has(key)) bins.set(key, []);
            bins.get(key).push(item);
          });
        }
      },
      query(box) {
        const matches = new Set(wide.filter(it => overlaps(it.box, box)));
        visit(box, key => {
          for (const it of bins.get(key) ?? []) {
            if (overlaps(it.box, box)) matches.add(it);
          }
        });
        return matches;
      },
    };
  }

  // Split along a line whose positive half-plane is kept. Intersections are
  // shared by both halves so neighbouring native triangles meet exactly.
  function split(poly, distance) {
    const inside = [], outside = [];
    let a = poly.at(-1), da = distance(a);
    for (const b of poly) {
      const db = distance(b);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
        const t = da / (da - db);
        const p = xz(a.x + t * (b.x - a.x), a.z + t * (b.z - a.z));
        inside.push(p);
        outside.push(p);
      }
      if (db >= 0) inside.push(b);
      if (db <= 0) outside.push(b);
      a = b;
      da = db;
    }
    return [clean(inside), clean(outside)];
  }

  function cut(poly, clip) {
    let inside = poly;
    const outside = [];
    for (let i = 0; i < clip.length && inside.length; i++) {
      const a = clip[i], b = clip[(i + 1) % clip.length];
      const [keep, drop] = split(inside, p => cross(a, b, p));
      if (drop.length) outside.push(drop);
      inside = keep;
    }
    // A miss must not fragment the original polygon.
    return inside.length ? { inside, outside } : { inside: [], outside: [poly] };
  }

  function hull(points) {
    const sorted = points.slice().sort((a, b) => a.x - b.x || a.z - b.z);
    function chain(list) {
      const out = [];
      for (const p of list) {
        while (out.length > 1 && cross(out.at(-2), out.at(-1), p) <= 0) out.pop();
        out.push(p);
      }
      return out;
    }
    return clean([
      ...chain(sorted).slice(0, -1),
      ...chain(sorted.slice().reverse()).slice(0, -1),
    ]);
  }

  const at = (r, u) => xz(r.x + r.rx * u, r.z + r.rz * u);
  const roadExtent = q => Math.max(q.edge, q.legal);

  function nearest(s) {
    let lo = 0, hi = rows.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (rows[mid].s < s) lo = mid;
      else hi = mid;
    }
    return Math.abs(rows[lo].s - s) < Math.abs(rows[hi].s - s) ? rows[lo] : rows[hi];
  }

  const allowed = { right: index(), left: index() };
  const forbidden = index(), land = index();
  const pines = [];
  const gateViews = index();

  // Only form cells between two valid measurements. A missing right bench
  // breaks a parcel. The inner margin leaves the near cut and verge exposed.
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    for (const side of ['right', 'left']) {
      const q = a[side], t = b[side], sign = side === 'right' ? 1 : -1;
      if (!(q.edge > 0 && t.edge > 0)) continue;
      const inner = Math.max(roadExtent(q), roadExtent(t)) + (sign > 0 ? 4.2 : 3);
      const outer = sign > 0 ? Math.min(q.fieldEnd, t.fieldEnd) - 0.8 : FIELD - 2;
      if (!(outer > inner)) continue;
      const poly = [
        at(a, sign * inner), at(a, sign * outer),
        at(b, sign * outer), at(b, sign * inner),
      ];
      // A folded cross-section cannot certify a footprint.
      const turns = poly.map((p, k) => cross(p, poly[(k + 1) % 4], poly[(k + 2) % 4]));
      if (turns.every(v => v > eps) || turns.every(v => v < -eps)) {
        allowed[side].add(poly);
      }
    }
  }

  // Protect the approach to the flags and the road opening behind them in
  // plan, across both lane extremes. The extra 8 m covers flag furniture.
  // Use both ends of each eye interval, including bends between the photo
  // station and the final approach. This test also covers foliage overhang.
  const end = rows.at(-1);
  function sides(r, extra) {
    return [at(r, -roadExtent(r.left) - extra), at(r, roadExtent(r.right) + extra)];
  }
  const target = rows.filter(r => r.s >= CP1 - 45).flatMap(r => sides(r, 8));
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].s < PHOTO - 100) continue;
    gateViews.add(hull([...sides(rows[i - 1], 1), ...sides(rows[i], 1), ...target]));
  }

  // Index native triangles once. The pavement and shoulders exclude the
  // entire projected footprint, even where their meshes extend beyond a
  // sampled cross-section or an asphalt triangle is disconnected.
  function native(mesh, ground) {
    const g = mesh.geometry, pos = g.getAttribute('position');
    const pts = Array.from({ length: pos.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld));
    const n = g.index?.count ?? pts.length;
    const get = i => pts[g.index ? g.index.getX(i) : i];
    for (let i = 0; i + 2 < n; i += 3) {
      const a = get(i), b = get(i + 1), c = get(i + 2);
      const det = cross(a, b, c);
      if (Math.abs(det) < eps) continue;
      if (!ground) {
        forbidden.add([a, b, c], { reason: mesh.name });
        continue;
      }
      const dx = ((b.y - a.y) * (c.z - a.z) - (c.y - a.y) * (b.z - a.z)) / det;
      const dz = ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / det;
      land.add([a, b, c], {
        y: p => a.y + dx * (p.x - a.x) + dz * (p.z - a.z),
        ny: 1 / Math.hypot(dx, 1, dz),
        source: mesh.name,
      });
    }
  }
  native(survey.pavement, false);
  native(survey.shoulders, false);
  for (const m of survey.land) native(m, true);

  const obstacleNames = new Set(['Alpine rail', 'Alpine post', 'Alpine marker']);
  ranch.traverse(m => {
    if (!m.isInstancedMesh) return;
    const pine = m.name === 'Alpine pine';
    if (!pine && !obstacleNames.has(m.name)) return;
    const g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const mat = new T.Matrix4();
    // For underplanting, use the projected hull of the actual tree vertices.
    const pos = g.getAttribute('position');
    const local = pine ? Array.from({ length: pos.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(pos, i)) : [];
    for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, mat);
      mat.premultiply(m.matrixWorld);
      const box = g.boundingBox.clone().applyMatrix4(mat);
      if (!pine) {
        box.expandByScalar(0.22);
        const a = box.min, b = box.max;
        forbidden.add([xz(a.x, a.z), xz(b.x, a.z), xz(b.x, b.z), xz(a.x, b.z)],
          { reason: m.name });
        continue;
      }
      const centre = box.getCenter(new T.Vector3());
      const { row, u } = survey.project(centre.x, centre.z);
      if (!(u < -roadExtent(row.left) - 3 && u > -FIELD &&
            row.s > 8 && row.s < CP1 - 50)) continue;
      const skin = hull(local.map(v => v.clone().applyMatrix4(mat)));
      if (!skin.length) continue;
      const bb = bounds(skin);
      pines.push({
        p: xz(centre.x, centre.z), row, skin,
        radius: 0.5 * Math.min(bb.x1 - bb.x0, bb.z1 - bb.z0),
        height: box.max.y - box.min.y,
      });
    }
  });

  class Rejected extends Error {}
  function reject(reason) { throw new Rejected(reason); }

  // Determine the upper native land surface over a whole footprint. Split at
  // triangle edges AND at the crossing of two overlapping height planes.
  // This prevents a decal from bridging a hole or floating across a cut.
  function supports(poly, side, minNy, protectView = true) {
    poly = clean(poly);
    if (!poly.length) reject('degenerate footprint');
    const box = bounds(poly);
    for (const obj of forbidden.query(box)) {
      if (cut(poly, obj.poly).inside.length) reject(obj.reason);
    }
    if (protectView) {
      for (const view of gateViews.query(box)) {
        if (cut(poly, view.poly).inside.length) reject('flag / reveal view');
      }
    }
    let missing = [poly];
    for (const cell of allowed[side].query(box)) {
      missing = missing.flatMap(p => cut(p, cell.poly).outside);
      if (!missing.length) break;
    }
    if (missing.length) reject('outside measured art envelope');

    let parts = [{ poly, face: null }];
    for (const face of land.query(box)) {
      const next = [];
      for (const part of parts) {
        const clipped = cut(part.poly, face.poly);
        for (const p of clipped.outside) next.push({ poly: p, face: part.face });
        const p = clipped.inside;
        if (!p.length) continue;
        if (!part.face) {
          next.push({ poly: p, face });
          continue;
        }
        const difference = q => face.y(q) - part.face.y(q);
        if (p.every(q => difference(q) <= eps)) {
          next.push({ poly: p, face: part.face });
        } else if (p.every(q => difference(q) >= 0)) {
          next.push({ poly: p, face });
        } else {
          const [upper, lower] = split(p, difference);
          if (upper.length) next.push({ poly: upper, face });
          if (lower.length) next.push({ poly: lower, face: part.face });
        }
      }
      parts = next;
    }

    let low = Infinity, high = -Infinity, ny = 1;
    const sources = new Set();
    for (const part of parts) {
      const f = part.face;
      if (!f) reject('missing native land');
      if (f.ny < minNy) reject('steep native face');
      ny = Math.min(ny, f.ny);
      sources.add(f.source);
      for (const p of part.poly) {
        const y = f.y(p), top = survey.ground(p.x, p.z);
        if (!top || Math.abs(top.y - y) > 0.12) reject('native height seam');
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
    }
    return { parts, low, high, ny, sources: [...sources] };
  }

  const streams = () => ({
    field: { xyz: [], rgb: [] },
    track: { xyz: [], rgb: [] },
    solid: { xyz: [], rgb: [] },
  });
  const built = streams();
  const colors = new Map();
  const point = (p, y) => ({ x: p.x, y, z: p.z });

  function tri(buf, a, b, c, color) {
    if (!colors.has(color)) colors.set(color, new T.Color(color));
    const { r, g, b: blue } = colors.get(color);
    for (const v of [a, b, c]) {
      buf.xyz.push(v.x, v.y, v.z);
      buf.rgb.push(r, g, blue);
    }
  }

  function quad(buf, a, b, c, d, color) {
    tri(buf, a, b, c, color);
    tri(buf, a, c, d, color);
  }

  // Stage each gate, stand or field panel atomically. Failed searches do not
  // leave rails without posts, floating foliage or disconnected gate leaves.
  function attempt(kind, s, build) {
    stats.attempts[kind] = (stats.attempts[kind] ?? 0) + 1;
    const buffers = streams(), evidence = [];
    function check(poly, side, ny, name) {
      const h = supports(poly, side, ny);
      const box = bounds(poly);
      const { row, u } = survey.project((box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2);
      evidence.push({
        name, side, s: row.s, u, edge: row[side].edge, legal: row[side].legal,
        fieldEnd: row[side].fieldEnd, minY: h.low, maxY: h.high,
        minNormalY: h.ny, native: h.sources, footprint: poly.map(p => [p.x, p.z]),
      });
      return h;
    }
    try {
      const result = build(buffers, check);
      const count = Object.values(buffers).reduce((sum, buf) => sum + buf.xyz.length / 9, 0);
      if (stats.triangles + count > limit) reject('triangle budget');
      for (const [key, buf] of Object.entries(buffers)) {
        for (const v of buf.xyz) built[key].xyz.push(v);
        for (const v of buf.rgb) built[key].rgb.push(v);
      }
      stats.triangles += count;
      stats.support.push(...evidence);
      return result;
    } catch (err) {
      if (!(err instanceof Rejected)) throw err;
      const key = `${kind} | ${err.message}`;
      stats.rejects[key] = (stats.rejects[key] ?? 0) + 1;
      stats.rejectedSites.push({ kind, s, reason: err.message, passedSupports: evidence.length });
      return null;
    }
  }

  function drape(buf, h, color) {
    for (const { poly, face } of h.parts) {
      const p = poly.map(v => point(v, face.y(v)));
      for (let i = 1; i + 1 < p.length; i++) tri(buf, p[0], p[i + 1], p[i], color);
    }
  }

  function gradeAt(p) {
    const hit = survey.ground(p.x, p.z);
    if (!hit) reject('missing foot');
    return hit.y;
  }

  function beam(buf, check, a, b, ya, yb, width, height, color, name, grounded = false) {
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < 0.01) reject('short timber');
    const nx = -dz / length * width / 2, nz = dx / length * width / 2;
    const base = [
      xz(a.x + nx, a.z + nz), xz(b.x + nx, b.z + nz),
      xz(b.x - nx, b.z - nz), xz(a.x - nx, a.z - nz),
    ];
    const h = check(base, 'right', 0.875, name);
    if (grounded) {
      // A post goes down to the lowest point under its entire shoe.
      ya = yb = h.low - 0.08;
    } else {
      for (const part of h.parts) for (const p of part.poly) {
        const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / (length * length);
        if (T.MathUtils.lerp(ya, yb, t) < part.face.y(p) + 0.045) reject('buried rail');
      }
    }
    const bottom = base.map((p, i) => point(p, i === 0 || i === 3 ? ya : yb));
    const top = bottom.map(p => point(p, p.y + height));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(buf, bottom[i], bottom[j], top[j], top[i], color);
    }
    quad(buf, ...top, grounded ? '#a78b64' : color);
  }

  function canSee(eyeRow, p, y) {
    const next = nearest(eyeRow.s + 5);
    const vx = p.x - eyeRow.x, vz = p.z - eyeRow.z;
    const fx = next.x - eyeRow.x, fz = next.z - eyeRow.z;
    const forward = (vx * fx + vz * fz) / Math.max(0.01, Math.hypot(fx, fz));
    const lateral = Math.abs(vx * eyeRow.rx + vz * eyeRow.rz);
    if (forward < 9 || lateral > forward * 0.74) return false;
    const n = Math.ceil(Math.hypot(vx, vz) / 1.5);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = eyeRow.x + t * vx, z = eyeRow.z + t * vz;
      const hit = survey.ground(x, z);
      if (hit && hit.y + 0.04 > T.MathUtils.lerp(eyeRow.y + 2, y, t)) return false;
    }
    return true;
  }

  function gateAt(r, centreU, rake) {
    return attempt('stock gate', r.s, (buf, check) => {
      const next = nearest(r.s + 5);
      const dot = (next.x - r.x) * r.rz - (next.z - r.z) * r.rx;
      const sign = dot >= 0 ? 1 : -1;
      const fx = sign * r.rz, fz = -sign * r.rx;
      const loc = (along, across) => xz(
        r.x + r.rx * (centreU + across) + fx * along,
        r.z + r.rz * (centreU + across) + fz * along,
      );
      const fence = u => loc(rake * u, u);
      const hinge = fence(-2.25), latch = fence(2.25);
      const eye = nearest(PHOTO);
      if (!canSee(eye, hinge, gradeAt(hinge) + 1.35) ||
          !canSee(nearest(r.s - 48), latch, gradeAt(latch) + 1.32)) {
        reject('gate outside approach view');
      }
      if (gradeAt(fence(8)) + 0.20 < gradeAt(fence(-7))) reject('fence runs downhill');

      // One internal access track. It crosses the clear gate opening and
      // turns farther into the field. Neither end is a break in a road rail.
      const path = [[-12, -1.2], [-6, -0.65], [0, 0], [5, 0.45], [12, 2.8]];
      for (let i = 1; i < path.length; i++) {
        const [a, u] = path[i - 1], [b, v] = path[i];
        const poly = [loc(a, u - 1.55), loc(b, v - 1.55),
          loc(b, v + 1.55), loc(a, u + 1.55)];
        drape(buf.track, check(poly, 'right', 0.875, 'gravel access'), '#a49477');
      }

      const reaches = [[-7.6, -4.9, -2.25], [2.25, 5.1, 8.0]];
      for (const reach of reaches) {
        for (const u of reach) {
          const p = fence(u);
          const stout = Math.abs(u) === 2.25;
          const half = stout ? 0.14 : 0.105;
          beam(buf.solid, check, loc(rake * u - half, u), loc(rake * u + half, u),
            0, 0, half * 2, stout ? 1.75 : 1.49, '#5a4635', 'stock post', true);
          if (!Number.isFinite(gradeAt(p))) reject('invalid post height');
        }
        for (let i = 1; i < reach.length; i++) {
          const a = fence(reach[i - 1]), b = fence(reach[i]);
          for (const lift of [0.48, 1.06]) {
            beam(buf.solid, check, a, b, gradeAt(a) + lift, gradeAt(b) + lift,
              0.11, 0.15, '#795e43', 'stock rail');
          }
        }
      }

      // A braced oxide-red gate folded back beside the track, hinged on the
      // near post. A clear gap remains between that post and the latch post.
      const tip = loc(rake * -2.25 + 4.18, -2.88);
      const yh = gradeAt(hinge), yt = gradeAt(tip);
      for (const lift of [0.32, 1.28]) {
        beam(buf.solid, check, hinge, tip, yh + lift, yt + lift,
          0.12, 0.12, '#95563d', 'gate leaf');
      }
      beam(buf.solid, check, hinge, tip, yh + 0.42, yt + 1.19,
        0.095, 0.095, '#ac7653', 'gate brace');
      beam(buf.solid, check, loc(rake * -2.25 + 4.10, -2.88), tip,
        yt + 0.32, yt + 0.32, 0.14, 1.08, '#754b36', 'gate stile');
      return { s: r.s, u: centreU, hinge: [hinge.x, yh, hinge.z], rake };
    });
  }

  // Try the intended composition first. Search both directions and a second
  // contour on the same bench before giving up. Commit at most one activity.
  const gateRows = rows.filter(r => r.s >= PHOTO + 36 && r.s <= 2675)
    .filter((_, i) => i % 2 === 0)
    .sort((a, b) => Math.abs(a.s - 2608) - Math.abs(b.s - 2608));
  for (const r of gateRows) {
    const inner = Math.max(roadExtent(r.right) + 4.2, r.right.fieldStart + 1.4);
    const span = r.right.fieldEnd - 0.8 - inner;
    if (span < 16.5) {
      attempt('stock gate', r.s, () => reject('bench too narrow for whole gate'));
      continue;
    }
    for (const fraction of [0.48, 0.60]) {
      for (const rake of [0.65, -0.68]) {
        stats.gate = gateAt(r, inner + span * fraction, rake);
        if (stats.gate) break;
      }
      if (stats.gate) break;
    }
    if (stats.gate) break;
  }

  // The left groups occupy the plan silhouettes of actual trees. Using a
  // separate hull per tree keeps even a narrow slit between two crowns open.
  // The lower tier is intentionally broad enough to read at driving speed.
  function understory(buf, check, pine, lean) {
    const { p, row, radius, height } = pine;
    const size = Math.min(radius * 0.86, 4.2);
    if (size < 1.45 || height < 3.5) reject('small host pine');
    for (const [offset, reach, rise, foliage] of [
      [0.12, 0.88, 0.43, '#495c42'],
      [-0.32, 0.53, 0.29, '#6e7955'],
    ]) {
      const cx = p.x + row.rx * offset * size, cz = p.z + row.rz * offset * size;
      const ring = [];
      for (let i = 0; i < 8; i++) {
        const t = i * Math.PI / 4 + lean;
        const a = Math.cos(t) * size * reach * (i % 3 === 0 ? 0.82 : 1);
        const b = Math.sin(t) * size * reach * 0.79;
        ring.push(xz(cx + row.rx * a + row.rz * b, cz + row.rz * a - row.rx * b));
      }
      const footprint = hull(ring);
      if (cut(footprint, pine.skin).outside.length) reject('outside existing pine crown');
      const h = check(footprint, 'left', 0.83, 'rooted brush');
      const base = gradeAt(xz(cx, cz));
      const crownHeight = Math.min(3.35, height * rise);
      if (h.high - h.low > crownHeight * 0.77) reject('exposed uphill brush root');
      const skirt = ring.map(q => point(q, gradeAt(q) - 0.05));
      const middle = ring.map((q, i) => point(
        xz(cx + (q.x - cx) * 0.88, cz + (q.z - cz) * 0.88),
        Math.max(h.high + 0.08, base + crownHeight * (0.50 + 0.08 * (i % 3))),
      ));
      const summit = point(xz(cx + size * 0.12 * row.rz, cz - size * 0.12 * row.rx),
        Math.max(h.high + 0.25, base + crownHeight));
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        quad(buf.solid, skirt[i], skirt[j], middle[j], middle[i],
          i % 3 === 0 ? '#515c40' : foliage);
        tri(buf.solid, middle[i], middle[j], summit,
          i % 3 === 1 ? '#79815a' : foliage);
      }
    }

    // A root fan extends to one side under this pine, never across the gap.
    const root = pine.skin.map(q => xz(
      p.x + (q.x - p.x) * 0.85, p.z + (q.z - p.z) * 0.85,
    ));
    if (cut(clean(root), pine.skin).outside.length) reject('outside host root fan');
    drape(buf.field, check(root, 'left', 0.83, 'pine litter'), '#685e46');
  }

  const used = new Set();
  for (const [lo, hi, focus] of [
    [2460, 2675, 2560], [2250, 2510, 2425], [2580, 2760, 2695],
    [20, 640, 260], [850, 1910, 1480],
  ]) {
    const local = pines.filter(p => p.row.s >= lo && p.row.s <= hi && p.radius >= 1.7);
    local.sort((a, b) => Math.abs(a.row.s - focus) - Math.abs(b.row.s - focus));
    let placed = false;
    for (const a of local) {
      if (used.has(a) || stats.stands.some(g => Math.abs(g.s - a.row.s) < 58)) continue;
      const mates = local.filter(b => {
        const d = Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z);
        return !used.has(b) && d > 2.4 && d < Math.min(16, a.radius + b.radius + 6);
      }).sort((b, c) => b.row.s - c.row.s);
      for (const b of mates) {
        const group = attempt('pine stand', a.row.s, (buf, check) => {
          understory(buf, check, a, 0.19);
          understory(buf, check, b, 0.56);
          return { s: a.row.s, mate: b.row.s };
        });
        if (group) {
          stats.stands.push(group);
          used.add(a);
          used.add(b);
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
  }

  // Wide, tapering parcels. Each panel terminates at a real survey row.
  // The darker headland shares a boundary with the cut grass. Changes in
  // setback, depth and parcel ends are measured in metres, not weed spacing.
  function parcel(name, start, finish, phase, color) {
    const record = stats.parcels[name] = { panels: 0, gaps: 0, acceptedIntervals: [] };
    const section = s => {
      const r = nearest(s);
      const t = T.MathUtils.clamp((r.s - start) / (finish - start), 0, 1);
      const taper = Math.min(1, t * 7, (1 - t) * 6);
      const q = r.right;
      const inner = Math.max(q.fieldStart + .65,roadExtent(q) + 6.4) + 1.2 * Math.sin(phase + t * 5.4) +
        1.4 * Math.sin(0.8 + t * 8.2);
      const depth = Math.min(q.fieldEnd - 1.8 - inner,
        (9 + 14 * Math.sin(Math.PI * t) + 3 * Math.sin(phase + t * 7)) *
        (0.18 + 0.82 * taper));
      return { r, inner, depth };
    };
    let a = section(start);
    for (let s = start; s < finish; s += 7) {
      const b = section(Math.min(finish, s + 7));
      const accepted = attempt(name, a.r.s, (buf, check) => {
        if (a.depth < 2.8 || b.depth < 2.8) reject('parcel pinches out');
        const levels = k => [k.inner, k.inner + Math.min(2.8, k.depth * 0.24),
          k.inner + k.depth];
        const la = levels(a), lb = levels(b);
        for (let k = 0; k < 2; k++) {
          const poly = [at(a.r, la[k]), at(a.r, la[k + 1]),
            at(b.r, lb[k + 1]), at(b.r, lb[k])];
          const convex = hull(poly);
          if (convex.length !== 4 ||
              Math.abs(twiceArea(convex) - Math.abs(twiceArea(poly))) > 0.001) {
            reject('folded field panel');
          }
          drape(buf.field, check(convex, 'right', 0.875, k ? 'cut grass' : 'field headland'),
            k ? color : '#778052');
        }
        return true;
      });
      if (accepted) {
        record.panels++;
        const tail = record.acceptedIntervals.at(-1);
        if (tail && tail[1] === a.r.s) tail[1] = b.r.s;
        else record.acceptedIntervals.push([a.r.s, b.r.s]);
      } else {
        record.gaps++;
      }
      a = b;
    }
  }
  parcel('photo approach', 2350, 2735, 0.32, '#90945e');
  parcel('launch paddock', 18, 403, 1.85, '#989262');
  parcel('middle hayfield', 1108, 1640, 3.04, '#899064');
  // A finite land-use cue above the actual cut: one retaining paddock
  // boundary, not roadside rails. Each short span passes the same native
  // envelope, view and support checks as the gate; gaps remain openings.
  stats.paddockFence = 0;
  function paddockFence(from,to,phase){
    let previous;
    for(let s=from;s<=to;s+=3.7){
      const row=nearest(s), side=row.right;
      if(!side.fieldStart||side.fieldEnd-side.fieldStart<8){previous=undefined;continue;}
      const u=side.fieldStart+4.7+1.3*Math.sin(phase+(s-from)*.071);
      const f=xz(row.x+row.rx*u,row.z+row.rz*u);
      if(previous&&previous.s===row.s)continue;
      const post=xz(f.x+.107*row.rz,f.z-.107*row.rx);
      const aft=xz(f.x-.107*row.rz,f.z+.107*row.rx);
      if(previous){
       const placed=attempt('broken pasture fence',row.s,(buf,check)=>{
        if(Math.hypot(f.x-previous.f.x,f.z-previous.f.z)>8.1)reject('terrain break');
        const y=gradeAt(f), backY=gradeAt(previous.f);
        if(Math.abs(y-backY)>1.9)reject('terrain break');
        beam(buf.solid,check,aft,post,0,0,.21,1.55,'#6b5542','paddock terminal',true);
        for(const lift of [.64,1.21])
         beam(buf.solid,check,previous.f,f,backY+lift,y+lift,.12,.16,'#92755a','field line');
        return true;
       });
       if(placed)stats.paddockFence++;
      }else{
       attempt('pasture headpost',row.s,(buf,check)=>{
        beam(buf.solid,check,aft,post,0,0,.22,1.65,'#6b5542','paddock headpost',true);return true;
       });
      }
      previous={s:row.s,f};
    }
  }
  paddockFence(2480,2520,.7);
  paddockFence(2540,2576,1.9);
  paddockFence(2680,2705,2.4);

  const group = new T.Group();
  group.name = 'WP01B | Working pasture';
  // Source triangles and instance transforms above are in world space.
  // Apply this inverse only to the new group; Ranch retains its transform.
  group.matrixAutoUpdate = false;
  group.matrix.copy(ranch.matrixWorld).invert();
  const owned = [];
  let disposed = false;

  function dispose() {
    if (disposed) return;
    disposed = true;
    signal?.removeEventListener('abort', dispose);
    ranch.removeEventListener('removed', dispose);
    group.removeEventListener('removed', dispose);
    group.removeFromParent();
    for (const resource of owned) resource.dispose();
    group.clear();
  }

  try {
    for (const [key, buf] of Object.entries(built)) {
      if (!buf.xyz.length) continue;
      const g = new T.BufferGeometry();
      owned.push(g);
      g.setAttribute('position', new T.Float32BufferAttribute(buf.xyz, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(buf.rgb, 3));
      g.computeBoundingSphere();
      // Baked dawn colours keep the proxy readable with the Ranch's custom
      // lighting. Opaque meshes, no shadow pass, no external textures.
      const material = new T.MeshBasicMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        fog: true,
        polygonOffset: key !== 'solid',
        polygonOffsetFactor: key === 'track' ? -3 : -1,
        polygonOffsetUnits: key === 'track' ? -3 : -1,
      });
      owned.push(material);
      const mesh = new T.Mesh(g, material);
      mesh.name = `WP01B | ${key}`;
      mesh.renderOrder = key === 'field' ? 1 : key === 'track' ? 2 : 3;
      group.add(mesh);
      stats.batches++;
    }
    signal?.throwIfAborted();
    ranch.add(group);
    group.addEventListener('removed', dispose);
    ranch.addEventListener('removed', dispose);
    signal?.addEventListener('abort', dispose, { once: true });
  } catch (err) {
    dispose();
    throw err;
  }

  // The returned handle can live with the stage owner. Keep userData plain
  // so ordinary Three scene serialization does not acquire resource cycles.
  group.userData.wp01b = stats;
  return { group, stats, dump: () => JSON.stringify(stats, null, 2), dispose };
}

/*
Minimal integration in the existing files

1. At the existing wrPastureProduction dispatch, read the existing query
   value once. Admit the exact strings '1' and '2'. In its existing async
   mount path, pass Number(value) as the fifth mountPasture argument.
   Keep all current course, cancellation and fixture conditions in place.

2. In wp01-pasture.mjs add the module import

   import { mountWorkingPasture } from './wp01b-working-pasture.mjs';

   Extend the existing function signature

   export async function mountPasture(ranch, road, root, signal, level = 1)

   Immediately before its existing `return ranch.userData.wp01;` insert

   if (level === 2) {
     const pasture = mountWorkingPasture(ranch, survey, { signal });
     ranch.userData.wp01.workingPasture = pasture.stats;
   }

   For an offline fixture holding the Ranch, the full JSON dump is

   JSON.stringify(ranch.userData.wp01.workingPasture, null, 2)

   A stage owner calling the new module directly can use handle.dispose().
   Through the existing hook, aborting the stage signal, removing Ranch from
   its parent, or removing the WP01B group releases the new GPU resources.
*/
