type WorkSlice=()=>Promise<void>|undefined;
import {wildRidgeLocalQuery} from './wr-local-query';
import {loadGroundHeight,prepareGroundRay} from './wr-load-ground-index';
import * as T from 'three';
import { halfForSide, integration, point, sample, stationAtZ } from './canyon-road';

export const cedarWildlifeZ = () => integration ? integration.regions[3].entryZ + 785 : null;
const enabled = !!integration &&
  (typeof location === 'undefined' || wildRidgeLocalQuery().get('wrPolish') !== '0');
export const ridgePolish = () => enabled;

// Cut only the two baked Cedar roadside rails at the crossing. Driveable
// pavement and the shared shoulder/recovery boundary are not widened here.
export function openWildlifeVerge(cedar: T.Object3D) {
  const z = cedarWildlifeZ();
  if (z === null || !ridgePolish()) return;
  const c = sample(stationAtZ(z));
  const dirX = -Math.sin(c.heading), dirZ = Math.cos(c.heading);
  cedar.updateWorldMatrix(true, true);
  const v = new T.Vector3();
  cedar.traverse(o => {
    if (!(o instanceof T.Mesh) || !/^Guardrail(?:posts)?$/i.test(o.name.replace(/[\s_.]/g, ''))) return;
    const g = o.geometry, positions = g.getAttribute('position'), index = g.getIndex();
    if (!index) return;
    const next: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      let mid = 0;
      for (const id of ids) {
        v.fromBufferAttribute(positions, id).applyMatrix4(o.matrixWorld);
        mid += (v.x - c.x) * dirX + (v.z - c.z) * dirZ;
      }
      if (mid / 3 < -14 || mid / 3 > 12) next.push(...ids);
    }
    if (next.length < index.count) g.setIndex(next);
  });
  const posts = new T.InstancedMesh(new T.BoxGeometry(.12, .64, .14),
    new T.MeshLambertMaterial({color: 0xe1dbbd}), 4);
  const base = new T.Object3D();
  for (const [i, d] of [-18, 16].entries()) for (const [j, s] of [-1, 1].entries()) {
    const at = stationAtZ(z) + d, row = sample(at);
    base.position.set(...point(at, s * (halfForSide(row, s) + row.shoulder + .22), .27));
    // The posts belong to the Cedar scene, which has a local translation.
    cedar.worldToLocal(base.position);
    base.updateMatrix();
    posts.setMatrixAt(i * 2 + j, base.matrix);
  }
  posts.name = 'Wildlife opening markers'; cedar.add(posts);
  const rows:number[]=[],idx:number[]=[];
  for(const side of [-1,1])for(let k=0;k<=13;k++){
    const d=stationAtZ(z)-14+k*2,p=sample(d),u=side*(halfForSide(p,side)+p.shoulder-.15);
    const j=rows.length/3;
    for(const off of [-.26,.16]){
      const v=new T.Vector3(...point(d,u+side*off,.019));
      cedar.worldToLocal(v);rows.push(v.x,v.y,v.z);
    }
    if(k)idx.push(j-2,j,j-1,j-1,j,j+1);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(rows,3));g.setIndex(idx);g.computeVertexNormals();
  const rough=new T.Mesh(g,new T.MeshLambertMaterial({color:0x77725b,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  rough.name='Wildlife verge gravel lip';cedar.add(rough);

}

const terrainName = /^(Terrain|Valley right graded|Valley left graded|Continuous hillside|Shoulders|Worn race track)/i;
export function groundSampler(world: T.Object3D) {
  world.updateWorldMatrix(true, true);
  const meshes: T.Mesh[] = [];
  world.traverse(o => { if (o instanceof T.Mesh && terrainName.test(String(o.userData.name??o.name).replaceAll('_',' '))) meshes.push(o); });
  const ray = new T.Raycaster(), down = new T.Vector3(0,-1,0), at = new T.Vector3();
  return (d: number, u: number) => {
    const p = point(d, u);
    ray.set(at.set(p[0],p[1]+18,p[2]),down); ray.far=44;
    const y = loadGroundHeight(ray,meshes);
    return y === undefined || Math.abs(y-p[1])>7 ? p[1] : y;
  };
}
export type GroundPath = (progress: number) => number;
export function bakeGroundPath(ground: ReturnType<typeof groundSampler>, at: (p: number) => readonly [number, number], from:number,to:number): GroundPath {
  const count=25;
  const values=Array.from({length:count},(_,i)=>{const [d,u]=at(from+(to-from)*i/(count-1));return ground(d,u);});
  return p=>{
    const a=Math.max(0,Math.min(count-1,(p-from)/(to-from)*(count-1))),i=Math.floor(a);
    return values[i]+((values[i+1]??values[i])-values[i])*(a-i);
  };
}

export function groundSamplerSliced(world: T.Object3D,slice:WorkSlice) {
  world.updateWorldMatrix(true, true);
  const meshes: T.Mesh[] = [];
  world.traverse(o => { if (o instanceof T.Mesh && terrainName.test(String(o.userData.name??o.name).replaceAll('_',' '))) meshes.push(o); });
  const ray = new T.Raycaster(), down = new T.Vector3(0,-1,0), at = new T.Vector3();
  return async (d: number, u: number) => {
    const p = point(d, u);
    ray.set(at.set(p[0],p[1]+18,p[2]),down); ray.far=44;
    await prepareGroundRay(ray,meshes,slice);
    const y = loadGroundHeight(ray,meshes);
    return y === undefined || Math.abs(y-p[1])>7 ? p[1] : y;
  };
}
