import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function deerModel(){
 const root=new T.Group(),parts:T.BufferGeometry[]=[],p=new T.Object3D(),c=new T.Color();
 const orb=new T.SphereGeometry(.5,8,5),ear=new T.ConeGeometry(.5,1,6),segment=new T.CapsuleGeometry(.5,.45,2,5);
 let headStart=0;
 const tint=0xc17f43,back=0xa36838,cream=0xe9d8ac,hoof=0x553c2d;
 function style(g:T.BufferGeometry,tint:number){const copy=g.clone().deleteAttribute('uv'),colors=new Float32Array(copy.attributes.position.count*3);c.setHex(tint);for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);copy.setAttribute('color',new T.BufferAttribute(colors,3));return copy;}
 function piece(g:T.BufferGeometry,tint:number,x:number,y:number,z:number,w:number,h:number,l:number,rx=0,rz=0){
  p.position.set(x,y,z);p.rotation.set(rx,0,rz);p.scale.set(w,h,l);p.updateMatrix();
  parts.push(style(g,tint).applyMatrix4(p.matrix));
 }
 // Sika: long muzzle and ears, light throat/rump, and visible summer spots.
 piece(orb,back,0,1.05,-.10,.57,.61,1.48);
 headStart=parts.length;
 piece(orb,tint,0,1.25,.37,.45,.85,.47,.39);
 piece(orb,cream,0,1.30,.51,.30,.51,.20,.26);
 piece(orb,tint,0,1.65,.57,.36,.355,.52,.18);
 piece(orb,cream,0,1.53,.81,.25,.21,.40,.25);
 piece(orb,hoof,0,1.54,.987,.19,.14,.15);

 for(const side of [-1,1]){
  piece(ear,back,side*.206,1.80,.52,.22,.425,.14,.28,-side*.59);
  piece(ear,cream,side*.208,1.806,.557,.132,.343,.10,.27,-side*.59);
  piece(orb,hoof,side*.151,1.688,.696,.059,.071,.064);
 }
 const headPieces=parts.splice(headStart);
 piece(orb,cream,0,1.06,-.74,.41,.40,.27);
 piece(orb,back,0,1.19,-.85,.16,.29,.17,-.55);
 for(const side of [-1,1])for(let i=0;i<5;i++)piece(orb,cream,side*(.265-(i%2)*.016),1.15+(i%2)*.097,-.55+i*.17,.05,.115,.10);
 const body=new T.Mesh(mergeGeometries(parts)!,new T.MeshLambertMaterial({vertexColors:true,alphaHash:true}));root.add(body);
 const head=new T.Mesh(mergeGeometries(headPieces)!.translate(0,-1.08,-.39),body.material);
 head.position.set(0,1.08,.39);root.add(head);
 [...parts,...headPieces].forEach(g=>g.dispose());
 const legs:T.Group[]=[];
 const legMat=new T.MeshLambertMaterial({vertexColors:true,alphaHash:true});
 for(const z of [.365,-.56])for(const side of [-1,1]){
  const pivot=new T.Group();pivot.position.set(side*.181,1.0,z);root.add(pivot);legs.push(pivot);
  const upper=style(segment,tint).scale(.156,.34,.18).translate(0,-.247,0);
  const lower=style(segment,back).scale(.105,.358,.11).translate(0,-.674,-.042);
  const shoe=style(orb,hoof).scale(.11,.135,.21).translate(0,-.922,.024);
  pivot.add(new T.Mesh(mergeGeometries([upper,lower,shoe])!,legMat));
  upper.dispose();lower.dispose();shoe.dispose();
 }
 orb.dispose();ear.dispose();segment.dispose();
 root.name='wild-ridge-sika';root.visible=false;return {root,legs};
}
