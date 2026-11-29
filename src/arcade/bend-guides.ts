import * as T from 'three';

export interface MarkedBend {entry:number; right:boolean; length:number}
type GroundPoint=(station:number, outside:number)=>T.Vector3;
const offsets=[-24,-3,19,43] as const;
export const guideLead=195;

/** Four boards share a sight window, so another leg cannot reveal a later bend.
 * Outside is positive to the driver's right on both adapters. */
export function bendGuides(scene:T.Scene,bends:MarkedBend[],point:GroundPoint) {
 const shape=new T.PlaneGeometry(2.9,3.25);
 function face(right:boolean){
  const c=document.createElement('canvas');c.width=128;c.height=144;
  const ink=c.getContext('2d')!;
  ink.fillStyle='#8b8f90';ink.fillRect(61,69,6,75);
  ink.fillStyle='#fff3df';ink.fillRect(0,0,128,77);
  ink.fillStyle='#bd251e';ink.fillRect(3,3,122,71);
  ink.save();if(!right){ink.translate(128,0);ink.scale(-1,1);}
  ink.fillStyle='#fff7ec';ink.beginPath();ink.moveTo(34,10);ink.lineTo(64,10);
  ink.lineTo(96,38);ink.lineTo(64,67);ink.lineTo(34,67);ink.lineTo(65,38);ink.closePath();ink.fill();ink.restore();
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;
 }
 const textures=[face(false),face(true)],root=new T.Group();root.name='approach-bend-guides';scene.add(root);
 const clusters=bends.map(b=>{
  const side=b.right?-1:1;
  const material=new T.MeshBasicMaterial({map:textures[Number(b.right)],transparent:true,alphaTest:.04,depthWrite:true,toneMapped:false});
  const batch=new T.InstancedMesh(shape,material,offsets.length);batch.name='bend-guides-'+Math.round(b.entry);
  offsets.forEach((offset,i)=>{
   const at=b.entry+(offset>0?Math.min(offset,b.length*offset/60):offset),base=point(at,side);
   const eye=point(Math.max(0,at-46),0),board=new T.Object3D();
   board.position.copy(base);board.position.y+=1.625;
   board.lookAt(eye.x,board.position.y,eye.z);board.updateMatrix();batch.setMatrixAt(i,board.matrix);
  });
  batch.computeBoundingSphere();batch.visible=false;root.add(batch);return {entry:b.entry,batch};
 });
 return {
  update(station:number){for(const {entry,batch} of clusters){
   const lead=entry-station;
   batch.visible=lead<guideLead&&lead> -70;
   if(batch.visible)batch.material.opacity=T.MathUtils.smoothstep(guideLead-lead,0,20)*T.MathUtils.smoothstep(lead,-70,-52);
  }},
  inspect:()=>clusters.filter(c=>c.batch.visible).map(c=>({entry:c.entry,opacity:c.batch.material.opacity,count:c.batch.count})),
  dispose(){root.removeFromParent();shape.dispose();textures.forEach(t=>t.dispose());for(const {batch} of clusters){batch.material.dispose();batch.dispose();}}
 };
}
