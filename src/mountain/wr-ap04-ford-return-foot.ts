import * as T from 'three';
import {halfForSide,integration,sample,stationAtZ} from './canyon-road';

/** The visual return-bench foot does not share geometry with either road.
 * This apron is a continuous scree slope across the bank's existing dip
 * where it meets the bench, limited to the outside of both drive surfaces. */
export function dressFordReturnFoot(group:T.Object3D){
 const ford=group.getObjectByName('Wild Ridge ford'),cfg=integration?.ford;
 if(!ford||!cfg)return;
 const bench=ford.getObjectByName('Graded_upper_road_earthwork_-_return_bench');
 const valley=ford.getObjectByName('Valley_right_graded_banks_and_main_road_bed');
 if(!(bench instanceof T.Mesh)||!valley)return;
 ford.updateWorldMatrix(true,true);
 const guards:Array<{x:number;z:number;reach:number}>=[];
 const first=stationAtZ(cfg.z+1430),last=stationAtZ(cfg.z+1530);
 for(let s=first;s<last;s+=.8){
  const p=sample(s);guards.push({x:p.x,z:p.z,reach:Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder});
 }
 const muted=new Map<T.Material,T.Side>();
 function doubleSide(m:T.Object3D){
  m.traverse(o=>{if(o instanceof T.Mesh){
   for(const t of Array.isArray(o.material)?o.material:[o.material]){
    if(!muted.has(t))muted.set(t,t.side);t.side=T.DoubleSide;
   }
  }});
 }
 doubleSide(valley);doubleSide(bench);
 const r=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 function fetch(x:number,z:number,obj:T.Object3D){
  r.ray.origin.set(x+cfg!.x,430,z+cfg!.z);
  const h=r.intersectObject(obj,true)[0];
  return h?h.point.y-cfg!.y:NaN;
 }
 const offsets=[7.5,8.2,9,9.9,10.8,11.9,13.15,14.55,16,17.7,19.4];
 const positions:number[]=[],colors:number[]=[],triangles:number[]=[];
 const tint=new T.Color(),smooth=T.MathUtils.smoothstep;let minClear=Infinity,maxHeight=0,faces=0;
 let previous:Array<number|null>=[];
 for(let i=0;i<=53;i++){
  const z=1451+i*1.12,along=smooth(z,1451,1477)*(1-smooth(z,1497,1510.36));
  const row:Array<number|null>=[];
  for(const [j,x] of offsets.entries()){
   const wx=cfg.x+x,wz=cfg.z+z;
   const separation=Math.min(...guards.map(p=>Math.hypot(wx-p.x,wz-p.z)-p.reach));
   const native=fetch(x,z,valley),source=fetch(x-1.75,z,bench);
   if(!Number.isFinite(native)||separation<1.6){row.push(null);continue;}
   const cross=smooth(x,7.5,9.0)*(1-smooth(x,11.6,19.4));
   const w=along*cross*smooth(separation,1.6,4.5);
   const yGoal=Number.isFinite(source)?source-.20:native;
   const raise=Math.max(0,Math.min(6.8,yGoal-native))*.78*w;
   if(raise<.028&&w<.08){row.push(null);continue;}
   const y=native+Math.max(.027,raise);
   const k=positions.length/3;
   positions.push(x,y,z);row.push(k);minClear=Math.min(separation,minClear);maxHeight=Math.max(raise,maxHeight);
   const grain=.92+.08*Math.sin(z*.38+x*.51)*Math.sin(z*.15-x*1.26);
   tint.setHex(0x817f65).lerp(new T.Color(0x6d7964),.48+Math.abs(j-4)*.06).multiplyScalar(grain);
   colors.push(tint.r,tint.g,tint.b);
   if(j===0||row[j-1]==null||previous[j]==null||previous[j-1]==null)continue;
   triangles.push(previous[j-1]!,row[j-1]!,previous[j]!,row[j-1]!,k,previous[j]!);faces+=2;
  }
  previous=row;
 }
 for(const [m,side] of muted)m.side=side;
 if(!triangles.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(triangles);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98}));
 m.name='AP04 | native-ground Ford embankment scree foot';ford.add(m);
 return {minClear,maxHeight,faces};
}
