import {Group,IcosahedronGeometry,Mesh,MeshStandardMaterial} from 'three';
import {deerModel} from './sika';
import type {Encounter} from './encounters';
import {point} from './route';

// Attach root to the owning scene so its normal disposal frees the shared meshes.
// Outside the formation a future site can supply the surveyed bank elevation.
export function encounterView(event:Encounter,bankHeight?:(s:number,x:number)=>number|undefined){
 const root=new Group();
 root.name='ridge-'+event.kind;
 const stone=event.kind==='rockfall'?new Mesh(new IcosahedronGeometry(1,0),
  new MeshStandardMaterial({color:0xa8a18d,flatShading:true,roughness:1})):null;
 const actors=Array.from({length:event.count},(_,i)=>{
  const deer=stone?null:deerModel();
  const model=deer?.root??stone!.clone();
  model.visible=false;
  root.add(model);
  return {model,deer,i};
 });
 function update(){
  for(const {model,deer,i} of actors){
   const p=event.pose(i);
   model.visible=!!p;
   if(!p)continue;
   point(p.s,p.x,0,model.position);
   model.position.y=(bankHeight?.(p.s,p.x)??model.position.y)+p.lift;
   if(deer){
    const walk=(event.age??0)*17+i*.47;
    const q=point(p.s+.1,p.x-event.side);
    model.rotation.set(Math.sin(walk)*.05,Math.atan2(q.x-model.position.x,q.z-model.position.z),p.roll);
    model.scale.setScalar(i?.88:1.04);
    for(let leg=0;leg<4;leg++)deer.legs[leg].rotation.x=Math.sin(walk+(leg===1||leg===2?Math.PI:0))*.8;
   }else{
    model.rotation.set(p.roll*.31,.4*i+p.roll*.07,p.roll*.63);
    if(i===0)model.scale.set(.91,.79,.84);
    else model.scale.set(.92-i*.1,.64-i*.07,.75-i*.07);
   }
  }
 }
 return {root,update};
}
