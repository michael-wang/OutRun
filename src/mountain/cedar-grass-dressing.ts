import * as T from 'three';
import {halfForSide,point,sample,stationAtZ} from './canyon-road';
import {CEDAR_GRASS_BANDS,cedarGrassExtra,cedarGrassInner} from './cedar-grass-shoulder';
type CedarBake=Record<string,{position:number[];index:number[];color:number[]}>;
type WorkSlice=()=>Promise<void>|undefined;
export async function dressCedarGrass(cedar:T.Object3D,bake?:CedarBake,clumps?:Record<string,number[][]>,oliveRim=false,slice?:WorkSlice){
 for(const [start,,,end] of CEDAR_GRASS_BANDS){const pause=slice?.();if(pause)await pause;await dressBand(cedar,start,end,bake?.[String(start)],clumps?.[String(start)],oliveRim,slice);}
}
async function dressBand(cedar:T.Object3D,start:number,end:number,bake?:CedarBake[string],clumps?:number[][],oliveRim=false,slice?:WorkSlice){
 const from=stationAtZ(start),to=stationAtZ(end);
 const stations=Array.from({length:Math.ceil((to-from)/1.1)+1},(_,i)=>from+(to-from)*i/Math.ceil((to-from)/1.1));
 const axis=stations.map(d=>sample(d));
 const v=new T.Vector3(),direction=new T.Vector3();
 const bins=new Map<number,number[]>();
 const idx=(z:number)=>Math.floor(z/14);
 axis.forEach((row,i)=>{const k=idx(row.z),b=bins.get(k);if(b)b.push(i);else bins.set(k,[i]);});
 const scan=new Map<number,number[]>();
 for(const k of bins.keys())for(const i of [k-1,k,k+1])if(!scan.has(i))scan.set(i,[...(bins.get(i-1)??[]),...(bins.get(i)??[]),...(bins.get(i+1)??[])].sort((a,b)=>a-b));
 cedar.updateWorldMatrix(true,true);
 // Move the actual steel bolts/posts, not just the collision threshold.
 const rails:T.Mesh[]=[];
 cedar.traverse(o=>{if(o instanceof T.Mesh&&/^Guardrail(?:posts)?$/i.test(o.name.replace(/[\s_.-]/g,'')))rails.push(o);});
 for(const o of rails){
  const world=o.matrixWorld.clone(),local=world.clone().invert();
  o.geometry=o.geometry.clone();
  const a=o.geometry.getAttribute('position');
  for(let i=0;i<a.count;i++){
   if(slice&&(i&127)===0){const pause=slice();if(pause)await pause;}
   v.fromBufferAttribute(a,i).applyMatrix4(world);
   if(v.z<start-11||v.z>end+11)continue;
   let index=0,best=Infinity;
   for(const j of scan.get(idx(v.z))??[]){
    const c=axis[j];if(Math.abs(v.z-c.z)>14)continue;
    const q=(v.x-c.x)**2+(v.z-c.z)**2;
    if(q<best){best=q;index=j;}
   }
   const c=axis[index];
   const u=-(v.x-c.x)*Math.cos(c.heading)-(v.z-c.z)*Math.sin(c.heading);
   if(!Number.isFinite(best)||u<4||u>13)continue;
   const extra=cedarGrassExtra(c.z,1);
   if(!extra)continue;
   const y=point(stations[index],u+extra)[1]-point(stations[index],u)[1];
   v.addScaledVector(direction.set(-Math.cos(c.heading),0,-Math.sin(c.heading)),extra);v.y+=y;
   v.applyMatrix4(local);a.setXYZ(i,v.x,v.y,v.z);
  }
  a.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();
 }
 const verts:number[]=[],indices:number[]=[],colors:number[]=[];
 const color=new T.Color();
 if(bake){
  for(let i=0;i<bake.position.length;i+=3){v.fromArray(bake.position,i);cedar.worldToLocal(v);verts.push(v.x,v.y,v.z);}
  for(const c of bake.color)colors.push(c);for(const j of bake.index)indices.push(j);
 }else for(let i=0;i<axis.length;i++){
  const row=axis[i],half=halfForSide(row,1),extra=cedarGrassExtra(row.z,1);
  // At both tips taper to the existing apron; never overlay the road paint.
  const vergeStart=cedarGrassInner(row.z);
  const inner=half+vergeStart+(row.shoulder-vergeStart)*(1-Math.min(1,extra/.40));
  const outer=half+row.shoulder+extra;
  const us=[inner,inner+(outer-inner)*.34,inner+(outer-inner)*.68,outer,outer+.56];
  for(let j=0;j<us.length;j++){
   v.set(...point(stations[i],us[j],j===4?-.19:.018));cedar.worldToLocal(v);verts.push(v.x,v.y,v.z);
   const variegate=.025*Math.sin(i*1.77+j*4.3)+.019*Math.sin(i*.39);
   color.setHSL(.22+.012*j,.57+variegate,.36+variegate-j*.013);
   colors.push(color.r,color.g,color.b);
   if(i&&j){const c=i*5+j;indices.push(c-6,c-5,c,c-6,c,c-1);}
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
 const verge=new T.Mesh(g,m);verge.name='Cedar | grass recovery shoulder '+start;cedar.add(verge);
 const blades=new T.BufferGeometry();
 blades.setAttribute('position',new T.Float32BufferAttribute([-.095,0,0,.06,0,0,.14,.29,0,0,0,-.08,0,0,.09,.02,.23,.11,-.04,0,-.03,.09,0,.09,-.18,.16,.16],3));
 blades.computeVertexNormals();
 const grass=new T.InstancedMesh(blades,new T.MeshLambertMaterial({color:0x87964e,side:T.DoubleSide}),clumps?.length??axis.length*2);
 const pose=new T.Object3D(),tone=new T.Color();let n=0;
 if(clumps)for(const [x,y,z,scale,yaw,t] of clumps){
  // Increase silhouette only toward the outside, leaving the worn lane and grounding alone.
  let growth=0;
  if(oliveRim){
   const at=sample(stationAtZ(z));
   const u=-(x-at.x)*Math.cos(at.heading)-(z-at.z)*Math.sin(at.heading);
   const inner=halfForSide(at,1)+cedarGrassInner(z), outer=halfForSide(at,1)+at.shoulder+cedarGrassExtra(z,1);
   const a=T.MathUtils.smoothstep(u,inner+(outer-inner)*.43,inner+(outer-inner)*.91);
   growth=a*(.58+.25*Math.sin(z*.61+yaw)+.17*Math.cos(z*.18));
  }
  pose.position.set(x,y,z);cedar.worldToLocal(pose.position);
  pose.scale.set(scale*(.93+.76*growth),scale*(1+.61*growth),scale*(.93+.73*growth));
  pose.rotation.y=yaw;pose.updateMatrix();grass.setMatrixAt(n,pose.matrix);
  grass.setColorAt(n++,tone.setRGB(.80+.20*t+.37*growth,.88+.14*t+.20*growth,.59+.17*t+.07*growth));
 }else for(let i=0;i<axis.length;i++)for(let k=0;k<2;k++){
  const row=axis[i],extra=cedarGrassExtra(row.z,1);
  if(extra<.20)continue;
  const half=halfForSide(row,1),u=half+.52+(row.shoulder+extra-.55)*(.28+.19*k+.13*Math.sin(i*1.3+k));
  pose.position.set(...point(stations[i],u,.017));cedar.worldToLocal(pose.position);
  const scale=.65+.40*(.5+.5*Math.sin(i*2.93+k));pose.rotation.y=i*1.91+k*2;
  pose.scale.set(scale,scale,scale);pose.updateMatrix();grass.setMatrixAt(n,pose.matrix);
  grass.setColorAt(n++,tone.setRGB(.65+.18*k,.79+.16*Math.sin(i*.87)**2,.62+.17*k));
 }
 grass.count=n;grass.computeBoundingSphere();grass.name='Cedar | low grass tufts '+start;cedar.add(grass);
}
