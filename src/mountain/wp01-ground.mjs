import * as T from 'three';
import { samplePastureVerge } from './pastureVerge.mjs';

export const CP1 = 2848;
export const PHOTO = 2524;
export const BINS = 64;
export const FIELD = 100;

const cell = 16;
const clamp = T.MathUtils.clamp;
const key = (x, z) => `${x},${z}`;

function insert(grid, xmin, xmax, zmin, zmax, item) {
  for (let iz = Math.floor(zmin / cell); iz <= Math.floor(zmax / cell); iz++) {
    for (let ix = Math.floor(xmin / cell); ix <= Math.floor(xmax / cell); ix++) {
      const k = key(ix, iz);
      const list = grid.get(k);
      if (list) list.push(item);
      else grid.set(k, [item]);
    }
  }
}

function nearby(grid, x, z) {
  return grid.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? [];
}

// Return the top actual triangle at x,z, including its geometric slope.
// Sampling uses final mesh positions, indices and world transforms.
function surface(meshes, focus) {
  const grid = new Map();
  let kept=0, skipped=0;
  for (const mesh of meshes) {
    const g = mesh.geometry;
    const pos = g.getAttribute('position');
    const verts = Array.from({ length: pos.count }, (_, i) =>
      new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld));
    const count = g.index?.count ?? pos.count;
    const at = i => verts[g.index ? g.index.getX(i) : i];

    for (let i = 0; i < count; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2);
      const minX=Math.min(a.x,b.x,c.x), maxX=Math.max(a.x,b.x,c.x);
      const minZ=Math.min(a.z,b.z,c.z), maxZ=Math.max(a.z,b.z,c.z);
      if (focus && !focus.intersects(minX,maxX,minZ,maxZ)) {skipped++;continue;}
      if (focus) kept++;
      const bx = b.x - a.x, bz = b.z - a.z;
      const cx = c.x - a.x, cz = c.z - a.z;
      const det = bx * cz - bz * cx;
      if (Math.abs(det) < 1e-8) continue;
      const by = b.y - a.y, cy = c.y - a.y;
      const dx = (by * cz - bz * cy) / det;
      const dz = (bx * cy - by * cx) / det;
      insert(grid, minX, maxX, minZ, maxZ,
        { a, bx, bz, cx, cz, by, cy, det, ny: 1 / Math.hypot(dx, 1, dz) });
    }
  }

  if(focus) performance.mark('wr-pasture-terrain-triangles-'+kept+'-'+skipped);
  return (x, z) => {
    let top = null;
    for (const t of nearby(grid, x, z)) {
      const dx = x - t.a.x, dz = z - t.a.z;
      const u = (dx * t.cz - dz * t.cx) / t.det;
      const v = (t.bx * dz - t.bz * dx) / t.det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
      const y = t.a.y + u * t.by + v * t.cy;
      if (!top || y > top.y) top = { y, ny: t.ny };
    }
    return top;
  };
}

// Conservative art query envelope, indexed by world Z cell. Each cell
// covers the full inclusive X band scanned by the original spatial grid.
// Requests outside the envelope lazily use the original full grid.
function roadFocus(road) {
  const rows=new Map();
  const radius=FIELD+22;
  for(let s=0;s<=CP1;s+=4){
    const [x,,z]=road.point(s,0,0),[nx,,nz]=road.point(s,1,0);
    const d=Math.hypot(nx-x,nz-z);
    const rx=d>0?Math.abs(nx-x)/d:1, rz=d>0?Math.abs(nz-z)/d:1;
    const xl=Math.floor((x-radius*rx-20)/cell),xh=Math.floor((x+radius*rx+20)/cell);
    const zl=Math.floor((z-radius*rz-20)/cell),zh=Math.floor((z+radius*rz+20)/cell);
    for(let iz=zl;iz<=zh;iz++){
      const band=rows.get(iz);
      if(band){band[0]=Math.min(band[0],xl);band[1]=Math.max(band[1],xh);}
      else rows.set(iz,[xl,xh]);
    }
  }
  return {
    contains(x,z){
      const band=rows.get(Math.floor(z/cell)), k=Math.floor(x/cell);
      return !!band&&k>=band[0]&&k<=band[1];
    },
    intersects(xmin,xmax,zmin,zmax){
      const xl=Math.floor(xmin/cell),xh=Math.floor(xmax/cell);
      const hi=Math.floor(zmax/cell);
      for(let k=Math.floor(zmin/cell);k<=hi;k++){
        const band=rows.get(k);
        if(band&&xl<=band[1]&&xh>=band[0])return true;
      }
      return false;
    }
  };
}

function obstacleIndex(ranch) {
  const grid = new Map();
  const matrix = new T.Matrix4();
  ranch.traverse(mesh => {
    if (!mesh.isInstancedMesh ||
        !['Alpine rail', 'Alpine post', 'Alpine marker'].includes(mesh.name)) return;
    mesh.geometry.computeBoundingBox();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix);
      matrix.premultiply(mesh.matrixWorld);
      const box = mesh.geometry.boundingBox.clone().applyMatrix4(matrix);
      box.expandByScalar(0.22);
      insert(grid, box.min.x, box.max.x, box.min.z, box.max.z, box);
    }
  });
  return (x, z) => nearby(grid, x, z).some(b =>
    x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z);
}

export function makeSurvey(ranch, road) {
  const trace=part=>{if(import.meta.env.VITE_WR_PASTURE_INDEX_TIMING==='1')performance.mark('wr-pasture-survey-detail-'+part);};
  trace('start');
  ranch.updateWorldMatrix(true, true);
  const named = name => {
    const mesh = ranch.getObjectByName(name);
    if (!mesh?.isMesh) throw Error(`WP01 missing Ranch mesh: ${name}`);
    return mesh;
  };
  const pavement = named('Pavement'), shoulders = named('Shoulders');
  const land = [named('Terrain')];
  ranch.traverse(m => {
    if (m.isMesh && m.name === 'Graded shoulder and embankment') land.push(m);
  });
  trace('pavement-index');
  const asphalt = surface([pavement]);
  trace('terrain-index');
  const meshes=[...land, shoulders];
  const limited=import.meta.env.VITE_WR_PASTURE_LOCAL_GRID==='1';
  const verify=import.meta.env.VITE_WR_PASTURE_LOCAL_GRID_VERIFY==='1';
  const focus=limited?roadFocus(road):undefined;
  const sample=surface(meshes,focus);
  let full, queries=0, outside=0;
  const exact=(x,z)=>(full??=surface(meshes))(x,z);
  const ground=limited ? (x,z)=>{
    if(!focus.contains(x,z)){
      if(outside++===0) performance.mark('wr-pasture-terrain-full-fallback');
      return exact(x,z);
    }
    const actual=sample(x,z);
    if(verify){
      const expected=exact(x,z);
      if((actual===null)!==(expected===null) ||
           (actual&&(!Object.is(actual.y,expected.y)||!Object.is(actual.ny,expected.ny)))){
        throw Error('WP01 bounded terrain grid differs at '+x+', '+z);
      }
      queries++;
    }
    return actual;
  } : sample;
  trace('obstacle-index');
  const blocked = obstacleIndex(ranch);
  trace('road-rows');

  function frame(s) {
    const c = road.point(s, 0, 0);
    const positive = road.point(s, 1, 0);
    const a = road.point(Math.max(0, s - 0.5), 0, 0);
    const b = road.point(Math.min(CP1, s + 0.5), 0, 0);
    let rx = positive[0] - c[0], rz = positive[2] - c[2];
    const length = Math.hypot(rx, rz);
    if (length < 1e-6) throw Error(`WP01 degenerate lateral axis at ${s}`);
    // Camera right = forward cross world up, in the XZ plane.
    const rightSign = rx * (a[2] - b[2]) + rz * (b[0] - a[0]) >= 0 ? 1 : -1;
    rx *= rightSign / length;
    rz *= rightSign / length;
    return { s, x: c[0], y: c[1], z: c[2], rx, rz, rightSign };
  }

  function measure(f, direction) {
    const laneSign = direction * f.rightSign;
    const half = road.legalHalf(f.s, laneSign);
    if (!(Number.isFinite(half) && half > 0)) {
      throw Error(`WP01 missing driving half-width at ${f.s}, lane sign ${laneSign}`);
    }
    const edgePoint = road.point(f.s, laneSign * half, 0);
    const legal = direction *
      ((edgePoint[0] - f.x) * f.rx + (edgePoint[2] - f.z) * f.rz);
    if (!(legal > 0)) throw Error(`WP01 reversed legal extent at ${f.s}`);

    const x = d => f.x + f.rx * direction * d;
    const z = d => f.z + f.rz * direction * d;
    const deck = d => asphalt(x(d), z(d));
    const landAt = d => ground(x(d), z(d));
    const result = { legal, edge: 0, width: 0, fieldEnd: 0, drain: 0 };
    if (!deck(0)) return result; // Ranch does not own this cross-section.

    // Follow the contiguous pavement out from the centre, including any
    // asphalt outside the legal limit. Refine the first actual mesh boundary.
    let inside = 0, outside = 1;
    while (outside <= legal + 12 && deck(outside)) {
      inside = outside;
      outside++;
    }
    if (outside > legal + 12) throw Error(`WP01 ambiguous asphalt edge at ${f.s}`);
    for (let i = 0; i < 12; i++) {
      const mid = (inside + outside) / 2;
      if (deck(mid)) inside = mid;
      else outside = mid;
    }
    result.edge = inside;

    // Operational art limit of 3.6 m. A cut, abrupt drop, missing triangle
    // or occupied rail/marker footprint shortens it at this station.
    let previous = deck(Math.max(0, inside - 0.025)).y;
    for (let j = 1; j <= 30; j++) {
      const t = j * 0.12, d = inside + t;
      const hit = landAt(d);
      if (!hit || hit.ny < 0.79 || Math.abs(hit.y - previous) > 0.23 ||
          blocked(x(d), z(d))) break;
      result.width = t;
      previous = hit.y;
    }

    // Locate Julia's actual drain band; enable it only if its sampled floor
    // is lower than both flanks. Flat, convex and unresolved sites stay dry.
    if (result.width >= 0.95) {
      let strongest = 0, bottom = 0;
      for (let i = 1; i < 32; i++) {
        const t = result.width * i / 32;
        const m = samplePastureVerge({ s: f.s, t, width: result.width,
          side: direction > 0 ? 'right' : 'left', drain: 1 });
        if (m.drainBed > strongest) { strongest = m.drainBed; bottom = t; }
      }
      const d = inside + bottom;
      const spread = Math.min(0.48, bottom, result.width - bottom);
      const lo = landAt(d - spread), mid = landAt(d), hi = landAt(d + spread);
      if (lo && mid && hi && d > legal && spread > 0.12) {
        result.drain = clamp((Math.min(lo.y, hi.y) - mid.y - 0.012) / 0.085, 0, 1);
      }
    }

    // A mowable right-hand bench can continue beyond its roadside rail.
    // Stop the field at the first steep face or discontinuous ground.
    if (direction > 0) {
      const start = Math.max(inside, legal);
      let last = landAt(start + 0.4);
      for (let d = start + 1.4; last && d <= start + 49; d += 1) {
        const hit = landAt(d);
        if (!hit || hit.ny < 0.875 || Math.abs(hit.y - last.y) > 0.55) break;
        result.fieldEnd = d;
        last = hit;
      }
    }
    return result;
  }

  const first = frame(0), last = frame(CP1);
  const dz = last.z - first.z;
  if (Math.abs(dz) < 1) throw Error('WP01 invalid Ranch station interval');
  const count = Math.ceil(Math.abs(dz) / 2) + 1;
  const rows = Array.from({ length: count }, (_, i) => {
    const z = first.z + dz * i / (count - 1);
    const s = clamp(road.stationAtZ(z), 0, CP1);
    const f = frame(s);
    if (Math.abs(f.z - z) > 0.35) throw Error(`WP01 route inverse mismatch at ${s}`);
    return { ...f, right: measure(f, 1), left: measure(f, -1) };
  });

  if(verify)performance.mark('wr-pasture-verified-queries-'+queries);
  trace('done');
  function project(x, z) {
    let centreZ = z, row;
    for (let i = 0; i < 5; i++) {
      const index = Math.round(clamp((centreZ - first.z) / dz, 0, 1) * (count - 1));
      row = rows[index];
      const along = (x - row.x) * row.rz - (z - row.z) * row.rx;
      centreZ = row.z - row.rx * along;
    }
    return { row, u: (x - row.x) * row.rx + (z - row.z) * row.rz };
  }

  return { pavement, shoulders, land, ground, blocked, rows, first, last, dz, project };
}
