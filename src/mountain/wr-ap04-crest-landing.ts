import * as T from 'three';
import {halfForSide,integration,sample,stationAtZ} from './canyon-road';

/** A tiny footway and intermediate gravel landing for the two first visible
 * hillside houses. Not part of the race deck or physical bridge. */
export function mountCrestHamletLanding(crest:T.Object3D){
 const soil=crest.getObjectByName('Terrain');if(!soil||!integration)return;
 crest.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const p=new T.Vector3(),r=new T.Vector3();
 function ground(x:number,z:number){
  ray.ray.origin.copy(crest.localToWorld(p.set(x,530,z)));
  const h=ray.intersectObject(soil!,true)[0];return h?crest.worldToLocal(h.point).y:NaN;
 }
 const a=stationAtZ(integration.bridge.z+1110),b=stationAtZ(integration.bridge.z+1220);
 const road:number[][]=[];
 for(let s=a;s<=b;s+=1.5){const v=sample(s);road.push([v.x,v.z,Math.max(halfForSide(v,-1),halfForSide(v,1))+v.shoulder]);}
 function margin(x:number,z:number){
  crest.localToWorld(r.set(x,0,z));
  return Math.min(...road.map(([a,b,w])=>Math.hypot(r.x-a,r.z-b)-w));
 }
 // Use the downhill fronts of each house. Wrap the mid-level pull-out in
 // an S, since the lower house is approximately a storey per 4m downhill.
 const anchors=[
  [-2.8,1153.2,1.05],[-3.9,1155.9,1.35],[-5.3,1158.0,1.76],
  [-6.3,1160.3,2.75],[-7.6,1163.7,3.00],[-8.6,1166.2,2.42],
  [-9.2,1167.5,1.30],[-10.0,1168.4,1.03],[-11.1,1170.2,.88],
  [-12.2,1172.0,1.10],[-12.8,1174.4,.78],
 ] as const;
 const out:number[]=[],rgb:number[]=[],indices:number[]=[];const c=new T.Color();
 const edgeMarks:T.Vector3[]=[];
 const points=[...anchors.map(x=>new T.Vector3(x[0],x[2],x[1]))];
 const track=new T.CatmullRomCurve3(points,false,'centripetal');
 let prior=-1,segments=0,clear=Infinity;
 for(let i=0;i<=80;i++){
  const t=i/80,pos=track.getPoint(t),y=ground(pos.x,pos.z);
  if(!Number.isFinite(y)||margin(pos.x,pos.z)<7){prior=-1;continue;}
  const tangent=track.getTangent(t),degree=Math.hypot(tangent.x,tangent.z);
  if(degree<.08){prior=-1;continue;}
  const side=[tangent.z/degree,-tangent.x/degree];
  const k=out.length/3,vertices:number[][]=[];
  for(const f of [-1,-.68,0,.68,1]){
   const signed=f*pos.y,x=pos.x+side[0]*signed,z=pos.z+side[1]*signed,height=ground(x,z),gap=margin(x,z);
   if(!Number.isFinite(height)||Math.abs(height-y)>3.5||gap<7)break;
   clear=Math.min(gap,clear);
   const rim=(1-Math.abs(f))*.46;
   vertices.push([x,Math.max(height+.055,T.MathUtils.lerp(height,y,rim)+.055),z]);
  }
  if(vertices.length!==5){prior=-1;continue;}
  for(const [j,v] of vertices.entries()){
   out.push(...v);const shade=j===0||j===4?0x898369:((Math.sin(i*1.48+j*2.11)>0)?0xaca083:0x9c8e72);
   c.setHex(shade);rgb.push(c.r,c.g,c.b);
  }
  if(i>=11&&i<=62&&i%7===0){const e=vertices[0];edgeMarks.push(new T.Vector3(e[0],e[1],e[2]));}
  if(prior>=0)for(let j=0;j<4;j++)indices.push(prior+j,k+j,prior+j+1,prior+j+1,k+j,k+j+1);
  prior=k;segments++;
 }
 if(!indices.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(indices);g.computeVertexNormals();
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
 mesh.name='AP04 | hamlet gravel landing and slope path';crest.add(mesh);
 if(edgeMarks.length>1){
  const box=new T.BoxGeometry(1,1,1),wood=new T.MeshStandardMaterial({color:'#82715b',roughness:.96});
  const stakes=new T.InstancedMesh(box,wood,edgeMarks.length*2-1),pose=new T.Object3D();
  let checked=0;
  for(let i=0;i<edgeMarks.length;i++){
   const a=edgeMarks[i];
   pose.position.copy(a);pose.position.y+=.30;pose.rotation.set(0,0,0);pose.scale.set(.15,.80,.15);pose.updateMatrix();stakes.setMatrixAt(checked++,pose.matrix);
   if(i===0||edgeMarks[i-1].distanceTo(a)>4.4)continue;
   const b=edgeMarks[i-1],target=a.clone().add(new T.Vector3(0,.59,0));
   pose.position.copy(a).lerp(b,.5);pose.position.y+=.59;pose.lookAt(target);
   pose.scale.set(.084,.115,b.distanceTo(a));pose.updateMatrix();stakes.setMatrixAt(checked++,pose.matrix);
  }
  stakes.count=checked;stakes.name='AP04 | short pedestrian timber handrail on steep crest footway';crest.add(stakes);
 }
 return {segments,clear,triangles:indices.length/3};
}
