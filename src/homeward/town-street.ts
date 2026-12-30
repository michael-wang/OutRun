import {DoubleSide,MathUtils,MeshBasicMaterial,type MeshLambertMaterial,type Scene} from 'three';
import {Kit,onRoad,vehicle,type Label} from './kit';
import {arcade} from '../../scripts/homeward/street-art';
import {streetAtlas} from './tiles';
import {model,Surface,type loadWorldData} from './world';
import {laneWidth} from './route';
import {pickupHalf,pickupSpan,pickupX,streetLanes} from './practice-road';
import {approachLeft,arcLength,block,centre,deck,exitU,guideStart,height,origin,parking,radius,routePoint,stop,stopLane,streetHalf,turnStart,worldPoint} from './town-road';

// The D12 links bake contains a stationary red scooter, rider included,
// exactly in the outbound lane. Move that group to the raised apron in
// this session only. Refuse an unfamiliar bake before opening the grid.
export function clearStreet(data:Awaited<ReturnType<typeof loadWorldData>>){
 const parts:{v:Float32Array;i:number}[]=[];
 if(data.packed)for(const v of data.packed.values()){
  for(let i=0;i<v.length;i+=12){
   if(Math.abs(v[i+2]-origin.x-34)>2||Math.abs(v[i+4]-origin.z)>3)continue;
   const {u,v:along}=block(v[i+2],v[i+4]);
   if(Math.abs(u-34)<1&&Math.abs(along+2)<.5&&v[i+3]>7.2&&v[i+3]<9)parts.push({v,i});
  }
 }
 if(parts.length!==16||!parts.some(({v,i})=>v[i+1]===0xb24c46))throw Error('橫街機車位置有變，請重新核對 D12');
 const delta=worldPoint(41,-7.22,deck(41)+.145).sub(worldPoint(34,-2,7.061));
 for(const {v,i} of parts){
  v[i+2]+=delta.x;v[i+3]+=delta.y;v[i+4]+=delta.z;
 }
}

const cream=0xfff2cb,gold=0xffbd43,kerb=0xbcb5a6;
export function paintStop(at:(d:number,x:number,h:number)=>Kit,center:number,half:number,span:number){
 // The strong outer keyline remains legible across both sun and shade.
 // Short strips follow the bank at the same limits as the stop test.
 const yellow=0xffd328,dark=0x392b19;
 for(const side of [-1,1]){
  const x=center+side*half;
  for(let d=-span+1;d<span;d+=2){
   const paint=at(d,x,.042);
   paint.box(dark,0,0,0,.54,.018,2.02);
   paint.box(yellow,0,.016,0,.38,.018,2.02);
   if(Math.abs(d)>span-3)paint.box(cream,-side*.07,.031,0,.55,.016,2);
  }
  const line=at(side*span,center,.043);
  line.box(dark,0,0,0,half*2+.54,.02,.86);
  line.box(yellow,0,.018,0,half*2+.38,.02,.64);
  for(const sign of [-1,1])line.box(cream,sign*(half-.41),.034,0,1.22,.018,.65);
  // Angled arrows at the approach point along the parking lane.
  for(const d of [5,9,17,21]){
   const mark=at(-d,center,.044);
   mark.box(dark,side*.71,0,0,1.98,.019,.62,side*.56);
   mark.box(yellow,side*.71,.016,0,1.81,.019,.47,side*.56);
  }
 }
}

// Reuse the boulevard's arcades as scale markers. Shallow fronts occupy
// only the gaps between the existing blocks and the new pavement.
function frontage(k:Kit,labels:Label[],u:number,side:number,uses:string[],index:number){
 const w=6.6;
 for(const [j,use] of uses.entries()){
  const at=u+j*w,level=deck(at)+.17,i=index+j;
  const a=new Kit(k.write,worldPoint(at,side*11.6,level),origin.h+(side>0?0:Math.PI),l=>labels.push(l));
  const paint=[0xe4c6a5,0xe0ded0,0x90b0a7,0xc68872][i%4],shade=[0x176467,0xad5137,0x356984][i%3];
  const floors=i%3===1?3:2,top=4.1+(floors-1)*3.18,depth=1.63+i%3*.32;
  a.box(paint,0,top*.5-1,-2,w-.02,top+2,4);
  a.box(0x4e5754,0,1.83,0,w-.55,3.63,.12);
  a.box(kerb,0,-.72,1.85,w,1.44,3.82);
  for(const x of [-1,1])a.box(paint,x*(w/2-.29),2,2.93,.5,4,.61);
  a.box(paint,0,3.91,1.56,w,.53,3.61);
  for(let f=1;f<floors;f++){
   const y=5.8+3.18*(f-1);
   a.box(paint,0,y,depth/2,w-.02,3.21,depth);
   a.box(0x395864,0,y,depth,w*.8,1.94,.14);
   a.box(paint,0,y-.79,depth+.58,w-.16,.79,1.12);
   a.box(0x536669,0,y-.28,depth+1.1,w-.18,.12,.12);
  }
  a.box(cream,0,top+.2,-.65,w+.08,.31,6.5);
  if(i%2)a.pole(0xb6b8b1,1,top+1.32,-1.1,1.7,2.2);
  if(use){
   a.box(shade,0,4,3.47,w,1.15,.44);a.sign(use,shade,0,4,3.72,w-.16,1.12);
   const hanging=a.child(side*2.72,5.77,4.12,side*Math.PI/2);
   hanging.box(shade,0,0,0,1.12,3.78,.28);
   for(const t of [-1,1])hanging.sign(use,shade,0,0,t*.16,1.08,3.7,t>0?0:Math.PI);
  }
  // The production arcade also draws the sides of a deep lot. Omit the
  // rear window bars beyond the back of these four-metre infill shells.
  const shallow=new Kit(part=>{if(Math.abs(block(part[2],part[4]).v)<15.6)k.write(part);});
  arcade(shallow,a,w,floors,i%3,i,!!use,false);
  if(i%3===1&&at>79)vehicle(a.child(1.8,deck(at+side*1.8)-level+.13,4.64,.55),'scooter',0x987b65,false);
 }
}

// A translucent rail faces the player along the outside of the turn.
// Its posts, chevrons and collision all sample the same narrowing edge.
// No obstacle is registered with the civilian drivers.
function guides(scene:Scene){
 const glass=new Surface(),ink=new Surface();
 const begin=guideStart-turnStart,end=arcLength+6;
 function p(t:number,y:number){
  const x=t<0?approachLeft(turnStart+t)-centre:-streetHalf;
  const pos=routePoint(t,x);
  pos.y+=y;return pos;
 }
 const band=(surface:Surface,a:number,b:number,y:number,z:number,c:number)=>
  surface.strip(p(a,y),p(a,z),p(b,y),p(b,z),c);
 for(let t=begin;t<end;t++){
  const h=t< -30?.95:1.44;
  band(glass,t,t+1,.09,h,0xf7a126);
  band(ink,t,t+1,.07,.135,gold);
  band(ink,t,t+1,h-.045,h,0xffdf85);
  if(t%4===0)band(ink,t,t+.085,.16,h-.08,0xffdf85);
 }
 // Double arrows sit slightly above the silhouettes of the low delineators.
 for(let t=-32;t<arcLength;t+=7){
  for(const a of [t,t+1.18]){
   for(const dir of [-1,1]){
    const stroke=(z:number,w:number,c:number)=>ink.strip(
     p(a+z,.8+dir*.52),p(a+z+w,.8+dir*.52),p(a+z+.62,.8),p(a+z+.62+w,.8),c);
    stroke(0,.53,0x543d26);stroke(.08,.35,0xffec9f);
   }
  }
 }
 const draw=(surface:Surface,opacity:number)=>{
  const mat=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,transparent:true,opacity,depthWrite:false});
  mat.forceSinglePass=true;
  const mesh=surface.build(mat);
  mesh.renderOrder=opacity<.5?1:2;
  scene.add(mesh);
 };
 draw(glass,.23);draw(ink,.92);
}

export function installStreet(scene:Scene,asphalt:MeshLambertMaterial,practice=false){
 const wet=new Surface(),pavement=new Surface(),uv:number[]=[];
 const p=(u:number,v:number,rise=0)=>worldPoint(u,v,height(u,v)+rise);
 const road=(t:number,x:number,rise=0)=>{
  const pt=routePoint(t,x);pt.y+=rise;return pt;
 };
 function ribbon(a:number,b:number,l:number,r:number,y:number,paint:number){
  pavement.strip(p(a,l,y),p(a,r,y),p(b,l,y),p(b,r,y),paint);
 }
 const at=(u:number)=>arcLength+u-exitU;
 // R0 retains its original two lanes. R1 uses more of the same pavement
 // for a third lane without moving the kerbs or the virtual guide.
 const {stripe,width}=streetLanes(arcLength),line=practice?stripe:laneWidth;
 const rightMark=(t:number)=>MathUtils.lerp(1.88,line,MathUtils.smoothstep(t,-2,16));
 const apron=(t:number)=>MathUtils.smoothstep(t,25,34);
 for(let t=-2;t<at(155);t++){
  const u=exitU+t-arcLength;
  function strip(a:number,b:number,y:number,color:number,paved=false){
   (paved?wet:pavement).strip(road(t,a,y),road(t,b,y),road(t+1,a,y),road(t+1,b,y),color);
   if(paved)uv.push(turnStart+t,a,turnStart+t,b,turnStart+t+1,a,turnStart+t+1,b);
  }
  if(t>=0){
   for(const [l,r,c] of [[-streetHalf,-line,0x666868],[-line,0,0x535960],[0,line,0x535960],[line,streetHalf,0x666868]])
    strip(l,r,.012,c,true);
  }
  if(t>8&&(practice||u<143)&&t%12<4){
   for(const x of practice?[-width/2,width/2]:[0])strip(x-.087,x+.087,.049,0xfff8db);
  }
  if(t>6&&(practice||u<146))strip(-line-.087,-line+.087,.046,0xffb740);
  const a=rightMark(t),b=rightMark(t+1);
  if(practice||u<146)pavement.strip(road(t,a-.087,.046),road(t,a+.087,.046),road(t+1,b-.087,.046),road(t+1,b+.087,.046),0xfffce2);
  // Return the inner kerb to grade where it crosses the cycle path.
  if(t<25||!practice&&u>=147)continue;
  const end=streetHalf+2.36,h=.026+.124*apron(t),j=.026+.124*apron(t+1);
  const slab=(x:number,y:number,lift:number,c:number)=>pavement.strip(
   road(t,x,h+lift),road(t,y,h+lift),road(t+1,x,j+lift),road(t+1,y,j+lift),c);
  slab(streetHalf,end,0,kerb);slab(streetHalf,streetHalf+.23,.016,cream);
  for(const x of [streetHalf,end])pavement.strip(road(t,x,h),road(t,x,-1.32),road(t+1,x,j),road(t+1,x,-1.32),0x928b80);
  if(t<arcLength+9)pavement.strip(road(t,end,h-.06),road(t,end+5,-1.38),road(t+1,end,j-.06),road(t+1,end+5,-1.38),0x88955b);
 }
 // The upper lip meets the original street before the car straightens.
 for(let u=20;u<(practice?exitU+Math.ceil(at(155))-arcLength:147);u++){
  if(u<exitU){
   const lip=(a:number)=>Math.sqrt((radius+streetHalf)**2-(exitU-a)**2)-radius;
   const b=Math.min(exitU,u+1);
   pavement.strip(p(u,lip(u),.007),p(u,streetHalf,.007),p(b,lip(b),.007),p(b,streetHalf,.007),0x666868);
  }
  if(u>=67&&u<77){
   ribbon(u,u+1,streetHalf,8,.01,0x737474);
   for(let j=0;j<3;j++)pavement.strip(p(u,8+j*2,-j*.12),p(u+1,8+j*2,-j*.12),
    p(u,10+j*2,-(j+1)*.12),p(u+1,10+j*2,-(j+1)*.12),0x737474);
   continue;
  }
  ribbon(u,u+1,streetHalf,8.36,.15,kerb);
  ribbon(u,u+1,streetHalf,streetHalf+.23,.17,cream);
  for(const v of [streetHalf,8.36])
   pavement.strip(p(u,v,.16),p(u+1,v,.16),p(u,v,-1.25),p(u+1,v,-1.25),0x918d7d);
 }
 for(let i=-5;i<=5;i++)ribbon(142,145,i-.26,i+.26,.045,cream);
 if(!practice){
  for(let u=parking-12;u<parking+10;u+=4)ribbon(u,u+2,-1,-.87,.048,gold);
  for(const u of [parking-12,parking+10])ribbon(u,u+.16,-5.5,-.87,.049,gold);
 }
 scene.add(wet.build(asphalt,uv),pavement.build());
 guides(scene);
 const labels:Label[]=[];
 scene.add(model(k=>{
  frontage(k,labels,30,1,['早點','','洗衣'],1);
  frontage(k,labels,47,-1,['','五金',''],6);
  frontage(k,labels,80,-1,['米行','','','麵店'],11);
  frontage(k,labels,112,-1,['','文具',''],18);
  frontage(k,labels,102,1,['茶行',''],22);
  if(practice){
   paintStop((d,x,h)=>onRoad(k,stop+d,x,h),pickupX,pickupHalf,pickupSpan);
  }else{
   for(const x of [stopLane-1.92,stopLane+1.92]){
    for(let s=stop-11;s<=stop+11;s+=3)onRoad(k,s,x,.054).box(gold,0,0,0,.15,.022,1.9);
   }
   for(const s of [stop-12,stop+12])onRoad(k,s,stopLane,.055).box(gold,0,0,0,3.92,.022,.18);
  }
  for(const side of [-1,1]){
   for(const u of side>0?[25,61,92,135]:[45,74,128]){
    const pole=new Kit(k.write,p(u,side*7.52,.15),origin.h+Math.PI/2);
    pole.pole(0x617272,0,3.18,0,.17,6.4);
    pole.box(0x617272,side*1.04,6.35,0,2.18,.13,.11);
    pole.box(0xefe0bb,side*2,6.24,0,.83,.17,.4);
    for(let i=0;i<5;i++)pole.pole(i%2?gold:0x353e41,0,.16+i*.24,0,.183,.24);
   }
  }
 }));
 scene.add(streetAtlas(labels,matchMedia('(pointer: coarse)').matches)(labels));
}
