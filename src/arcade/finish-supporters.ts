import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';



export type Frame={position:THREE.Vector3;right:THREE.Vector3;tangent:THREE.Vector3};
const groups=[[9,7,-1],[17,8,1],[38,8,-1],[48,9,1],[65,8,-1],[76,7,1]] as const;
const skin=[0xbe875e,0xe1af88,0x986444,0xc89576,0xab795f],hair=[0x282122,0x44332a,0x211f21,0x53423a];
const defaultShirts=[0xa94b3b,0x397d80,0xc29344,0x5b7f9d,0xd0c5af,0x785d75,0x587666];
const trousers=[0x303d4c,0x555358,0x384846,0x5b5442,0x6e645a];
const up=new THREE.Vector3(0,1,0);

export type ExtraSpectator={at:number;x:number;role:'police'|'beach'|'fan';facing?:number;photo?:boolean};
export type CrowdLayout={spectator:(d:number,side:number,i:number)=>number;rail:(d:number,side:number)=>number;
 ground:(x:number,f:Frame,d:number)=>number; shirts?:readonly number[];prefix?:string; extras?:readonly ExtraSpectator[];
 includeStandard?:boolean;railPalette?:(d:number,side:number)=>readonly [post:number,beam:number]|null;};

export function finishCrowdSlots(finish:number,sample:(d:number)=>Frame,layout:CrowdLayout){
 return groups.flatMap(([zone,count,side])=>Array.from({length:count},(_,i)=>{
  const distance=finish+zone+i*1.59+Math.sin(i*2.9+zone)*.31;
  const x=layout.spectator(distance,side,i),frame=sample(distance);
  const p=frame.position.clone().addScaledVector(frame.right,x);p.y=layout.ground(x,frame,distance)+.035;
  return {distance,side,x,p,i,zone,frame};
 }));
}

/** Rounded spectators for the finish reveal. All clothes,
 * faces, shoes, and temporary protective rails share one static draw. */
export function finishSupporters(scene:THREE.Scene,finish:number,sample:(d:number)=>Frame,layout:CrowdLayout){
 const group=new THREE.Group();group.name='finish-supporters';group.visible=false;scene.add(group);
 const sphere=new THREE.SphereGeometry(.5,8,5);
 const capsule=new THREE.CapsuleGeometry(.5,.36,3,6);capsule.scale(1,1/1.36,1);
 const distantCapsule=layout.extras?.length?new THREE.CapsuleGeometry(.5,.36,2,5).scale(1,1/1.36,1):capsule;
 const distantSphere=layout.extras?.length?new THREE.SphereGeometry(.5,6,4):sphere;
 const box=new THREE.BoxGeometry();
 const jacket=new THREE.LatheGeometry([
  new THREE.Vector2(0,-.5),new THREE.Vector2(.43,-.5),new THREE.Vector2(.47,-.28),
  new THREE.Vector2(.51,.23),new THREE.Vector2(.43,.43),new THREE.Vector2(.24,.5),new THREE.Vector2(0,.5),
 ],8);
 const hairCap=new THREE.SphereGeometry(.5,8,5,0,Math.PI*2,0,Math.PI*.58);
 const parts:THREE.BufferGeometry[]=[];
 const part=new THREE.Object3D(),color=new THREE.Color();
 const end=new THREE.Vector3(),mid=new THREE.Vector3(),direction=new THREE.Vector3();
 function put(g:THREE.BufferGeometry,x:number,y:number,z:number,wx:number,wy:number,wz:number,tint:number,base:THREE.Matrix4,rx=0,ry=0,rz=0){
  part.position.set(x,y,z);part.rotation.set(rx,ry,rz);part.scale.set(wx,wy,wz);part.updateMatrix();
  bake(g,part.matrix,base,tint);
 }
 function bake(g:THREE.BufferGeometry,matrix:THREE.Matrix4,base:THREE.Matrix4,tint:number){
  const item=g.clone();item.deleteAttribute('uv');item.applyMatrix4(matrix).applyMatrix4(base);
  const a=new Float32Array(item.getAttribute('position').count*3);color.setHex(tint);
  for(let i=0;i<a.length;i+=3)color.toArray(a,i);
  item.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push(item);
 }
 function link(a:THREE.Vector3,b:THREE.Vector3,w:number,d:number){
  const len=direction.subVectors(b,a).length();part.position.copy(a).lerp(b,.5);
  part.quaternion.setFromUnitVectors(up,direction.multiplyScalar(1/Math.max(.001,len)));
  part.scale.set(w,len,d);part.updateMatrix();
 }
 const slots=[
  ...(layout.includeStandard===false?[]:finishCrowdSlots(finish,sample,layout)).map(s=>({...s,role:'fan',facing:0,backdrop:false,photo:false})),
  ...(layout.extras??[]).map(({at,x,role,facing=0,photo=false},i)=>{
   const distance=finish+at,frame=sample(distance),p=frame.position.clone().addScaledVector(frame.right,x);
   p.y=layout.ground(x,frame,distance)+.037;
   return {distance,x,side:Math.sign(x),p,i,zone:7+Math.floor(at),frame,role,facing,photo,backdrop:role!=='police'};
  })
 ],shirts=layout.shirts??defaultShirts;
 const actors: {base:THREE.Matrix4;style:number;phase:number;shirt:number;skin:number;prop:number;reach:number;photo:boolean}[]=[];
 const anchor=new THREE.Object3D(),id=new THREE.Matrix4();
 for(const s of slots){
  const orb=s.backdrop?distantSphere:sphere, limb=s.backdrop?distantCapsule:capsule;
  const index=actors.length,choice=(n:number)=>THREE.MathUtils.euclideanModulo(s.i*13+s.zone*7,n),style=s.role==='police'?5:s.role==='beach'?6:choice(5);
  const shirt=s.photo?0xb8814d:style===5?0x273d57:style===6?[0xf6cf61,0xe77767,0x61bebb,0xeae1bb][choice(4)]:shirts[choice(shirts.length)];
  const face=skin[choice(skin.length)],coif=hair[choice(hair.length)],pants=style===5?0x253247:style===6?[0x618395,0xe0946f,0xb69a73][choice(3)]:trousers[THREE.MathUtils.euclideanModulo(index*3+s.zone,trousers.length)];
  const stature=.88+.23*(.5+.5*Math.sin(index*5.11+s.zone)),thickness=.90+.16*Math.cos(index*2.31),hue=choice(4);
  // Local +Z faces the road; add varied attention toward the approaching car.
  const yaw=Math.atan2(s.frame.right.x,s.frame.right.z)+(s.side>0?Math.PI:0)+s.side*(.22+.19*Math.sin(index*3.91))+s.facing;
  anchor.position.copy(s.p);anchor.rotation.set(0,yaw,0);anchor.scale.set(stature*thickness,stature,stature);anchor.updateMatrix();const base=anchor.matrix.clone();
  for(const side of [-1,1]){
   const right=side===1,spread=style===3?.147:.119,step=right?.034*Math.sin(index):-.058;
   link(end.set(side*spread,.385,.012+step*.48),mid.set(side*.123,.82,.007),.158,.184);bake(limb,part.matrix,base,pants);
   link(end.set(side*spread,.079,step),mid.set(side*spread,.49,.012+step*.48),.118,.146);bake(limb,part.matrix,base,style===6?face:pants);
   put(orb,side*spread,.058,.057+step,.172,.118,.278,0x24272c,base,0,side*.14);
  }
  put(jacket,0,.808,0,.33,.23,.36,pants,base);
  put(jacket,0,1.077,.004,style===1?.39:.44,.49,.31,shirt,base,-.027);
  put(orb,0,.88,.006,.347,.074,.265,shirt,base);
  put(limb,0,1.325,.013,.109,.163,.109,face,base);
  const collar=color.setHex(shirt).multiplyScalar(.56).getHex();
  put(orb,0,1.294,.080,.187,.042,.116,collar,base);
  if(style===2||style===3){
   put(limb,0,1.08,.144,.017,.38,.018,0xd0c6a9,base);
   put(orb,.103,1.13,.135,.079,.106,.025,collar,base,0,0,-.1);
  }else if(style===0)put(orb,-.109,1.141,.141,.10,.060,.026,0xe5d7bc,base);
  put(orb,0,1.477,.03,.189,.253,.204,face,base,.05);
  for(const side of [-1,1]){
   put(orb,side*.094,1.480,.019,.032,.058,.028,face,base);
   if(!s.backdrop)put(orb,side*.037,1.502,.119,.021,.011,.009,0x362826,base);
  }
  if(!s.backdrop)put(orb,0,1.468,.134,.035,.036,.044,face,base);
  if(!s.backdrop)put(orb,0,1.432,.122,.042,.012,.010,0x96634f,base);
  if(style===5){
   put(hairCap,0,1.526,.016,.232,.205,.241,0x273d57,base);
   put(orb,0,1.541,.104,.209,.036,.205,0x233147,base);
   put(box,-.109,1.165,.158,.076,.052,.018,0xe8be5b,base);
   put(box,.158,1.122,.154,.077,.087,.022,0x25282b,base);
   put(box,0,.846,.009,.363,.058,.305,0x212630,base);
  }else if(hue===0){
   put(hairCap,0,1.504,.024,.21,.25,.236,0x454f5a,base,.03);
   put(orb,0,1.530,.115,.179,.029,.169,0x454f5a,base,-.14);
  }else{
   put(hairCap,0,1.514,.018,.211,.247,.225,coif,base,.055);
   if(hue===1||hue===2)put(limb,0,1.375,-.064,.182,.285,.102,coif,base,.03);
   if(hue===1)put(orb,0,1.488,-.102,.11,.125,.12,coif,base);
  }
  actors.push({base,style,phase:index*1.91+.71*Math.sin(index*3.5),shirt,skin:face,photo:s.photo,prop:s.photo?3:style===0?1:style===3&&index%2===0?2:0,reach:.94+.12*Math.sin(index)});
 }
 // Use physically dry ground beside the people; the inland rail sits just
 // beyond the channel rather than floating over its cut.
 for(const [zone,count,side] of (layout.includeStandard===false?[]:groups)){
  const palette=layout.railPalette?layout.railPalette(finish+zone,side):[0x8f9d9a,0xa9b7b4];
  if(!palette)continue;
  const beam:(d:number,y:number)=>THREE.Vector3=(d,y)=>{
   const f=sample(d),x=layout.rail(d,side);
   const p=f.position.clone().addScaledVector(f.right,x);
   p.y=layout.ground(x,f,d)+y;return p;
  };
  const first=finish+zone-.45,last=finish+zone+(count-1)*1.59+.52;
  for(let i=0;i<4;i++){
   const d=THREE.MathUtils.lerp(first,last,i/3),a=beam(d,0);
   put(box,a.x,a.y+.45,a.z,.078,.92,.078,palette[0],id);
   if(i>0)for(const y of [.47,.81]){
    link(beam(THREE.MathUtils.lerp(first,last,(i-1)/3),y),beam(d,y),.063,.063);bake(box,part.matrix,id,palette[1]);
   }
  }
 }
 const fixedGeometry=mergeGeometries(parts)!;for(const item of parts)item.dispose();
 sphere.dispose();if(distantSphere!==sphere)distantSphere.dispose();jacket.dispose();hairCap.dispose();
 if(distantCapsule!==capsule)capsule.dispose();
 const fixed=new THREE.Mesh(fixedGeometry,new THREE.MeshLambertMaterial({vertexColors:true}));
 fixed.name=(layout.prefix??'coast')+'-spectator-figures-and-rails';
 const arms=new THREE.InstancedMesh(distantCapsule,new THREE.MeshLambertMaterial(),actors.length*8);
 arms.name=(layout.prefix??'coast')+'-spectator-jointed-arms';arms.instanceMatrix.setUsage(THREE.DynamicDrawUsage);arms.frustumCulled=false;
 const propCount=actors.filter(a=>a.prop).length;
 const props=new THREE.InstancedMesh(box,new THREE.MeshLambertMaterial(),propCount);
 props.name=(layout.prefix??'coast')+'-spectator-cheering-props';props.instanceMatrix.setUsage(THREE.DynamicDrawUsage);props.frustumCulled=false;
 group.add(fixed,arms,props);
 const shoulder=new THREE.Vector3(),elbow=new THREE.Vector3(),hand=new THREE.Vector3(),cuff=new THREE.Vector3(),mx=new THREE.Matrix4();
 let tick=-1,lastIntensity=-1;
 group.userData.people=actors.length;group.userData.grounded=slots.map(s=>({distance:s.distance,offset:s.x,foot:s.p.toArray()}));
 return (distance:number,time:number,intensity=1)=>{
  group.visible=distance>=finish-525&&distance<=finish+100;
  if(!group.visible||(tick===Math.floor(time*20)&&lastIntensity===intensity))return;lastIntensity=intensity;
  const paint=tick<0;tick=Math.floor(time*20);
  let j=0,k=0;
  for(const row of actors)for(const side of [-1,1]){
   const w=time*3.4+row.phase,wave=Math.sin(w),lift=Math.sin(w*.67),sign=side===1?1:-1;
   shoulder.set(sign*.181,1.253,.000);
   if(row.photo){
    elbow.set(sign*.275,1.345,.14);
    hand.set(sign*.096,1.53+.012*lift,.33);
   }else if(row.style===5){
    elbow.set(sign*.245,1.097,.077);
    hand.set(sign*(side>0?.20:.285),side>0?1.264:.987,side>0?.204:.094);
   }else if(row.style===6){
    elbow.set(sign*.234,1.095,.044);
    hand.set(sign*(.246+.028*wave),.91+.04*lift,.095+.047*wave);
   }else if(row.style===0&&side>0){elbow.set(.276,1.430,.122);hand.set(.325+.082*wave,1.717+.066*lift,.127+.048*wave);}
   else if(row.style===1){elbow.set(sign*(.283+.027*wave),1.166,.160);hand.set(sign*(.089+.053*wave),1.312+.029*lift,.333);}
   else if(row.style===2){elbow.set(sign*.263,1.448+.040*wave,.102);hand.set(sign*(.323+.08*wave),1.699+.07*lift,.152);}
   else if(row.style===3){elbow.set(sign*.243,1.202,.133);hand.set(sign*.164,1.454+.037*wave,.292);}
   else if(side>0){elbow.set(.298,1.119,.113);hand.set(.340+.05*wave,1.334+.05*lift,.287);}
   else{elbow.set(-.227,1.060,.034);hand.set(-.231,.875+.025*wave,.095);}
   hand.y=elbow.y+(hand.y-elbow.y)*row.reach;
   if(intensity<1&&row.style!==5&&!row.photo){elbow.y=.99+(elbow.y-.99)*intensity;hand.y=.80+(hand.y-.80)*intensity;}
   cuff.copy(shoulder).lerp(elbow,.56);
   const append=(a:THREE.Vector3,b:THREE.Vector3,width:number,depth:number,tint:number)=>{
    link(a,b,width,depth);arms.setMatrixAt(j,mx.multiplyMatrices(row.base,part.matrix));
    if(paint)arms.setColorAt(j,color.setHex(tint));j++;
   };
   append(shoulder,cuff,.145,.143,row.shirt);append(cuff,elbow,.101,.102,row.skin);
   append(elbow,hand,.087,.094,row.skin);
   part.position.copy(hand).lerp(elbow,-.055);part.rotation.set(.24,0,sign*.16);part.scale.set(.092,.113,.070);
   part.updateMatrix();arms.setMatrixAt(j,mx.multiplyMatrices(row.base,part.matrix));
   if(paint)arms.setColorAt(j,color.setHex(row.skin));j++;
   if(side>0&&row.prop){
    part.position.copy(hand);part.position.y+=row.prop===1?.128:row.photo?.025:.055;
    if(row.photo)part.position.x=0;
    part.rotation.set(.02,row.photo?0:.17+wave*.34,row.photo?0:-.18+wave*.31);
    part.scale.set(row.photo?.216:row.prop===1?.241:.085,row.photo?.093:row.prop===1?.172:.151,row.photo?.072:.018);
    part.updateMatrix();props.setMatrixAt(k,mx.multiplyMatrices(row.base,part.matrix));
    if(paint)props.setColorAt(k,color.setHex(row.prop===1?0xe2ae57:0x384557));k++;
   }
  }
  arms.instanceMatrix.needsUpdate=true;props.instanceMatrix.needsUpdate=true;
 };
}
