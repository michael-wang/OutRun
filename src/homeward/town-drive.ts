import {MathUtils,type Vector3} from 'three';
import {stepEasyArcade} from '../arcade/flow-driving';
import {playerHalf,playerProjectedHalfWidth} from '../player-footprint';
import {hit,tick,type Drive} from './drive';
import {meetVehicle} from './vehicle-contact';
import type {Driver} from './road-users';
import {point,sample} from './route';
import {junction} from './town-road';
import {curvature,halfRoad,plan,practicePoint,practiceGround,seam} from './practice-road';
import {practiceTrip} from './practice-trip';
import {practiceTraffic} from './practice-traffic';
import {approachLeft,arcLength,bend,block,boulevard,centre,ground,guideStart,height,limit,mouth,origin,parking,project,radius,routePoint,stop,stopLane,streetHalf,turnStart} from './town-road';

const {sin,cos,abs,atan}=Math;
const {clamp,smoothstep,lerp}=MathUtils;
// The local route is imported before the player selects a chassis.
const bodyZ=()=>playerHalf.z+.11;
const span=(a:number)=>(playerHalf.x+.11)*abs(cos(a))+bodyZ()*abs(sin(a));
type Car={t:number;x:number;u:number;v:number;angle:number;yaw:number};

function rub(d:Drive,dt:number,side:number,relative:number,curving:boolean){
 const m=d.m,into=Math.max(0,side*relative),force=Math.min(1,m.speed*(.012+sin(into))/15);
 d.rubKind='rail';
 if(d.offTime<=0||d.edgeSide!==side){
  const slip=m.rotation;
  hit(d,1-.008-.28*force,{kind:'rail',side,force,glance:1-Math.min(1,into/.2)});
  // Bleed off the drift through the following steps instead of snapping
  // the painted body to the tangent on the first frame of a scrape.
  m.rotation=slip;
 }else{
  const pressure=Math.max(0,side*m.steering);
  // Persistent wall riding costs speed. Steering away releases the drag.
  const outerDrag=side<0 ? .48*(1-smoothstep(m.steering,.1,.7)) : 0;
  const drag=curving ? .52+outerDrag : 0;
  m.speed*=Math.exp(-dt*(.11+.36*pressure+drag+1.4*into));
  d.rub=Math.min(1,m.speed/45)*(.42+.58*pressure);
 }
 d.edgeSide=side;d.offTime=.32;
 return relative-side*Math.min(into,dt*2.8*smoothstep(m.speed,0,3));
}

export function schoolDrive(practice=false,story=false){
 const trip=practice?practiceTrip():undefined,roadPoint=practice?practicePoint:routePoint;
 const residents=practice?practiceTraffic(story):undefined;
 let car:Car|undefined,previous:Car|undefined;
 let previousRotation=0,distance=0,parked=false,done=false;
 function reset(d:Drive){
  previous=car=undefined;distance=0;parked=done=false;
  const atPark=practice&&d.start===junction;
  trip?.reset(atPark);
  residents?.reset(atPark);
  if(atPark){publish(d,story?56:1690,0,0);parked=true;}
  else if(d.s>=turnStart)car=locate(d);
 }
 function locate(d:Drive){
  const p=point(d.s,d.m.lateral),q=block(p.x,p.z);
  return {...q,...project(q.u,q.v),yaw:sample(d.s).h+d.m.heading-origin.h};
 }
 // Only the player sees this limit. The original lanes, their obstacle
 // list and civilian decisions all remain in the through-road frame.
 function taper(d:Drive,dt:number){
  const {s,m}=d;
  if(s<guideStart)return;
  const edge=approachLeft(s),h=atan(approachLeft(s+.5)-approachLeft(s-.5));
  const safe=()=>edge+span(m.heading+m.rotation-h)/cos(h)+.016;
  if(m.lateral>=safe())return;
  m.heading=h+rub(d,dt,-1,m.heading-h,false);
  m.lateral=safe();m.sideSpeed=m.speed*sin(m.heading);
 }
 function publish(d:Drive,t:number,x:number,relative:number){
  const q=practice?plan(t,x):bend(t,x);
  // Inland the mainline station only anchors sky, weather and traffic.
  // The car, wheel contacts, odometer and camera stay in the street frame.
  const p=practice&&t>=seam?{s:junction,x:q.u,h:origin.h}:boulevard(q.u,q.v);
  car={...q,t,x,yaw:q.angle+relative};
  d.s=p.s;d.m.lateral=p.x;d.m.heading=origin.h+car.yaw-p.h;
  d.m.sideSpeed=d.m.speed*sin(d.m.heading);
 }
 function curve(d:Drive,q:Car,dt:number,axis:number,gas:number,brake:number){
  const {m}=d;
  d.previous.s=d.s;d.previous.dt=dt;
  d.cooldown=Math.max(0,d.cooldown-dt);d.rub=Math.max(0,d.rub-6*dt);d.offTime=Math.max(0,d.offTime-dt);
  // The same Easy frame as a regular bend. Both velocity and steering
  // are relative to its tangent. No prescribed lane or steering input.
  const relative=q.yaw-q.angle,rotation=m.rotation;
  m.lateral=q.x;m.heading=relative;
  const k=practice?curvature(q.t):q.t<arcLength?1/radius:0;
  const y=(u:number,v:number)=>practice?practiceGround(q,u,v):height(u,v);
  const slope=y(q.u+.5*sin(q.yaw),q.v+.5*cos(q.yaw))-y(q.u-.5*sin(q.yaw),q.v-.5*cos(q.yaw));
  const ahead=q.t+m.speed*.22;
  const {advance}=stepEasyArcade(m,d.gear,axis,gas,brake,dt,k,practice?curvature(ahead):ahead<arcLength?k:0,slope,0);
  // The wheels can turn at a stop. The car's heading cannot.
  const rolling=smoothstep(m.speed,0,3);
  m.heading=lerp(relative,m.heading,rolling);
  m.rotation=lerp(rotation,m.rotation,rolling);
  const t=q.t+Math.max(0,advance*dt);
  // A step straddling the second tangent has only a partial arc.
  const delta=practice?k*(t-q.t)-(plan(t).angle-q.angle):k*Math.max(0,t-arcLength);
  publish(d,t,m.lateral,m.heading+delta);
  d.elapsed+=dt;d.max=Math.max(d.max,m.speed);
  if(abs(m.rotation)>.09)d.slide+=dt;
 }
 function edgeLimit(q:Car,relative:number,rotation:number){
  const length=bodyZ();
  const outer=q.t<arcLength+length?length*length/(2*(radius+streetHalf))+.02:0;
  const reach=span(relative+rotation)+.012;
  if(practice&&q.t>=seam){
   // Allow both the end of a long coach on a curve and the changing
   // width of a taper. A negative bend has its outer kerb on the right.
   const width=Math.min(halfRoad(q.t-length),halfRoad(q.t+length));
   const k=curvature(q.t)||curvature(q.t-length)||curvature(q.t+length);
   const corner=k*length*length/2;
   return clamp(q.x,-width+reach+Math.max(0,corner),width-reach+Math.min(0,corner));
  }
  return clamp(q.x,-streetHalf+reach+outer,streetHalf-reach);
 }
 function edges(d:Drive,q:Car,dt:number){
  const m=d.m;
  let relative=q.yaw-q.angle;
  // Outer corners of the shell project a little farther on a circle.
  const side=Math.sign(q.x-edgeLimit(q,relative,m.rotation));
  if(!side){car=q;return;}
  relative=rub(d,dt,side,relative,practice?!!curvature(q.t):q.t<arcLength);
  publish(d,q.t,edgeLimit(q,relative,m.rotation),relative);
 }
 // A side swipe on the bend cannot point the car back down the boulevard.
 // Keep the normal impact and civilian response, resolve the separation
 // with the actual heading and yield if there is no room beside the rail.
 function contact(d:Drive,a:Driver&{touchingPlayer:boolean},type:Parameters<typeof meetVehicle>[2]){
  const {halfX,halfZ,previousS,vx}=a;
  const {m}=d,{lateral,heading,rotation}=m;
  const face=meetVehicle(d,a,type,halfX,halfZ,previousS,vx);
  if(!face||d.s<turnStart)return face;
  const kick=1.2*d.previous.dt;
  m.heading=clamp(m.heading,heading-kick,heading+kick);
  m.rotation=clamp(m.rotation,rotation-kick,rotation+kick);
  m.sideSpeed=m.speed*sin(m.heading);
  if(face==='side'&&halfX>=1){
   const dir=Math.sign(a.x-lateral)||1;
   m.lateral=a.x-dir*(halfX+playerProjectedHalfWidth(m.heading+m.rotation)+.012);
   const q=locate(d);
   if(previous&&q.x!==edgeLimit(q,q.yaw-q.angle,m.rotation)){
    m.speed=Math.min(m.speed,a.speed*.42)*Math.exp(-12*d.previous.dt);
    m.rotation=previousRotation;
    publish(d,previous.t,previous.x,previous.yaw-previous.angle);
    car=previous;
    // Don't let a deflected bus return to its lane through a stopped car.
    const space=halfX+playerProjectedHalfWidth(m.heading+m.rotation)+.012;
    const push=dir*Math.max(0,space-dir*(a.x-m.lateral));
    if(push){a.offset+=push;a.x+=push;a.steer=dir*Math.max(0,dir*a.steer);}
   }
  }
  return face;
 }
 function localPosition(){
  return practice&&car&&car.t>=seam?practicePoint(car.t,car.x):undefined;
 }
 function streetGround(x:number,z:number,s:number){
  if(!car||car.t<seam-6)return ground(x,z,s);
  const p=block(x,z);return practiceGround(car,p.u,p.v);
 }
 function position(d:Drive){
  const p=localPosition()??point(d.s,d.m.lateral);
  p.y=streetGround(p.x,p.z,d.s);
  return p;
 }
 function streetStep(d:Drive,q:Car,dt:number){
  if(!residents)return;
  const m=d.m,previousS=d.previous.s,heading=q.yaw-q.angle;
  // Use continuous street distance for the shared traffic/impact rules.
  // Never feed this distance to the coastal checkpoint or map systems.
  d.previous.s=previous?.t??q.t;d.s=q.t;
  m.lateral=q.x;m.heading=heading;m.sideSpeed=m.speed*sin(heading);
  residents.step(d,dt);
  residents.chase.step(d.elapsed,dt,d.s,m.lateral,m.heading+m.rotation,m.speed);
  d.previous.s=previousS;
  publish(d,d.s,m.lateral,clamp(m.heading,heading-1.2*dt,heading+1.2*dt));
  if(car!.x!==q.x||car!.yaw!==q.yaw)edges(d,car!,dt);
 }
 function step(d:Drive,dt:number,axis:number,gas:number,brake:number,traffic?:(d:Drive,dt:number)=>void){
  const before=position(d);
  if(trip?.dwelling()){gas=0;brake=1;}
  previous=car;previousRotation=d.m.rotation;
  if(car){
   curve(d,car,dt,axis,gas,brake);
   edges(d,car,dt);
  }else if(trip?.dwelling()){
   // The school's main-road steering normally recentres as speed decays.
   // Keep a parked door still while the coastal traffic clock advances.
   const {lateral,heading,rotation}=d.m;
   tick(d,dt,0,0,1);
   Object.assign(d.m,{lateral,heading,rotation,sideSpeed:0,speed:0});
  }else tick(d,dt,axis,gas,brake);
  const {s,m}=d,{lateral,heading}=m;
  // A real vehicle can still clip us while we are leaving the boulevard.
  // Reproject its correction before checking the player-only boundary.
  traffic?.(d,dt);
  if(d.s<turnStart){
   taper(d,dt);
   if(abs(d.s-stop)<=12&&abs(m.lateral-stopLane)<=2&&m.speed<.35)parked=true;
  }else{
   if(!car||car!==previous&&(s!==d.s||lateral!==m.lateral||heading!==m.heading))edges(d,locate(d),dt);
   const q=car!;
   if(residents)streetStep(d,q,dt);
   if(!trip&&(q.u>=limit||q.u>=parking-10&&m.speed===0))done=true;
  }
  if(trip){
   trip.step(d,dt,car);parked=trip.pickedUp;done=trip.finished;
  }
  const travel=before.distanceTo(position(d));distance+=travel;
  return travel;
 }

 // Keep the production chase rig. Shorten the arc sampled for the aim,
 // not the viewing range, so the eye sees the entry before the exit.
 function chase(d:Drive){
  const {s,m}=d;
  if(!car&&s<=turnStart-55)return;
  const t=car?.t??s-turnStart;
  const blend=smoothstep(t,-55,-5);
  const turn=smoothstep(t,-20,8)*(1-smoothstep(t,arcLength,arcLength+26));
  const lateral=car?.x??m.lateral-centre*blend;
  const heading=car?car.yaw-car.angle:m.heading;
  const road=(at:number,x:number,out:Vector3)=>{
   const delta=at-s,shift=x-centre*(1-blend);
   const target=roadPoint(t+(delta<0?delta*(1+.18*turn):delta),shift,out);
   if(delta>0&&(t<arcLength||practice)){
    const look=practice?.35:.28,near=roadPoint(t+delta*look,shift),here=roadPoint(t,shift);
    target.x=here.x+(near.x-here.x)/look;
    target.z=here.z+(near.z-here.z)/look;
   }
   if(delta>0)target.y-=1.6*turn;
   if(blend<1)target.lerp(point(at,shift+centre),1-blend);
   return target;
  };
  return {road,heading,lateral};
 }
 return {step,reset,chase,ground:practice?streetGround:ground,contact,localPosition,trip,residents,
  get streetCar(){return car;},
  get finished(){return done;},
  get inStreet(){return !!car&&car.t>=arcLength;},
  get atKerb(){return done&&!!car&&car.u<=parking+10&&car.x>=1;},
  get parked(){return parked;},
  get intoStreet(){return car?Math.max(0,car.u-mouth):0;},
  inspect:()=>({distance,parked,done,car:car&&{...car},trip:trip?.read()}),
 };
}
