import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import { halfForSide, integration, sample, stationAtZ } from './canyon-road';
import authored from './wp05-finish/finish-site.json';
import { buildFinishSlope } from './wp05-finish/finishSlope.mjs';

const layout = {
  ...authored,
  sections: authored.sections.map((s,i) => i === 0 ? { ...s, acrossM: .15 } : s),
};

function unique(root: T.Object3D, name: string) {
  const hits: T.Object3D[] = [];
  root.traverse(o => { if (o.name.replaceAll('_',' ') === name.replaceAll('_',' ')) hits.push(o); });
  if (hits.length !== 1) throw Error(`Expected one "${name}", found ${hits.length}`);
  return hits[0];
}

function corners(mesh: T.Mesh, matrix: T.Matrix4, visit: (
  a: T.Vector3, b: T.Vector3, c: T.Vector3, first: number,
) => void) {
  const g = mesh.geometry, p = g.getAttribute('position');
  const n = g.index?.count ?? p.count;
  if (n % 3) throw Error(`Invalid triangles on ${mesh.name}`);
  const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (let i=0; i<n; i+=3) {
    for (let k=0; k<3; k++)
      v[k].fromBufferAttribute(p,g.index ? g.index.getX(i+k) : i+k).applyMatrix4(matrix);
    visit(v[0],v[1],v[2],i);
  }
}

// Join triangles across duplicated GLB face vertices. Index components in
// source-vertex order and verify both picks against the authored Crest boxes.
function plinthBoxes(mesh: T.Mesh, crest: T.Object3D) {
  const g = mesh.geometry, p = g.getAttribute('position');
  const parent = Array.from({ length:p.count },(_,i) => i);
  const seen = new Map<string,number>();
  function root(i: number): number {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  }
  function join(i: number,j: number) {
    const a=root(i), b=root(j);
    parent[Math.max(a,b)] = Math.min(a,b);
  }
  const index = (i: number) => g.index ? g.index.getX(i) : i;
  const n = g.index?.count ?? p.count;
  const q = new T.Vector3();
  for (let i=0; i<n; i++) {
    const j=index(i), key=q.fromBufferAttribute(p,j).toArray().join(',');
    const old=seen.get(key);
    if (old !== undefined) join(j,old);
    else seen.set(key,j);
    join(j,index(i-i%3));
  }
  const local=crest.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const parts=new Map<number,T.Box3>();
  for (let i=0; i<n; i++) {
    const j=index(i), id=root(j);
    if (!parts.has(id)) parts.set(id,new T.Box3());
    parts.get(id)!.expandByPoint(q.fromBufferAttribute(p,j).applyMatrix4(local));
  }
  const boxes=[...parts].sort(([a],[b]) => a-b).map(([,box]) => box);
  for (const [i,want] of [
    [layout.nearIndex0,layout.nearPlinth], [layout.farIndex0,layout.farPlinth],
  ] as const) {
    const box=boxes[i];
    if (!box || ![box.min,box.max].every((v,k) => v.toArray().every(
      (x,j) => Number.isFinite(x) && Math.abs(x-want[k][j]) <= .01)))
      throw Error(`Crest-local plinth ${i} differs from Julia's bounds`);
  }
  return boxes.map(box => box.applyMatrix4(crest.matrixWorld));
}

type Guard = { name: string; l: number; b: number; r: number; t: number };
function distance(g: Guard,x: number,z: number) {
  const dx=Math.max(g.l-x,x-g.r), dz=Math.max(g.b-z,z-g.t);
  return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz));
}

export function mountFinishSite(scene: T.Scene, world: T.Group, crest: T.Object3D, signal: AbortSignal) {
  const noop=() => {};
  if (!import.meta.env.DEV || wildRidgeLocalQuery().get('wrFinishSite') !== '1')
    return noop;
  signal.throwIfAborted();
  scene.updateWorldMatrix(true,true);

  const offset=integration?.bridge;
  if (!offset || !scene.getObjectById(world.id) || crest.parent !== world)
    throw Error('Expected the placed integrated pass05 Crest');
  // The host places Crest by translation. This also verifies that road-world
  // X/Z, Julia's +u/+v, and the measured plinth faces have the expected axes.
  const expected=new T.Matrix4().makeTranslation(offset.x,offset.y,offset.z);
  if (!crest.matrixWorld.elements.every((v,i) => Math.abs(v-expected.elements[i])<1e-6))
    throw Error('Crest is outside its final pass05 road frame');

  const terrain=unique(crest,'Terrain'), src=unique(terrain,'Terrain002_2');
  const base=unique(crest,layout.sourceMesh);
  if (!(terrain instanceof T.Group) || !(src instanceof T.Mesh) ||
      src instanceof T.InstancedMesh || src instanceof T.SkinnedMesh ||
      src.name !== 'Terrain002_2' || !src.visible || !src.parent || src.children.length ||
      !(src.material instanceof T.MeshStandardMaterial) || src.material.name !== 'Moss bank.002' ||
      !(base instanceof T.Mesh) || base instanceof T.InstancedMesh || base instanceof T.SkinnedMesh)
    throw Error('Native finish-site ownership differs from the PC pick');

  const boxes=plinthBoxes(base,crest), near=boxes[layout.nearIndex0];
  const ox=(near.min.x+near.max.x)/2, oz=near.max.z;
  const wall=layout.sections[0], end=layout.sections[layout.sections.length-1].aheadM;
  const left=ox+Math.min(...layout.sections.map(s=>s.acrossM))-Math.max(...layout.sections.map(s=>s.inlandM));
  const right=ox+Math.max(...layout.sections.map(s=>s.acrossM))+Math.max(...layout.sections.map(s=>s.roadwardM));
  const halo=layout.gridM+1.6;
  const guards: Guard[]=[];
  function add(name:string,l:number,b:number,r:number,t:number) {
    if (![l,b,r,t].every(Number.isFinite)) throw Error(`Invalid guard on ${name}`);
    if (r>=left-halo && l<=right+halo && t>=oz-.4-halo && b<=oz+end+halo)
      guards.push({name,l,b,r,t});
  }
  for (const [i,b] of boxes.entries()) {
    const {min:a,max:c}=b, name=`plinth ${i}`;
    if (i!==layout.nearIndex0) add(name,a.x,a.z,c.x,c.z);
    else {
      add(name+' left',a.x,a.z,a.x,c.z);
      add(name+' right',c.x,a.z,c.x,c.z);
      add(name+' back',a.x,a.z,c.x,a.z);
    }
  }

  // Determine a conservative vertical interval from native triangles spanning
  // the site. An overhead object can be ignored only if its full bounds clear it.
  let floor=Infinity, ceiling=-Infinity;
  const tri=new T.Box3();
  corners(src,src.matrixWorld,(a,b,c) => {
    tri.setFromPoints([a,b,c]);
    if (tri.max.x<left-halo || tri.min.x>right+halo ||
        tri.max.z<oz-.4-halo || tri.min.z>oz+end+halo) return;
    floor=Math.min(floor,tri.min.y-layout.maxCutM);
    ceiling=Math.max(ceiling,tri.max.y+layout.maxFillM);
  });
  if (!Number.isFinite(floor+ceiling)) throw Error('No native slope at verified plinth');
  const region=new T.Box3(new T.Vector3(left-halo,floor,oz-.4-halo),
                          new T.Vector3(right+halo,ceiling,oz+end+halo));

  // Inspect complete geometry, including merged house/forecourt meshes,
  // road furniture, turnout gravel, and individual fence/crowd instances.
  // Per-triangle boxes avoid treating a whole village as one solid rectangle.
  const matrix=new T.Matrix4(), inst=new T.Matrix4(), broad=new T.Box3();
  scene.traverse(o => {
    if (!(o instanceof T.Mesh) || o===src || o===base) return;
    const g=o.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const bridge=/^Suspension(?:Deck|Cable|Hanger)/.test(o.name);
    const count=o instanceof T.InstancedMesh ? o.count : 1;
    for (let i=0; i<count; i++) {
      matrix.copy(o.matrixWorld);
      if (o instanceof T.InstancedMesh) { o.getMatrixAt(i,inst); matrix.multiply(inst); }
      // Shader displacement is in mesh-local coordinates. Transform its
      // envelope along with the bounds, including for rotated primitives.
      broad.copy(g.boundingBox!);
      if (bridge) broad.expandByVector(new T.Vector3(1.74,1.035,0));
      broad.applyMatrix4(matrix);
      if (!broad.intersectsBox(region)) continue;
      if (bridge) {
        add(o.name,broad.min.x,broad.min.z,broad.max.x,broad.max.z);
        continue;
      }
      if (o instanceof T.SkinnedMesh || Object.keys(g.morphAttributes).length ||
          ('isBatchedMesh' in o && o.isBatchedMesh))
        throw Error(`Unresolved animated or batched volume at site: ${o.name}`);
      corners(o,matrix,(a,b,c) => {
        tri.setFromPoints([a,b,c]);
        if (tri.intersectsBox(region)) add(o.name,tri.min.x,tri.min.z,tri.max.x,tri.max.z);
      });
    }
  });

  // Same local route interval as AP07's facade check. Consecutive samples
  // overlap by the full station step, including the shoulder on the wider side.
  const road:{x:number;z:number;r:number}[]=[];
  const start=stationAtZ(offset.z+1220), stop=stationAtZ(offset.z+1390), step=.5;
  if (!(stop>start) || !Number.isFinite(stop-start)) throw Error('Invalid road interval');
  for (let d=start; d<stop+step; d+=step) {
    const p=sample(Math.min(d,stop));
    const r=Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder+step;
    if (!(r>0) || ![p.x,p.z,r].every(Number.isFinite)) throw Error('Invalid shoulder sample');
    road.push({x:p.x,z:p.z,r});
  }
  function roadDistance(x:number,z:number) {
    let d=Infinity;
    for (const p of road) d=Math.min(d,Math.hypot(x-p.x,z-p.z)-p.r);
    return d;
  }
  function clearanceXZ(x:number,z:number) {
    let d=roadDistance(x,z);
    for (const g of guards) d=Math.min(d,distance(g,x,z));
    return d;
  }

  const ray=new T.Raycaster(), down=new T.Vector3(0,-1,0);
  const rayTop=new T.Box3().setFromObject(terrain).max.y+2;
  function groundY(x:number,z:number) {
    ray.set(new T.Vector3(x,rayTop,z),down);
    const hits=ray.intersectObject(terrain,true), h=hits[0];
    if (!h || h.object!==src || h.face?.materialIndex!==0 ||
        hits.some(k=>k.object!==src && Math.abs(k.point.y-h.point.y)<.001))
      throw Error(`Native Moss bank ownership failed at world XZ ${x}, ${z}`);
    return h.point.y;
  }
  for (const s of layout.sections)
    for (const k of [-1,0,1]) groundY(ox+s.acrossM+k,oz+s.aheadM);

  const started=performance.now(), originalVisible=src.visible;
  const fit=buildFinishSlope(T,{meshes:[src],crestRoot:crest,layout,groundY,clearanceXZ});
  let copy:T.Mesh|undefined, disposed=false;
  function dispose() {
    if (disposed) return;
    disposed=true;
    signal.removeEventListener('abort',dispose);
    copy?.removeFromParent();
    src.visible=originalVisible;
    fit.dispose();
  }
  try {
    const stats={
      source:`${terrain.name}/${src.name}`, material:src.material.name, slot:0,
      firstAcrossM:wall.acrossM, near:layout.nearIndex0, far:layout.farIndex0,
      roadSamples:road.length, guardOwners:[...new Set(guards.map(g=>g.name))],
      wall:fit.wallProbes.map(p=>({...p,roadClearanceM:roadDistance(p.worldXZ[0],p.worldXZ[1])})),
      contactY:fit.contactY, entries:fit.entries.map(e=>e.report),
    };
    signal.throwIfAborted();
    if (fit.status!=='built') {
      console.info('WR_FINISH_SITE',{...stats,status:fit.status,mounted:false});
      dispose();
      return noop;
    }
    if (fit.entries.length!==1 || fit.entries[0].source!==src ||
        fit.wallProbes.length!==3 || !fit.wallProbes.every(p=>p.onBase))
      throw Error('Unexpected replacement or incomplete wall contact');
    const entry=fit.entries[0];
    copy=src.clone(false);
    copy.geometry=entry.geometry;
    copy.name='WP05 finish site | Moss bank visual';

    // Julia changes vertex heights and subdivides original triangles. On any
    // output triangle extending into forbidden plinth interior, require its
    // plane to agree with the original native face. Checking the centroid
    // alone could miss a cut and a fill that cancel one another.
    const normal=new T.Vector3(), plane=new T.Plane(), centre=new T.Vector3();
    const invNormal=new T.Matrix3().getNormalMatrix(src.matrixWorld);
    const seamL=ox+wall.acrossM-wall.inlandM, seamR=ox+wall.acrossM+wall.roadwardM;
    corners(copy,src.matrixWorld,(a,b,c) => {
      tri.setFromPoints([a,b,c]);
      if (!tri.intersectsBox(region)) return;
      const underBase=tri.min.z<oz && tri.max.z>near.min.z &&
                      tri.min.x<near.max.x && tri.max.x>near.min.x;
      const outsideSeam=tri.min.z<oz-.4 || tri.min.x<seamL || tri.max.x>seamR;
      if (!(underBase && outsideSeam) && tri.max.z<=oz+end) return;
      centre.copy(a).add(b).add(c).multiplyScalar(1/3);
      ray.set(new T.Vector3(centre.x,rayTop,centre.z),down);
      const hits=ray.intersectObject(src,false);
      if (!hits.length || !hits.every(h=>{
        if (!h.face) return false;
        normal.copy(h.face.normal).applyNormalMatrix(invNormal);
        plane.setFromNormalAndCoplanarPoint(normal,h.point);
        return [a,b,c].every(p=>Math.abs(plane.distanceToPoint(p))<=.0005);
      })) throw Error('Changed or ambiguous triangle beyond the permitted seam or 18 m tail');
    });

    signal.throwIfAborted();
    copy.raycast=() => {};
    src.parent!.add(copy);
    src.visible=false;
    signal.addEventListener('abort',dispose,{once:true});
    signal.throwIfAborted();
    console.info('WR_FINISH_SITE',{...stats,status:'built',mounted:true,elapsedMs:performance.now()-started});
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
