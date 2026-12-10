// @ts-ignore Shared offline/runtime native terrain builder.
import {buildValleyPatch} from './wp04-upper-valley/buildValleyPatch.mjs';
// @ts-ignore Solid terrain-only world XZ index from Ford.
import {rayIndex} from './wp04-upper-valley/thirdFord.mjs';
import * as T from 'three';
import {bypassAt, FINISH, halfForSide, point, sample} from './canyon-road';

const bank = 'Valley_right_graded_banks_and_main_road_bed';
const joint = 'tea_to_ford_graded_bank_1';
const apron = 'AP05 | hillside connection right';

const xmin = -790, xmax = -485, zmin = 3185, zmax = 3575;
const cell = 4;
const cols = Math.ceil((xmax - xmin) / cell);
const rows = Math.ceil((zmax - zmin) / cell);
const smooth = T.MathUtils.smoothstep;
const clamp = T.MathUtils.clamp;

type V = T.Vector3;
type Mesh = T.Mesh<T.BufferGeometry>;
type Rect = {l:number; r:number; b:number; t:number};
type Face = {ids:number[]; v:V[]; box:Rect; safe:boolean};
type Part = {
  mesh:Mesh;
  role:'ford'|'joint'|'apron';
  faces:Face[];
  old:T.BufferGeometry;
  next?:T.BufferGeometry;
  moved:number;
  peak:number;
};
type XZ = {x:number; z:number};

function check(value:unknown, message:string):asserts value {
  if (!value) throw Error(message);
}

function rect(v:readonly XZ[]):Rect {
  return {
    l:Math.min(...v.map(p => p.x)), r:Math.max(...v.map(p => p.x)),
    b:Math.min(...v.map(p => p.z)), t:Math.max(...v.map(p => p.z)),
  };
}

function expand(q:Rect, n:number):Rect {
  return {l:q.l-n, r:q.r+n, b:q.b-n, t:q.t+n};
}

function intersects(a:Rect, b:Rect) {
  return a.l <= b.r && a.r >= b.l && a.b <= b.t && a.t >= b.b;
}

const domain:Rect = {l:xmin, r:xmax, b:zmin, t:zmax};

function cells(q:Rect, visit:(i:number)=>void) {
  if (!intersects(q, domain)) return;
  const x0 = clamp(Math.floor((q.l-xmin)/cell), 0, cols-1);
  const x1 = clamp(Math.floor((q.r-xmin)/cell), 0, cols-1);
  const z0 = clamp(Math.floor((q.b-zmin)/cell), 0, rows-1);
  const z1 = clamp(Math.floor((q.t-zmin)/cell), 0, rows-1);
  for (let z=z0; z<=z1; z++)
    for (let x=x0; x<=x1; x++) visit(z*cols+x);
}

function roadGuards(mark:(q:Rect)=>void) {
  // Swept bounds of BOTH actual shoulder edges. Sampling the full station
  // range also catches a different switchback returning to the same world Z.
  let last:XZ[] = [];
  for (let i=0; i<=Math.ceil(FINISH); i++) {
    const s = Math.min(i, FINISH);
    const p = sample(s);
    const edges = [-1,1].map(side => {
      const u = side * (halfForSide(p,side) + p.shoulder);
      const [x,,z] = point(s,u);
      check(Number.isFinite(x+z), 'Invalid main-road edge');
      return {x,z};
    });
    if (last.length) mark(expand(rect([...last,...edges]), 24));
    last = edges;
  }

  // The public-road section uses the same ±7.9 m edges as WP04.
  // Extend the query interval beyond the footprint and the clearance.
  last = [];
  for (let z=zmin-64; z<=zmax+64; z++) {
    const edges = [bypassAt(z,-7.9), bypassAt(z,7.9)];
    check(edges.every(p => Number.isFinite(p.x+p.z)), 'Invalid public-road edge');
    if (last.length) mark(expand(rect([...last,...edges]), 24));
    last = edges;
  }
}

function uniqueMesh(root:T.Object3D|undefined, name:string):Mesh {
  const hits:Mesh[] = [];
  root?.traverse(o => {
    if (o instanceof T.Mesh && o.name === name) hits.push(o);
  });
  check(hits.length === 1, `Expected one ${name}, found ${hits.length}`);
  return hits[0];
}

function part(mesh:Mesh, role:Part['role'], material:string):Part {
  const g = mesh.geometry;
  const m = mesh.material;
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  check(!(mesh instanceof T.InstancedMesh) && !(mesh instanceof T.SkinnedMesh),
    `Unexpected animated or instanced carrier ${mesh.name}`);
  check(!Array.isArray(m) && m.visible && m.name === material,
    `Material mismatch on ${mesh.name}`);
  for (let o:T.Object3D|null=mesh; o; o=o.parent)
    check(o.visible, `Hidden carrier ${mesh.name}`);
  check(p instanceof T.BufferAttribute && n instanceof T.BufferAttribute &&
    p.array instanceof Float32Array && n.array instanceof Float32Array &&
    !p.normalized && !n.normalized && p.itemSize === 3 && n.itemSize === 3 &&
    p.count === n.count && !g.hasAttribute('tangent') &&
    Object.keys(g.morphAttributes).length === 0,
    `Unsupported vertex layout on ${mesh.name}`);
  const count = g.index?.count ?? p.count;
  check(count % 3 === 0 && g.drawRange.start === 0 && g.drawRange.count >= count,
    `Partial draw on ${mesh.name}`);
  check(Math.abs(mesh.matrixWorld.determinant()) > 1e-9, `Singular ${mesh.name}`);
  if (role === 'apron') {
    check(mesh.parent?.name === 'Wild Ridge | integrated local candidate' &&
      m instanceof T.MeshStandardMaterial && m.vertexColors &&
      m.side === T.DoubleSide && g.hasAttribute('color') && g.index,
      'Unexpected baked right apron');
  }
  return {mesh,role,faces:[],old:g,moved:0,peak:0};
}

function crossY(a:XZ,b:XZ,p:XZ) {
  return (b.x-a.x)*(p.z-a.z) - (b.z-a.z)*(p.x-a.x);
}

// Clip a convex polygon to a half-plane. Positive distances are inside.
function clip(poly:XZ[], distance:(p:XZ)=>number):XZ[] {
  const result:XZ[] = [];
  for (let i=0; i<poly.length; i++) {
    const a=poly[i], b=poly[(i+1)%poly.length];
    const da=distance(a), db=distance(b);
    if (da>=0) result.push(a);
    if ((da>=0) !== (db>=0)) {
      const t=da/(da-db);
      result.push({x:a.x+t*(b.x-a.x), z:a.z+t*(b.z-a.z)});
    }
  }
  return result;
}

function area(poly:XZ[]) {
  let twice=0;
  for (let i=1; i+1<poly.length; i++) twice+=crossY(poly[0],poly[i],poly[i+1]);
  return Math.abs(twice)*.5;
}

function planeY(v:V[], p:XZ) {
  const [a,b,c]=v, d=crossY(a,b,c);
  return a.y + (b.y-a.y)*crossY(a,p,c)/d + (c.y-a.y)*crossY(a,b,p)/d;
}

// Prove coverage of an entire apron triangle by the union of native faces.
// Each subtraction is clipped in XZ AND by the two affine height planes.
// Overlapping native faces cannot double-count area. Uncertain pieces stay.
function backed(face:Face, native:Face[]) {
  let remaining:XZ[][] = [face.v];
  if (area(face.v)<1e-5) return false;
  for (const carrier of native) {
    if (!intersects(face.box,carrier.box)) continue;
    const v=carrier.v, sign=Math.sign(crossY(v[0],v[1],v[2]));
    if (!sign) continue;
    const limits:Array<(p:XZ)=>number> = v.map((a,i) =>
      (p:XZ) => sign*crossY(a,v[(i+1)%3],p));
    const gap=(p:XZ) => planeY(face.v,p)-planeY(v,p);
    // At full displacement the native surface is at least 2 m above AP05.
    limits.push(p => 4-gap(p), p => gap(p)+6);
    const rest:XZ[][]=[];
    for (const piece of remaining) {
      let inside=piece;
      for (const limit of limits) {
        const outside=clip(inside,p => -limit(p));
        if (area(outside)>1e-9) rest.push(outside);
        inside=clip(inside,limit);
        if (area(inside)<1e-9) break;
      }
    }
    remaining=rest;
    if (!remaining.length) return true;
    if (remaining.length>96) return false;
  }
  return remaining.reduce((sum,p)=>sum+area(p),0)<1e-7;
}

function fordCut(x:number,z:number) {
  const edge=smooth(x,xmin,-746)*(1-smooth(x,-532,xmax))*
    smooth(z,3348,3390)*(1-smooth(z,3528,zmax));
  const axis=3445-.37*(x+645);
  const across=(z-axis)/83;
  const along=(x+637)/112;
  // A broad saddle, deeper toward the middle of the observed cap.
  return edge*Math.exp(-across*across)*(9+12*Math.exp(-along*along));
}

type SiteKey = (v:V)=>number;

// Resolve shared positions in world XYZ. Check adjacent buckets so that a
// split GLB primitive does not get two answers at a rounding boundary.
function worldSites(parts:Part[]):SiteKey {
  const tolerance=.001;
  const exact=new Map<string,number>();
  const buckets=new Map<string,number[]>();
  const positions:V[]=[];
  const parent:number[]=[];
  const corners=new Map<V,number>();

  function root(i:number):number {
    while (parent[i]!==i) {
      parent[i]=parent[parent[i]];
      i=parent[i];
    }
    return i;
  }

  for (const p of parts) for (const f of p.faces) for (const v of f.v) {
    const xyz=`${v.x}/${v.y}/${v.z}`;
    let id=exact.get(xyz);
    if (id===undefined) {
      id=positions.length;
      exact.set(xyz,id);
      positions.push(v);
      parent.push(id);
      const x=Math.floor(v.x/tolerance);
      const y=Math.floor(v.y/tolerance);
      const z=Math.floor(v.z/tolerance);
      for (let dx=-1;dx<=1;dx++) for (let dy=-1;dy<=1;dy++)
        for (let dz=-1;dz<=1;dz++) {
          const neighbors=buckets.get(`${x+dx}/${y+dy}/${z+dz}`);
          if (!neighbors) continue;
          for (const j of neighbors) {
            if (v.distanceToSquared(positions[j])<=tolerance*tolerance) {
              const a=root(id), b=root(j);
              if (a!==b) parent[Math.max(a,b)]=Math.min(a,b);
            }
          }
        }
      const bucket=`${x}/${y}/${z}`;
      const list=buckets.get(bucket);
      if (list) list.push(id);
      else buckets.set(bucket,[id]);
    }
    corners.set(v,id);
  }

  // Reject a chain of near matches that could weld separate pieces of a
  // thin sheet. The allowance is for transform precision at a shared point.
  const extents=new Map<number,T.Box3>();
  for (let i=0;i<positions.length;i++) {
    const k=root(i);
    const box=extents.get(k) ?? new T.Box3();
    box.expandByPoint(positions[i]);
    extents.set(k,box);
  }
  for (const box of extents.values()) {
    check(box.min.distanceTo(box.max)<=2*tolerance,
      'Ambiguous coincident WP07 terrain vertices');
  }
  for (const [v,i] of corners) corners.set(v,root(i));
  return v=>{
    const k=corners.get(v);
    check(k!==undefined,'Missing original WP07 triangle corner');
    return k;
  };
}

function pinCarrierContacts(parts:Part[], key:SiteKey, pins:Set<number>) {
  const roles=new Map<number,Part['role']>();
  for (const p of parts) for (const f of p.faces) for (const v of f.v) {
    const k=key(v), other=roles.get(k);
    if (other!==undefined && other!==p.role) pins.add(k);
    else roles.set(k,p.role);
  }
}

// Preserve open or non-manifold borders. Counting across the three Ford
// primitives lets an ordinary welded material seam move as one surface.
// Unmatched long/short edges at a nonconforming seam keep their endpoints.
function pinOpenEdges(parts:Part[], key:SiteKey, pins:Set<number>) {
  const edges=new Map<string,{a:number;b:number;n:number;direction:number}>();
  for (const p of parts) for (const f of p.faces) for (let j=0;j<3;j++) {
    const u=key(f.v[j]), v=key(f.v[(j+1)%3]);
    if (u===v) { pins.add(u); continue; }
    const a=Math.min(u,v), b=Math.max(u,v), id=`${a}/${b}`;
    const e=edges.get(id) ?? {a,b,n:0,direction:0};
    e.n++;
    e.direction+=u===a ? 1 : -1;
    edges.set(id,e);
  }
  for (const e of edges.values()) if (e.n!==2 || e.direction!==0) {
    pins.add(e.a);
    pins.add(e.b);
  }
}

function guardDistance(v:V, blocked:Uint8Array) {
  const reach=16;
  let d=Math.min(reach,v.x-xmin,xmax-v.x,v.z-zmin,zmax-v.z);
  if (d<=0) return 0;
  cells({l:v.x-reach,r:v.x+reach,b:v.z-reach,t:v.z+reach},i=>{
    if (!blocked[i]) return;
    const x=xmin+(i%cols)*cell, z=zmin+Math.floor(i/cols)*cell;
    const dx=Math.max(x-v.x,0,v.x-x-cell);
    const dz=Math.max(z-v.z,0,v.z-z-cell);
    d=Math.min(d,Math.hypot(dx,dz));
  });
  return d;
}

type GradeFace = {
  ids:number[];
  x1:number; z1:number; x2:number; z2:number; det:number;
};

// Depths are integer millimetres during relaxation. Zero is absorbing.
// Every correction lowers at least one nonminimum corner. Revisiting faces
// propagates a correction across the whole welded fan.
function constrainDrops(parts:Part[], fixed:Set<number>, key:SiteKey,
  blocked:Uint8Array, proposal:(v:V)=>number, gradeLimit:number,
  signal:AbortSignal) {
  const pins=new Set(fixed);
  pinOpenEdges(parts,key,pins);
  const mm=new Map<number,number>();
  const triangles:GradeFace[]=[];

  for (const p of parts) for (const f of p.faces) {
    const ids=f.v.map(key);
    const [a,b,c]=f.v;
    const x1=b.x-a.x, z1=b.z-a.z, x2=c.x-a.x, z2=c.z-a.z;
    const det=x1*z2-z1*x2;
    const size2=Math.max(1,x1*x1+z1*z1,x2*x2+z2*z2,
      (x2-x1)**2+(z2-z1)**2);

    // Pin the entire triangle if it enters the flat 2 m collar. Checking
    // the triangle bounds also catches a long edge crossing a guard cell.
    const box=expand(f.box,2);
    let flat=!f.safe || box.l<=xmin || box.r>=xmax ||
      box.b<=zmin || box.t>=zmax || Math.abs(det)<=1e-8*size2;
    if (!flat) cells(box,i=>{if (blocked[i]) flat=true;});
    if (flat) {
      for (const id of ids) pins.add(id);
      continue;
    }

    triangles.push({ids,x1,z1,x2,z2,det});
    for (let j=0;j<3;j++) {
      const v=f.v[j], id=ids[j];
      const weight=smooth(guardDistance(v,blocked),2,16);
      const cap=Math.floor(1000*proposal(v)*weight);
      check(Number.isSafeInteger(cap) && cap>=0,'Invalid WP07 movement proposal');
      mm.set(id,Math.min(mm.get(id) ?? cap,cap));
    }
  }
  for (const id of pins) mm.set(id,0);

  let passes=0, correctedFaces=0, initialMaxGrade=0;
  const depth=(id:number)=>mm.get(id) ?? 0;
  function gradient(f:GradeFace) {
    const [a,b,c]=f.ids;
    const d1=(depth(b)-depth(a))*.001, d2=(depth(c)-depth(a))*.001;
    const gx=(d1*f.z2-d2*f.z1)/f.det;
    const gz=(f.x1*d2-f.x2*d1)/f.det;
    return Math.hypot(gx,gz);
  }
  for (const f of triangles) initialMaxGrade=Math.max(initialMaxGrade,gradient(f));

  for (;;) {
    signal.throwIfAborted();
    let changes=0;
    for (const f of triangles) {
      const g=gradient(f);
      check(Number.isFinite(g),'Invalid WP07 triangle gradient');
      if (g<=gradeLimit) continue;
      const floor=Math.min(...f.ids.map(depth));
      // Scaling all differences about this face minimum scales its exact
      // affine XZ gradient. A small reserve covers millimetre rounding.
      const scale=.97*gradeLimit/g;
      for (const id of f.ids) {
        const old=depth(id);
        const next=floor+Math.floor((old-floor)*scale);
        if (next<old) { mm.set(id,next); changes++; }
      }
      correctedFaces++;
    }
    passes++;
    if (!changes) break;
    check(passes<128,`WP07 grade relaxation unresolved on ${parts[0].mesh.name}`);
  }

  let finalMaxGrade=0;
  for (const f of triangles) finalMaxGrade=Math.max(finalMaxGrade,gradient(f));
  check(finalMaxGrade<=gradeLimit,'WP07 proposed grade failed final traversal');
  const drops=new Map<number,number>();
  for (const [id,d] of mm) if (d>0) drops.set(id,d*.001);
  return {drops,stats:{passes,correctedFaces,initialMaxGrade,finalMaxGrade}};
}

function stage(p:Part, drops:Map<number,number>, key:SiteKey) {
  const changed=new Map<number,number>();
  for (const f of p.faces) f.ids.forEach((id,j) => {
    const d=drops.get(key(f.v[j])) ?? 0;
    if (d>0) changed.set(id,d);
  });
  if (!changed.size) return;

  const g=p.old.clone();
  p.next=g;
  const pos=g.getAttribute('position'), normal=g.getAttribute('normal');
  const oldPos=p.old.getAttribute('position'), oldNormal=p.old.getAttribute('normal');
  const inverse=p.mesh.matrixWorld.clone().invert();
  const v=new T.Vector3();
  for (const [id,d] of changed) {
    v.fromBufferAttribute(oldPos,id).applyMatrix4(p.mesh.matrixWorld);
    v.y-=d;
    v.applyMatrix4(inverse);
    pos.setXYZ(id,v.x,v.y,v.z);
    p.peak=Math.max(p.peak,d);
  }

  // Rotate the authored normal by the change in its incident area normal.
  // Keep original normals byte-for-byte on pinned and distant vertices.
  const sums=new Map<number,{before:V;after:V}>();
  const faceNormal=(a:T.BufferAttribute|T.InterleavedBufferAttribute, ids:number[])=>{
    const [u,v,w]=ids.map(i=>new T.Vector3().fromBufferAttribute(a,i));
    return v.sub(u).cross(w.sub(u));
  };
  for (const f of p.faces) {
    if (!f.ids.some(i=>changed.has(i))) continue;
    const before=faceNormal(oldPos,f.ids), after=faceNormal(pos,f.ids);
    check(before.dot(after)>0, `Folded triangle on ${p.mesh.name}`);
    const nextWorld=f.ids.map(i=>new T.Vector3().fromBufferAttribute(pos,i)
      .applyMatrix4(p.mesh.matrixWorld));
    const origin=f.v[0];
    const delta=nextWorld.map((q,i)=>new T.Vector3(
      q.x-origin.x,q.y-f.v[i].y,q.z-origin.z));
    const slope=delta[1].clone().sub(delta[0]).cross(delta[2].clone().sub(delta[0]));
    check(Math.hypot(slope.x,slope.z)<=.95*Math.abs(slope.y),
      `Excessive change of grade on ${p.mesh.name}`);
    for (const i of f.ids) if (changed.has(i)) {
      const pair=sums.get(i) ?? {before:new T.Vector3(),after:new T.Vector3()};
      pair.before.add(before); pair.after.add(after); sums.set(i,pair);
    }
  }
  const rotation=new T.Quaternion();
  for (const [i,{before,after}] of sums) {
    check(before.lengthSq()>1e-12 && after.lengthSq()>1e-12, 'Invalid normal fan');
    rotation.setFromUnitVectors(before.normalize(),after.normalize());
    v.fromBufferAttribute(oldNormal,i).applyQuaternion(rotation).normalize();
    normal.setXYZ(i,v.x,v.y,v.z);
  }
  pos.needsUpdate=true;
  normal.needsUpdate=true;
  g.computeBoundingBox();
  g.computeBoundingSphere();
  p.moved=changed.size;
}

const cameras=[
  [-563.504423,183.122735,2730.188342],
  [-569.636984,182.069077,2737.821493],
] as const;

// Points specify world directions, independent of viewport size and camera FOV.
const probes=[
  {id:'3800/178,213',c:0,p:[-698.339289,160.823291,3319.840103],a:apron},
  {id:'3800/191,215',c:0,p:[-705.129760,159.258662,3300.449423],a:bank+'_4'},
  {id:'3800/208,225',c:0,p:[-706.253019,151.723985,3251.012478],a:joint},
  {id:'3800/260,241',c:0,p:[-748.828232,134.757876,3241.768889],a:apron},
  {id:'3800/271,253',c:0,p:[-753.461249,123.873842,3228.107261],a:apron},
  {id:'3810/100,170',c:1,p:[-529.793707,202.880696,3422.813464],a:bank+'_6'},
  {id:'3810/208,225',c:1,p:[-620.180237,146.312454,3341.445626],a:bank+'_7'},
  {id:'3810/244,235',c:1,p:[-640.597643,141.855420,3247.371359],a:joint},
  {id:'3810/365,236',c:1,p:[-755.066796,135.403229,3249.911955],a:apron},
];

function survey(parts:Part[]) {
  const meshes=parts.map(p=>p.mesh);
  return probes.map(({id,c,p})=>{
    const origin=new T.Vector3().fromArray(cameras[c]);
    const ray=new T.Raycaster(origin,new T.Vector3().fromArray(p).sub(origin).normalize(),0,1050);
    const hits=ray.intersectObjects(meshes,false);
    // First hit per carrier, so adjoining triangles do not count as two layers.
    const distinct=hits.filter((h,i)=>hits.findIndex(k=>k.object===h.object)===i);
    return {id,hits:distinct.map(h=>({name:h.object.name,d:h.distance,face:h.faceIndex}))};
  });
}

function capCoverage(fordParts:Part[]) {
  const witnesses=[
    {suffix:'_4',face:782,x:-660.791112,z:3498.538106,y:207.354564},
    {suffix:'_6',face:405,x:-529.793707,z:3422.813464,y:202.880696},
    {suffix:'_7',face:604,x:-620.173240,z:3528.522102,y:216.428320},
  ];
  return witnesses.map(w=>{
    const p=fordParts.find(p=>p.mesh.name===bank+w.suffix);
    check(p?.next,`Missing staged Ford witness ${w.suffix}`);
    const old=p.old, next=p.next;
    const ids=[0,1,2].map(j=>old.index?.getX(3*w.face+j) ?? 3*w.face+j);
    const vertices=(g:T.BufferGeometry)=>ids.map(i=>new T.Vector3()
      .fromBufferAttribute(g.getAttribute('position'),i).applyMatrix4(p.mesh.matrixWorld));
    const a=vertices(old), b=vertices(next);
    const det=crossY(a[0],a[1],a[2]);
    check(Math.abs(det)>1e-8,'Degenerate Ford witness');
    const weights=[
      crossY(a[1],a[2],w)/det,
      crossY(a[2],a[0],w)/det,
      crossY(a[0],a[1],w)/det,
    ];
    check(weights.every(n=>n>=-1e-4 && n<=1.0001) &&
      Math.abs(planeY(a,w)-w.y)<.1,`Ford witness fingerprint mismatch ${w.suffix}`);
    const cut=planeY(a,w)-planeY(b,w);
    const requested=fordCut(w.x,w.z);
    return {mesh:p.mesh.name,face:w.face,requested,cut,
      sufficient:Number.isFinite(cut) && cut>=Math.max(1,.2*requested)};
  });
}

export function mountTeaFordRelief(world:T.Object3D, signal:AbortSignal) {
  signal.throwIfAborted();
  world.updateWorldMatrix(true,true);
  const ford=world.getObjectByName('Wild Ridge ford')?.getObjectByName(bank);
  const joints=world.getObjectByName('Wild Ridge joints');
  const parts=[
    part(uniqueMesh(ford,bank+'_4'),'ford','Mountain field 1'),
    part(uniqueMesh(ford,bank+'_6'),'ford','Mountain field 3'),
    part(uniqueMesh(ford,bank+'_7'),'ford','Mountain field 4'),
    part(uniqueMesh(joints,joint),'joint','Grassy slope at regional ties'),
    part(uniqueMesh(world,apron),'apron',''),
  ];
  const selected=new Map(parts.map(p=>[p.mesh,p]));
  const blocked=new Uint8Array(cols*rows);
  const mark=(q:Rect)=>cells(q,i=>{blocked[i]=1;});
  roadGuards(mark);

  // A conservative footprint for every other local object, including pieces
  // sharing a GLB parent with an approved field. Use per-instance transforms.
  const boxes=new Map<T.BufferGeometry,T.Box3>();
  world.traverse(o=>{
    if (!(o instanceof T.Mesh)) return;
    const g=o.geometry, pos=g.getAttribute('position');
    if (!pos) return;
    let local=boxes.get(g);
    if (!local) {
      local=new T.Box3();
      const v=new T.Vector3();
      for (let i=0;i<pos.count;i++) local.expandByPoint(v.fromBufferAttribute(pos,i));
      boxes.set(g,local);
    }
    const target=selected.get(o);
    const count=o instanceof T.InstancedMesh ? o.count : 1;
    const matrix=new T.Matrix4();
    for (let k=0;k<count;k++) {
      if (o instanceof T.InstancedMesh) {
        o.getMatrixAt(k,matrix);
        matrix.premultiply(o.matrixWorld);
      } else matrix.copy(o.matrixWorld);
      const box=local.clone().applyMatrix4(matrix);
      const bounds=expand(rect([box.min,box.max]),5);
      if (!intersects(bounds,domain)) continue;
      if (!target && (o instanceof T.InstancedMesh || o instanceof T.SkinnedMesh ||
          (bounds.r-bounds.l<32 && bounds.t-bounds.b<32))) {
        mark(bounds);
        continue;
      }
      const index=g.index, n=index?.count ?? pos.count;
      const scratch=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
      for (let i=0;i+2<n;i+=3) {
        for (let j=0;j<3;j++)
          scratch[j].fromBufferAttribute(pos,index?.getX(i+j) ?? i+j).applyMatrix4(matrix);
        const q=rect(scratch);
        if (!intersects(expand(q,5),domain)) continue;
        if (!target) { mark(expand(q,5)); continue; }

        const ids=[0,1,2].map(j=>index?.getX(i+j) ?? i+j);
        const v=scratch.map(p=>p.clone());
        const normal=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
        const material=target.mesh.material as T.Material;
        const up=material.side===T.DoubleSide ? Math.abs(normal.y) :
          material.side===T.BackSide ? -normal.y : normal.y;
        const land=up>.32 && v.every(p=>p.y>=95 && p.y<=248);
        if (!land) mark(expand(q,2));
        target.faces.push({ids,v,box:q,safe:land});
      }
    }
  });

  const vertexKey=worldSites(parts);
  const pins=new Set<number>();
  pinCarrierContacts(parts,vertexKey,pins);
  for (const p of parts) for (const f of p.faces) {
    const q=f.box;
    f.safe &&= q.l>xmin && q.r<xmax && q.b>zmin && q.t<zmax;
    cells(q,i=>{if (blocked[i]) f.safe=false;});
    if (!f.safe) for (const v of f.v) pins.add(vertexKey(v));
  }

  const before=survey(parts);
  before.forEach((row,i)=>{
    const probe=probes[i], first=row.hits[0];
    const d=new T.Vector3().fromArray(probe.p).distanceTo(
      new T.Vector3().fromArray(cameras[probe.c]));
    check(first?.name===probe.a && Math.abs(first.d-d)<.5,
      `Pass05 fingerprint mismatch at ${row.id}`);
  });

  const restore=()=>{
    for (const p of parts) {
      if (p.next && p.mesh.geometry===p.next) p.mesh.geometry=p.old;
      p.next?.dispose();
      p.next=undefined;
    }
  };
  try {
    const fordParts=parts.filter(p=>p.role==='ford');
    const fordMove=constrainDrops(fordParts,pins,vertexKey,blocked,
      v=>fordCut(v.x,v.z),.72,signal);
    for (const p of fordParts) stage(p,fordMove.drops,vertexKey);
    check(parts.slice(0,3).every(p=>p.moved>0) &&
      Math.max(...parts.slice(0,3).map(p=>p.peak))>=6,
      'Insufficient supported cut on the three surveyed Ford fields');
    const cap=capCoverage(fordParts);
    check(cap.every(w=>w.sufficient),
      'WP07 visible cap coverage insufficient '+JSON.stringify(cap));

    // Build support from the actual post-cut Ford triangles and the native joint.
    const native:Face[]=[];
    for (const p of parts.filter(p=>p.role!=='apron')) {
      const pos=(p.next ?? p.old).getAttribute('position');
      for (const f of p.faces) if (f.safe) {
        const v=f.ids.map(i=>new T.Vector3().fromBufferAttribute(pos,i)
          .applyMatrix4(p.mesh.matrixWorld));
        native.push({...f,v});
      }
    }
    const sheet=parts[4];
    const sheetPins=new Set(pins);
    const edgeCount=new Map<string,number>();
    const edge=(a:number,b:number)=>a<b ? `${a}/${b}` : `${b}/${a}`;
    const ix=sheet.old.index!;
    for (let i=0;i<ix.count;i+=3) for (let j=0;j<3;j++) {
      const key=edge(ix.getX(i+j),ix.getX(i+(j+1)%3));
      edgeCount.set(key,(edgeCount.get(key) ?? 0)+1);
    }
    let supported=0;
    for (const f of sheet.faces) {
      for (let j=0;j<3;j++) {
        const k=(j+1)%3;
        if (edgeCount.get(edge(f.ids[j],f.ids[k]))!==2) {
          sheetPins.add(vertexKey(f.v[j]));
          sheetPins.add(vertexKey(f.v[k]));
        }
      }
      if (f.safe && backed(f,native)) supported++;
      else for (const v of f.v) sheetPins.add(vertexKey(v));
    }
    const apronMove=constrainDrops([sheet],sheetPins,vertexKey,blocked,
      ()=>6,.32,signal);
    stage(sheet,apronMove.drops,vertexKey);
    check(supported>0 && sheet.peak>=2, 'No useful backed apron interior');

    signal.throwIfAborted();
    for (const p of parts) if (p.next) p.mesh.geometry=p.next;
    const after=survey(parts);
    const toeControls=[3,4,8];
    for (const i of toeControls) {
      const a=before[i].hits[0], b=after[i].hits[0];
      check(b?.name===apron && Math.abs(a.d-b.d)<.5,
        `Lost sole foreground apron support at ${after[i].id}`);
    }

    // Require a measurable improvement on both chase frames. Losing both
    // near surfaces cannot pass. An apron hit behind the native bank is fine.
    const improved=(i:number)=>{
      const front=after[i].hits[0];
      if (!front || front.name===apron ||
          Math.abs(front.d-before[i].hits[0].d)>35) return false;
      const oldApron=before[i].hits.find(h=>h.name===apron);
      const newApron=after[i].hits.find(h=>h.name===apron);
      const oldLand=before[i].hits.find(h=>h.name!==apron);
      if (!oldApron || !oldLand) return false;
      return !newApron || newApron.d-front.d > Math.max(2,oldApron.d-oldLand.d+2);
    };
    check([0,1,2].some(improved) && [6,7].some(improved),
      'Foreground layer separation did not improve on both chase frames');
    signal.addEventListener('abort',restore,{once:true});
    return {
      supportedApronFaces:supported,
      guardedCells:blocked.reduce((sum,v)=>sum+v,0),
      meshes:parts.map(p=>({name:p.mesh.name,moved:p.moved,peakCutM:p.peak})),
      cap,
      grade:{ford:fordMove.stats,apron:apronMove.stats},
      before,after,
    };
  } catch (error) {
    restore();
    throw error;
  }
}

function teaHeadlandDelta(x:number,y:number,z:number){
 const crest=3536.5-.40*(x+641.9)-.0163*Math.max(0,x+594.4)**2;
 const s=z-crest;
 const skin=221.1-.164*(x+641.9)+.33*s;
 const w=smooth(x,-709,-665)*(1-smooth(x,-527,-498))*smooth(z,3304,3338)*(1-smooth(z,3547,3574))*
  (1-smooth(Math.abs(y-skin),11,23));
 return w*(5.5*(1-smooth(Math.abs(s+69),0,62))-4.2*(1-smooth(Math.abs(s),0,37)));
}

// Opt-in medium-scale remesh of the exposed Tea/Ford headland. The approved
// Tea fields, connector/apron, and both roadbeds remain the original objects.
export function mountTeaHeadland(world:T.Object3D,signal:AbortSignal,realRim=false){
 signal.throwIfAborted(); world.updateWorldMatrix(true,true);
 const rim=(x:number)=>{
  const t=x+738.2;
  return 3553-.99*t-.006*t*t;
 };
 const rimDelta=(x:number,y:number,z:number)=>{
  const d=z-rim(x);
  const skin=236.1-.49*(x+738.2)+.365*d;
  const w=smooth(x,-792,-751)*(1-smooth(x,-718,-691))*
   smooth(z,3290,3340)*(1-smooth(z,3578,3624))*
   (1-smooth(Math.abs(y-skin),12,29));
  return w*(7.8*(1-smooth(Math.abs(d+166),0,84))-8.6*(1-smooth(Math.abs(d),0,54)));
 };
 const baseBox=(realRim?[-792,3290,-691,3624]:[-709,3304,-498,3574]) as [number,number,number,number];
 const box:Rect={l:baseBox[0],b:baseBox[1],r:baseBox[2],t:baseBox[3]};
 const ford=world.getObjectByName('Wild Ridge ford')?.getObjectByName(bank);
 const joints=world.getObjectByName('Wild Ridge joints');
 const carriers=[
  part(uniqueMesh(ford,bank+'_4'),'ford','Mountain field 1').mesh,
  part(uniqueMesh(ford,bank+'_6'),'ford','Mountain field 3').mesh,
  part(uniqueMesh(ford,bank+'_7'),'ford','Mountain field 4').mesh
 ];
 const fixed=[uniqueMesh(joints,joint),uniqueMesh(world,apron)];
 const roads:Rect[]=[];
 roadGuards(g=>{if(intersects(g,expand(box,22)))roads.push(g);});
 const fixedFaces:Array<{q:Rect;y0:number;y1:number}>=[];
 function scan(mesh:Mesh,g:T.BufferGeometry,each:(f:V[])=>void){
  const p=g.getAttribute('position'),ix=g.index;
  const f=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  for(let i=0;i<(ix?.count??p.count);i+=3){
   for(let j=0;j<3;j++)f[j].fromBufferAttribute(p,ix?.getX(i+j)??i+j).applyMatrix4(mesh.matrixWorld);
   each(f);
  }
 }
 for(const mesh of fixed)scan(mesh,mesh.geometry,f=>{
  const q=expand(rect(f),2);
  if(intersects(q,box))fixedFaces.push({q,y0:Math.min(...f.map(p=>p.y))-8,y1:Math.max(...f.map(p=>p.y))+8});
 });
 const sceneGuards:Rect[]=[];
 world.traverse(o=>{
  if(!(o instanceof T.Mesh)||carriers.includes(o)||fixed.includes(o))return;
  if(!/rock|wall|building|roof|post|tea row|shed|cultivat|tree|forest|fence|culvert|drain/i.test(o.name))return;
  const b=new T.Box3().setFromObject(o);
  if(b.isEmpty()||b.max.x-b.min.x>145||b.max.z-b.min.z>145)return;
  const q=expand(rect([b.min,b.max]),5);
  if(intersects(q,box))sceneGuards.push(q);
 });
 function indexed(replacement?:Map<Mesh,T.BufferGeometry>){
  const r=rayIndex(baseBox);
  for(const mesh of carriers)scan(mesh,replacement?.get(mesh)??mesh.geometry,f=>r.add(mesh.name,...f));
  return r.hit as (x:number,z:number)=>{name:string;y:number}|undefined;
 }
 const before=indexed();
 const guard=(q:Rect,lo:number,hi:number)=>
  roads.some(g=>intersects(q,g))||sceneGuards.some(g=>intersects(q,g))||
  fixedFaces.some(g=>lo<=g.y1&&hi>=g.y0&&intersects(q,g.q));
 const nearDistance=(x:number,z:number,q:Rect)=>Math.hypot(Math.max(0,q.l-x,x-q.r),Math.max(0,q.b-z,z-q.t));
 function guardFade(x:number,z:number,y:number){
  let d=16;
  for(const g of roads)d=Math.min(d,nearDistance(x,z,g));
  for(const g of sceneGuards)d=Math.min(d,nearDistance(x,z,g));
  for(const g of fixedFaces)if(y>=g.y0&&y<=g.y1)d=Math.min(d,nearDistance(x,z,g.q));
  return smooth(d,6,16);
 }
 const units=Array.from({length:22},(_,i)=>{
  const x0=box.l+10*i,x1=Math.min(box.r,x0+10);
  const c=(x:number)=>realRim?rim(x):3536.5-.40*(x+641.9)-.0163*Math.max(0,x+594.4)**2;
  return {box:[x0,Math.max(box.b,Math.min(c(x0),c(x1))-(realRim?250:131)),x1,Math.min(box.t,Math.max(c(x0),c(x1))+(realRim?54:37))]};
 }).filter(u=>u.box[2]>u.box[0]&&u.box[3]>u.box[1]);
 const field={units,gridM:20,maxFaces:170000,maxAddedFaces:22000,maxVertices:260000,skinTolerance:.08,
  pinFace:(a:V,b:V,c:V)=>guard(rect([a,b,c]),Math.min(a.y,b.y,c.y)-4.2,Math.max(a.y,b.y,c.y)+5.5),
  delta:(x:number,z:number,p:{unit?:string})=>{
   if(x<=box.l||x>=box.r||z<=box.b||z>=box.t)return 0;
   const q=before(x,z);if(!q)return 0;
   p.unit='teaHeadland';
   return (realRim?rimDelta(x,q.y,z):teaHeadlandDelta(x,q.y,z))*guardFade(x,z,q.y);
  }
 };
 const patched=buildValleyPatch(T,carriers,null,{groundY:(x:number,z:number)=>before(x,z)?.y},field) as
  {entries:Array<{source:Mesh;geometry:T.BufferGeometry;report:unknown}>;dispose:()=>void};
 if(!patched.entries.length){patched.dispose();throw Error('Tea headland did not reach exposed native terrain');}
 const original=new Map(patched.entries.map(e=>[e.source,e.source.geometry]));
 const clear=()=>{for(const e of patched.entries)if(e.source.geometry===e.geometry)e.source.geometry=original.get(e.source)!;patched.dispose();};
 try{
  const after=indexed(new Map(patched.entries.map(e=>[e.source,e.geometry])));
  const stations=realRim?[[-738.168,3553.032,-1],[-722.243,3534.699,-1],[-745.008,3376.980,1]]:[[-641.9,3536.5,-1],[-594.4,3517.1,-1],[-529.8,3422.8,-1],[-560,3378.7,1]];
  const witnesses=stations.map(([x,z,sign])=>({x,z,sign,before:before(x,z)?.y,after:after(x,z)?.y}));
  const delta=witnesses.map(w=>(w.after??NaN)-(w.before??NaN));
  console.info('WR Tea headland geometry '+JSON.stringify({witnesses,delta,roads:roads.length,fixed:fixedFaces.length,
   localObjects:sceneGuards.length,meshes:patched.entries.map(e=>[e.source.name,e.report])}));
  if(delta.slice(0,-1).some(d=>!(d<=(realRim?-1.5:-1)))||(realRim?Math.abs(delta.at(-1)!)>.15:!(delta.at(-1)!>.25)))throw Error('Tea headland retained: cap roll/toe witnesses not reached');
  signal.throwIfAborted();
  for(const e of patched.entries)e.source.geometry=e.geometry;
  signal.addEventListener('abort',clear,{once:true});
 }catch(error){clear();throw error;}
}
