import * as T from 'three';
import {Kit,onRoad} from './kit';
import {tower,point} from './route';
import {rim} from './network';
import {returningBoats} from './returning-boats';
import {catchFlags,flagPoles} from './catch-flags';

// Warm enamel faces and a narrow amber reveal over the grey structure.
// The landward face is in shade, so most of the orange is indirect light.
function lacquer(root:Kit){
 const k=onRoad(root,tower);
 function leg(x:number,h:number,u:number,v:number,w:number){
  const height=Math.hypot(u-x,v-h),roll=Math.atan2(x-u,v-h);
  const panel=(c:number,a:number,b:number,z:number,width:number,length:number,depth:number,lit=false)=>{
   k.shape(lit?5:0,c,x+Math.cos(roll)*a-Math.sin(roll)*b,h+Math.sin(roll)*a+Math.cos(roll)*b,z,width,length,depth,0,0,roll);
  };
  panel(0xc52c24,0,height/2,0,w,height+.15,8.69);
  panel(0xd14226,0,height/2,4.35,w-.38,height,.08,true);
  panel(0x9d2022,0,height/2,4.41,w-.98,height,.11,true);
  panel(0x781622,.23,height/2,4.48,w-2.54,height,.07,true);
  for(const t of [-1,1]){
   panel(0xf25324,t*(w/2-.32),height/2,4.49,.49,height,.32);
   panel(t<0?0xffaf55:0xf66537,t*(w/2-.39),height/2,4.67,t<0?.22:.14,height,.065,true);
   panel(0x631e26,t*w/2,height/2,.36,.11,height,5.7);
   panel(0xe84328,t*w/2,height/2,2.94,.19,height,.62);
  }
  for(let b=height-1.5;b>0;b-=7.9){
   panel(0x69202a,0,b,0,w+.23,.32,9.19);
   panel(0xdd4323,0,b+.19,4.62,w+.18,.1,.13,true);
  }
 }
 for(const t of [-1,1]){
  leg(t*27.05,-13,t*25.8,23.6,8.55);
  leg(t*25.8,23.4,0,86.2,8.5);
  const x=t*26.47;
  k.box(0x404059,x,.95,0,11,4.15,12.6);
  k.box(0x7b2923,x,3.14,0,10.7,.53,12.1);
  k.shape(5,0xffca72,x,3.51,0,10.32,.15,11.8);
  for(const h of [6,21.3]){
   k.box(0x532638,x,h,0,10.86,.49,11.18);
   for(const j of [-1,1]){
    k.box(0xff5827,x+j*5.37,h+1,0,.13,.13,11.2);
    k.box(0xff5827,x,h+1,j*5.56,10.86,.13,.13);
    for(let i=-4;i<=4;i+=2){
     k.box(0xff5827,x+i,h+.59,j*5.56,.09,1.04,.09);
     k.box(0xff5827,x+j*5.37,h+.59,i,.09,1.04,.09);
    }
   }
  }
 }
 leg(0,78,0,112,6.05);
 k.box(0x722032,0,112.56,0,7,.49,9.53);
 for(const t of [-1,1]){
  k.shape(5,0xff5130,t*2.47,113.2,3.75,.83,.91,.83);
  k.box(0x6b3942,t*2.47,114.6,-3.4,.13,4.8,.13);
 }
}

function sockets(root:Kit){
 const k=onRoad(root,tower);
 for(const t of [-1,1])for(const dir of [-1,1])for(let i=0;i<16;i++){
  const d=dir*(53+16*i),x=t*21.62;
  const a=k.at(x,1.25,d),b=k.at(t*(11.35-.605*i),59+3.22*i,0);
  const axis=b.sub(a).normalize(),at=(n:number)=>a.clone().addScaledVector(axis,n);
  k.box(0x4a3440,x,.38,d,1.64,.83,3.64);
  k.box(0xe34a2c,x,1.33,d,1.42,1.68,2.52);
  k.beam(0x632534,at(.5),at(5.4),.87);
  k.beam(0xf0512a,at(4.9),at(6.85),.75);
  k.beam(0xffddb0,at(6.78),at(7.25),.81);
  k.shape(5,i%4===0?0xffeb99:0xff7e32,x-t*.74,1.23,d,.13,.23,1.13);
 }
}

// Beacons under the handrail give a low, unbroken sightline into each curve.
function rail(root:Kit,lo:number){
 for(let s=lo;s<Math.min(lo+240,17480);s+=8)for(const t of [-1,1]){
  const at=(u:number,y:number)=>point(u,(rim(u,t)+.065)*t,y);
  const lamp=new Kit(v=>{v[0]=5;root.write(v)});
  lamp.beam(s%24===0?0xffd373:0xe8773d,at(s,.88),at(s+7.89,.88),.078);
  if(s%24===0){
   const k=onRoad(root,s,(rim(s,t)+.16)*t);
   k.box(0x373543,0,.55,0,.36,.69,.64);
   k.shape(5,0xffd785,0,.56,.341,.27,.5,.031);
  }
 }
}

type Model=(draw:(k:Kit)=>void)=>T.Group;
export function strait(scene:T.Scene,model:Model){
 let flags:ReturnType<typeof catchFlags>|undefined;
 type Part={start:number;end:number;draw:(k:Kit)=>void;group?:T.Group};
 const fleet=returningBoats.map(boat=>({
  boat,arrival:0,part:{start:15240,end:17630,draw:boat.draw} as Part
 }));
 const parts:Part[]=[
  {start:14550,end:16900,draw:lacquer},
  {start:15600,end:17170,draw:sockets},
  ...fleet.map(v=>v.part),
  {start:16380,end:17530,draw:flagPoles},
 ];
 for(let s=15520;s<17480;s+=240)parts.push({start:s-620,end:s+330,draw:k=>rail(k,s)});
 let last=-Infinity;
 function stream(s:number,time:number){
  for(const p of parts){
   const visible=s>=p.start&&s<=p.end;
   if(visible&&!p.group){
    p.group=model(p.draw);p.group.name='回帆橋 · 琺瑯鋼構';scene.add(p.group);
    const craft=fleet.find(v=>v.part===p);
    if(craft){
     p.group.name='回帆橋 · 白帆歸航';craft.arrival=time;
     p.group.scale.setScalar(craft.boat.size);
     p.group.rotation.y=-craft.boat.yaw;
    }else if(p.draw===flagPoles){
     flags=catchFlags();p.group.add(flags.mesh);
    }
    // Keep reflection in the existing small puddle target. Main deck casts the shadow.
    for(const m of p.group.children)m.castShadow=false;
   }else if(!visible&&p.group){
    if(p.draw===flagPoles){flags?.dispose();flags=undefined;}
    for(const m of p.group.children)if(m instanceof T.InstancedMesh)m.dispose();
    p.group.removeFromParent();p.group=undefined;
   }
  }
 }
 return (s:number,time=0)=>{
  if(Math.abs(s-last)>=30||time===0){stream(s,time);last=s;}
  flags?.wave(time);
  for(const {part,boat,arrival} of fleet)if(part.group){
   // Slow approach into the bay. Stay in surveyed water even if the player stops.
   const travel=43*Math.tanh(Math.max(0,time-arrival)/34);
   part.group.position.set(boat.x-Math.sin(boat.yaw)*travel,.33*Math.sin(1.8*time+boat.x),boat.z+Math.cos(boat.yaw)*travel);
  }
 };
}
