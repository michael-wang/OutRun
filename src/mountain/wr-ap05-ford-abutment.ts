import * as T from 'three';
import {halfForSide,highwayCenter,integration,sample,stationAtZ} from './canyon-road';

/** Exposed aftermath of the old highway: a battered rock abutment runs from
 * the real bench shoulder down to a wider scree toe. Not a collision mesh. */
export function mountFordReturnAbutment(group:T.Object3D,toeJoin=false){
 const stage=group.getObjectByName('Wild Ridge ford'),ford=integration?.ford;
 if(!stage||!ford)return;
 const bench=stage.getObjectByName('Graded_upper_road_earthwork_-_return_bench');
 const ground=stage.getObjectByName('Valley_right_graded_banks_and_main_road_bed');
 if(!(bench instanceof T.Mesh)||!ground)return;
 const src=bench,soil=ground,cfg=ford;
 group.updateWorldMatrix(true,true);
 const rays=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0)),sides=new Map<T.Material,T.Side>();
 for(const o of [src,soil])o.traverse(v=>{if(v instanceof T.Mesh)for(const s of Array.isArray(v.material)?v.material:[v.material]){
  if(!sides.has(s))sides.set(s,s.side);s.side=T.DoubleSide;
 }});
 function y(x:number,z:number,obj:T.Object3D){
  rays.ray.origin.set(x+cfg.x,430,z+cfg.z);
  const hit=rays.intersectObject(obj,true)[0];return hit?hit.point.y-cfg.y:NaN;
 }
 const road:Array<[number,number,number]>=[],minS=stationAtZ(cfg.z+1441),maxS=stationAtZ(cfg.z+1532);
 for(let s=minS;s<=maxS;s+=.85){const p=sample(s);road.push([p.x,p.z,Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder]);}
 function clear(x:number,z:number){
  const wx=x+cfg.x,wz=z+cfg.z;
  const groundRoad=Math.min(...road.map(([x,z,w])=>Math.hypot(x-wx,z-wz)-w));
  let upper=Infinity;
  for(let i=-12;i<=12;i++)upper=Math.min(upper,Math.hypot(wx-highwayCenter(wz+i).x,i));
  return {groundRoad,upper};
 }
 const f=[0,.12,.29,.51,.76,1.0],position:number[]=[],color:number[]=[],index:number[]=[];
 const c=new T.Color(),stone=new T.Color(0x8b877c),scree=new T.Color(0x777b68);let last=-1,rows=0;
 let minLow=Infinity,minHigh=Infinity,maxBody=0,minDeck=Infinity;
 for(let i=0;i<=46;i++){
  const z=1462+i*(toeJoin?1.32:1.075);
  const blend=T.MathUtils.smoothstep(z,1462,1478)*(1-T.MathUtils.smoothstep(z,toeJoin?1509:1502,toeJoin?1522:1511.5));
  if(blend<.033){last=-1;continue;}
  let inner=NaN,crown=NaN;
  for(let x=toeJoin?4.85:6.15;x<=10.5;x+=.40){
   const d=clear(x,z),v=y(x,z,src);
   if(d.upper>=(toeJoin?6.25:8.65)&&d.groundRoad>2.8&&Number.isFinite(v)){inner=x;crown=v;break;}
  }
  if(!Number.isFinite(inner)){last=-1;continue;}
  let outer=inner+6.7*blend+.66+.72*Math.sin(z*.18);
  while(outer>inner+.55&&clear(outer,z).groundRoad<2.65)outer-=.30;
  if(outer<inner+.55){last=-1;continue;}
  const base=y(outer,z,soil),under=y(inner,z,soil);
  if(toeJoin)crown=Math.min(crown,highwayCenter(z+cfg.z).y-cfg.y-2.9);
  if(!Number.isFinite(base)||!Number.isFinite(under)||crown-under<.65){last=-1;continue;}
  const points:Array<[number,number,number]>=[];const rowMin=[Infinity,Infinity];
  for(const t of f){
   const offset=(Math.sin(z*.36+t*7.83)*.23+Math.sin(z*.12-t*3.92)*.26)*Math.sin(t*Math.PI)*blend;
   const x=T.MathUtils.lerp(inner,outer,t)+offset,g=y(x,z,soil),c0=clear(x,z);
   if(!Number.isFinite(g)||c0.upper<(toeJoin?6.20:8.4)||c0.groundRoad<1.80)break;
   const head=T.MathUtils.lerp(under,crown-.13,blend);
   const profile=base+(head-base)*(1-t)**1.65;
   const h=t===1?base-.13:Math.max(g-.04,profile+.41*offset);
   const deck=highwayCenter(z+cfg.z).y-cfg.y;
   const mixed=toeJoin?Math.min(h,deck-2.65):h;
   minDeck=Math.min(minDeck,deck-mixed);
   points.push([x,mixed,z]);rowMin[0]=Math.min(rowMin[0],c0.groundRoad);rowMin[1]=Math.min(rowMin[1],c0.upper);
  }
  if(points.length!==f.length){last=-1;continue;}
  const start=position.length/3;
  for(const [j,p] of points.entries()){
   position.push(...p);const tone=.93+.09*Math.sin(i*.81+j*1.76)**2;
   c.copy(stone).lerp(scree,f[j]*.91).multiplyScalar(tone);color.push(c.r,c.g,c.b);
  }
  minLow=Math.min(minLow,rowMin[0]);minHigh=Math.min(minHigh,rowMin[1]);maxBody=Math.max(maxBody,points[0][1]-points.at(-1)![1]);rows++;
  if(last>=0)for(let k=1;k<f.length;k++)index.push(last+k-1,start+k-1,start+k,last+k-1,start+k,last+k);
  last=start;
 }
 for(const [m,previous] of sides)m.side=previous;
 if(!index.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals();
 const abutment=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98}));
 abutment.name='AP05 | native Ford rock abutment under upper bypass';stage.add(abutment);
 return {rows,triangles:index.length/3,minLow,minHigh,maxBody,minDeck};
}
