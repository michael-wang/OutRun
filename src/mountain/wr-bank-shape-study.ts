import * as T from 'three';
import {halfForSide,point,sample} from './canyon-road';

// Bare geo probe. Same camera/daylight as AP10, no prop/light/material test
// bundled into it. The sole changed object is a stitched exterior shoulder
// profile entirely on one side and beyond the racing envelope.
const clamp=(f:number)=>Math.min(1,Math.max(0,f));
const sm=(f:number)=>{const x=clamp(f);return x*x*(3-2*x)};
const bounds={from:5728,coreFrom:5785,coreEnd:5938,end:6008};
const longBounds={...bounds};
export function mountWrReachableBankShape(world:T.Group, early=false){
 const src:T.Mesh[]=[];
 world.getObjectByName('Wild Ridge ford')?.traverse(o=>{
  if(o instanceof T.Mesh&&/^(Valley|Worn race track|Graded upper road earthwork)/i.test(o.userData.name??o.name))src.push(o);
 });
 if(!src.length)return;
 world.updateWorldMatrix(true,true);
 const down=new T.Vector3(0,-1,0),origin=new T.Vector3(),ray=new T.Raycaster(),ps:number[]=[],tri:number[]=[];
 const side=-1;
 const bounds=early?{from:5360,coreFrom:5415,coreEnd:5505,end:5590}:longBounds, outer=early?15:24;
 const rowEdges=early?[.87,1.7,2.9,4.6,6.8,8.7,10.8,13.1,outer]:[.72,1.36,2.48,4.39,6.35,8.30,10.3,13.0,15.9,19.0,outer];
 const width=rowEdges.length,steps=Math.ceil((bounds.end-bounds.from)/1.55);
 const toward=[-.34,-.47,-.54,-.61,-.68,-.91,-1.44,-3.0,-5.2,-9.0,-14.5];
 const nativeY=(x:number,y:number,z:number)=>{
  ray.set(origin.set(x,y+25,z),down);ray.far=65;
  return ray.intersectObjects(src,false)[0]?.point.y;
 };
 let supported=0,minOff=Infinity,readableRise=0;
 for(let i=0;i<=steps;i++){
  const d=bounds.from+(bounds.end-bounds.from)*i/steps;
  const p=sample(d),full=sm((d-bounds.from)/(bounds.coreFrom-bounds.from))*sm((bounds.end-d)/(bounds.end-bounds.coreEnd));
  const scallop=.30*Math.sin((d-5800)/16)+.52*Math.sin((d-5810)/36);
  const edge=halfForSide(p,side)+p.shoulder;
  const tie=point(d,-edge-.2)[1];
  for(let j=0;j<width;j++){
   const off=rowEdges[j]+(j===0||j===width-1?0:scallop*Math.sin(Math.PI*j/(width-1))*(.14+j*.15));
   const w=point(d,-edge-off);
   const original=nativeY(w[0],p.y,w[2]);
   const fallback=tie-Math.min(19,off*.58);
   const ground=original??fallback;
   if(original!==undefined)supported++;
   const desired=(early?Math.min(tie-.03,ground+[0,.08,.23,.46,.78,.62,.35,.15,0][j]):tie+toward[j])+.19*Math.sin(d*.055+j*.42)*Math.sin(j/(width-1)*Math.PI);
   const gradeGain=full*sm((off-.62)/2.8)*(1-sm((off-(early?10.2:15.2))/(outer-(early?10.2:15.2))));
   const rise=Math.max(0,desired-ground)*gradeGain;
   const y=ground+rise-.027-(1-full)*.19;
   if(j>3&&j<7)readableRise=Math.max(readableRise,rise);
   ps.push(w[0],y,w[2]);minOff=Math.min(minOff,off);
   if(i&&j){
    const c=i*width+j;tri.push(c-width-1,c-width,c,c-width-1,c,c-1);
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(tri);g.computeVertexNormals();g.computeBoundingSphere();
 const gravel=early?src.find(o=>!Array.isArray(o.material)&&o.material.name==="Gravel")?.material as T.Material|undefined:undefined;
 const material=gravel??new T.MeshStandardMaterial({color:0x8d8975,roughness:1,side:T.DoubleSide});
 const mesh=new T.Mesh(g,material);
 mesh.name='WR form study | left raised micro-terrace, no assets';
 mesh.userData.audit={rows:steps+1,minOff,supported,maxVisibleRise:readableRise};
 world.add(mesh);
}
