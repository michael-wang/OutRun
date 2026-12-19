import {bumperSlide} from '../civilian-driving';
import {playerHalf} from '../player-footprint';
import {serviceType,fleetModels} from '../arcade/civilian-fleet';
import {RaceTrafficWorld} from '../race-traffic-world';
import {plannedTrafficLane, nearestTrafficLane} from '../traffic-flow';
import {sweptContact,sweptVehicleContact} from '../traffic-impact';
import {civilianContact,trafficVehicleContactResponse,movingVehicleSeverity} from '../arcade-contact';
import {bend,edge,drivableEdge,laneWidth,length as finish} from './route.mjs';

export const incidents=[
 {distance:1618,side:1,yaw:-.13,body:'hatch'},
 {distance:4040,side:-1,yaw:.16,body:'dropside'},
];
// Short groups on the early boulevards, with passing room between them. Metres ahead at race start.
const leads=[85,182,279,347,437,529,624,709,814,912,1022,1145,1250,1372,1486,1588,1690,1800,1935,2060,2188,2298,2430,2575,2720,2850,3010,3180,3350,3510,3730,3950,4210,4490,4780,5075,5390,5690,6010,6330];

export const cityVehicleSize=type=>fleetModels[type===2?8:type===3?9:0];
const finishes=finish+580;
export const civilianCount=leads.length;
export const rivalStart=civilianCount+incidents.length;
const playerID=100, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const baseLanes=[-2,-1,1,2].map(n=>Math.sign(n)*(Math.abs(n)-.5)*laneWidth);
export function cityLanesAt(d){
 const lanes=baseLanes.filter(x=>Math.abs(x)+1.25<=edge(d,Math.sign(x)));
 for(const side of [-1,1])if(edge(d,side)>=13.28)lanes.push(side*12);
 return lanes.sort((a,b)=>a-b);
}
function jitter(seed,i){let x=Math.imul(seed^(i*193+17),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;}
function entryRecipes(seed,entry){
 // Bookmarks stage the same pack relative to the driver. Incident locations are course landmarks.
 const cars=leads.map((lead,id)=>({id,type:serviceType(id)??0,distance:entry+lead+Math.round(35*jitter(seed,id)),
  speed:serviceType(id)===3?53:serviceType(id)===2?24:27+Math.round(10*jitter(seed^924,id)),group:id>>1,member:id%2}));
 for(const [i,stop] of incidents.entries())cars.push({id:civilianCount+i,type:0,distance:stop.distance,speed:0,group:40+i,
  stationary:true,stopYaw:stop.yaw,stopSide:stop.side,incidentId:i+1});
 for(let i=0;i<2;i++)cars.push({id:rivalStart+i,racer:true,type:1,distance:entry+(i?164:22),speed:50+i*2,group:50+i});
 return cars;
}
// The City's pinching lanes are asymmetric. Supply their real centres to the existing
// road-space traffic director, which owns following, passing, sweeps and moving wrecks.
export class CityTraffic {
 constructor(seed=5390,entry=0,contactPose){
  this.contactPose=contactPose;
  this.time=0;this.contacts=[];this.passIds=new Set();this.latched=new Map();
  const recipes=entryRecipes(seed,entry);
  this.world=new RaceTrafficWorld(recipes,seed,finishes,()=>14.4,
   cityVehicleSize,true,false,cityLanesAt);
  this.world.externalPairContacts=true;
  this.actors=this.world.cars;
  this.before=this.actors.map(()=>({x:0,d:0,speed:0}));
  this.finishedRivals=new Map();
  for(const c of this.actors){
   const lanes=cityLanesAt(c.distance);
   if(c.id>=rivalStart)c.driverStyle=c.id===rivalStart?'normal':'dangerous';
   const index=c.stationary?(c.stopSide>0?lanes.length-1:0):
    c.id>=rivalStart?(c.id===rivalStart?1:lanes.length-1):plannedTrafficLane(seed,c.group,c.member,lanes.length*1.75);
   const chosen=c.type===2?0:c.type===3?lanes.length-2:Math.min(index,lanes.length-1);
   c.lateral=c.targetLateral=lanes[chosen];
   if(!c.stationary&&c.id<rivalStart){
    const nearby=incidents.find(stop=>Math.abs(stop.distance-c.distance)<95);
    if(nearby&&Math.sign(c.lateral)===nearby.side)c.lateral=c.targetLateral=lanes[nearestTrafficLane(-c.lateral,lanes)];
   }
  }
 }
 snapshot(){
  return {world:this.world.snapshot(),contacts:this.contacts.map(e=>({...e})),
   passIds:[...this.passIds],latched:[...this.latched],finishedRivals:[...this.finishedRivals]};
 }
 restore(saved){
  const cars=saved?.world?.cars;
  const ids=(rows,min,max)=>Array.isArray(rows)&&rows.length<=max-min&&rows.every(id=>Number.isInteger(id)&&id>=min&&id<max)&&new Set(rows).size===rows.length;
  const times=(rows,valid,max)=>Array.isArray(rows)&&rows.length<=max&&rows.every(row=>Array.isArray(row)&&row.length===2&&valid(row[0])&&Number.isFinite(row[1])&&row[1]>=0&&row[1]<=saved.world.time)&&new Set(rows.map(row=>row[0])).size===rows.length;
  if(!Array.isArray(cars)||cars.length!==this.actors.length||cars.some((c,id)=>!c||c.id!==id||c.type!==this.actors[id].type||
    (c.stationary!==this.actors[id].stationary&&!(id<civilianCount&&c.stationary===true&&Number.isFinite(c.crashedAt)&&c.speed===0))||!['safe','normal','dangerous'].includes(c.driverStyle)||
    !['distance','speed','cruiseSpeed','targetSpeed','lateral','targetLateral','width','length','sideVelocity','blockedFor','reverseLeft','escapeUntil','escapeCooldown','indicateUntil','laneChangeUntil','laneChanges','escapeCount'].every(key=>Number.isFinite(c[key]))||
    c.width<=0||c.length<=0||typeof c.finished!=='boolean'||
    c.incidentMotion&&!['forward','side','spin','hits','lastAt'].every(k=>Number.isFinite(c.incidentMotion[k])))||
    !ids(saved.passIds,0,civilianCount)||!Array.isArray(saved.contacts)||saved.contacts.length>80||
    saved.contacts.some(row=>!row||typeof row!=='object'||Array.isArray(row))||
    !times(saved.latched,id=>Number.isInteger(id)&&id>=0&&id<playerID*128+cars.length,3000)||
    !times(saved.finishedRivals,id=>Number.isInteger(id)&&id>=rivalStart&&id<cars.length,2)){
   throw Error('Invalid City traffic checkpoint');
  }
  // A stopped flag is omitted in JSON for moving traffic; apply the saved
  // snapshot to the existing array so all render/collider references agree.
  this.world.restore(saved.world);
  this.time=saved.world.time;
  this.contacts=saved.contacts.map(e=>({...e}));
  this.passIds=new Set(saved.passIds);
  this.latched=new Map(saved.latched);
  this.finishedRivals=new Map(saved.finishedRivals);
 }
 step(dt,p,props){
  if(!(dt>0))return;
  this.time+=dt;this.dt=dt;
  for(const c of this.actors){
   const was=this.before[c.id];was.x=c.lateral;was.d=c.distance;was.speed=c.speed;
   if(c.finished||c.stationary)continue;
   // Leave a disappearing lane before the curb cuts it off. Never add a lane just because a fork is visible.
   const ahead=c.distance+Math.min(95,c.speed*1.65),lo=-edge(ahead,-1)+1.4,hi=edge(ahead,1)-1.4;
   if(c.targetLateral<lo||c.targetLateral>hi){
    const lanes=cityLanesAt(ahead);c.targetLateral=lanes[nearestTrafficLane(c.lateral,lanes)];
   }
   if(c.id>=rivalStart){
    let wanted=78.5+(c.id-rivalStart)*2.1;
    for(let off=0;off<=96;off+=16){
     const curvature=Math.abs(bend(c.distance+off));
     // Grip on sweepers; some rear slip is available to racers on tighter bends.
     const cornerGrip=19.7+4.5*Math.min(1,curvature*95);
     wanted=Math.min(wanted,Math.sqrt(cornerGrip/Math.max(.00012,curvature)+34*off));
    }
    // Accelerate only into clear road. The traffic director owns headway and safe lane changes.
    const openTarget=Math.min(wanted,c.targetSpeed);
    if(openTarget>c.speed)c.speed+=Math.min(openTarget-c.speed,4.1*dt);
    c.cruiseSpeed=wanted;
   }
  }
  const user={id:playerID,distance:p.d,lateral:p.x,speed:p.speed,width:p.width??2*playerHalf.x,length:p.length??2*playerHalf.z};
  this.world.advance(this.time,[],user,props);
  let impact;
  for(const c of this.actors){
   if(c.finished)continue;
   c.lateral=clamp(c.lateral,-edge(c.distance,-1)+c.width/2,edge(c.distance,1)-c.width/2);
   const was=this.before[c.id];
   if(c.id<rivalStart&&!c.stationary&&was.d>=p.oldD&&c.distance<p.d)this.passIds.add(c.id);
   if(c.id>=rivalStart&&c.distance>=finish&&!this.finishedRivals.has(c.id))this.finishedRivals.set(c.id,this.time);
   if(Math.abs(c.distance-p.d)>10&&Math.abs(was.d-p.oldD)>10&&!this.latched.has(playerID*128+c.id))continue;
   const e=this.resolve(p,c);if(e)impact=e;
  }
  // The director prevents ordinary rear-end pileups. Resolve exceptional swept
  // side contacts (e.g. an impulse into a changing lane) for every AI pair too.
  for(let i=0;i<this.actors.length;i++){
   const a=this.actors[i];if(a.finished||a.incidentId!==undefined)continue;
   for(let j=0;j<i;j++){
    const b=this.actors[j];if(b.finished||b.incidentId!==undefined||a.stationary&&b.stationary)continue;
    if(Math.abs(a.distance-b.distance)>11&&!this.latched.has(i*128+j))continue;
    if(a.stationary)this.resolve(b,a);else this.resolve(a,b);
   }
  }
  return impact;
 }
 resolve(a,b){
  const player=a.id===undefined,aid=player?playerID:a.id,key=aid*128+b.id;
  const was=this.before[b.id],dx=(player?a.x:a.lateral)-b.lateral,dz=(player?a.d:a.distance)-b.distance;
  const axHalf=(a.width??2*playerHalf.x)*.5,azHalf=(a.length??2*playerHalf.z)*.5;
  const halfW=axHalf+b.width*.5,halfL=azHalf+b.length*.5;
  const oriented=player&&this.contactPose?(()=>{
   const [ax,az,ah]=this.contactPose(a.d,a.x),[bx,bz,bh]=this.contactPose(b.distance,b.lateral);
   const [a0x,a0z]=this.contactPose(a.oldD,a.oldX),[b0x,b0z]=this.contactPose(was.d,was.x);
   const fromX=a0x-b0x,fromZ=a0z-b0z,toX=ax-bx,toZ=az-bz;
   const solve=(x,z)=>sweptVehicleContact(x,z,toX,toZ,axHalf,azHalf,ah+(a.heading??0),b.width*.5,b.length*.5,bh+(b.stopYaw??0));
   return {sweep:()=>solve(fromX,fromZ),overlap:()=>solve(toX,toZ),
    side:face=>face.normalX*Math.cos(ah)-face.normalZ*Math.sin(ah)};
  })():null;
  const held=this.latched.get(key);
  if(held!==undefined){
   if((Math.abs(dx)>halfW+.44||Math.abs(dz)>halfL+1.60)&&this.time-held>.38)this.latched.delete(key);
   else if(player){
    const lo=-drivableEdge(a.d,-1)+axHalf,hi=drivableEdge(a.d,1)-axHalf;
    const face=oriented?.overlap();
    if(oriented?!face:Math.abs(dx)>=halfW||Math.abs(dz)>=halfL)return;
    // A fender already alongside a wreck separates across its contact
    // normal. Rewinding it behind the tail each frame traps the driver.
    if(face){
     const side=oriented.side(face);
     if(Math.abs(side)>.65){
      const clear=a.x+(face.remainingInset+.018)/side;
      if(clear>=lo&&clear<=hi){a.x=clear;return;}
     }
    }
    if(a.oldD<=was.d&&a.speed>b.speed){
     a.d=Math.min(a.d,b.distance-halfL);
     if(b.stationary||b.racer)a.speed=b.speed;
     else a.x=clamp(a.x+(Math.sign(dx)||1)*3.6*this.dt,lo,hi);
     if(b.stationary)a.x=clamp(a.x+bumperSlide(a.steer??0,a.gas??0,0,this.dt),lo,hi);
    }
   }
   return;
  }
  const oldX=(player?a.oldX:this.before[aid].x)-was.x,oldZ=(player?a.oldD:this.before[aid].d)-was.d;
  const cross=oriented?oriented.sweep():sweptContact(oldX,oldZ,dx,dz,halfW,halfL);if(!cross)return;
  const relative=Math.abs(a.speed-b.speed),sideSpeed=player?Math.abs(a.vel):Math.abs(((a.lateral-this.before[aid].x)-(b.lateral-was.x))/this.dt);
  const force=b.stationary?clamp((cross.kind==='rear'?relative/37:sideSpeed/12),.10,1):movingVehicleSeverity(cross.kind,relative,sideSpeed);
  const trailing=oldZ<=0,civilian=!b.stationary&&!b.racer;
  const response=(civilian?civilianContact:trafficVehicleContactResponse)(cross.kind,trailing,force);
  let sign=Math.sign(Math.abs(oldX)>.08?oldX:dx)||1;
  if(Math.abs(dx)<.6&&Math.abs(b.lateral)>4)sign=-Math.sign(b.lateral);
  const before=a.speed,sideKick=(b.stationary&&cross.kind==='side'?trafficVehicleContactResponse('rear',trailing,force).playerSideSpeed:response.playerSideSpeed)*sign;
  const mult=b.stationary&&cross.kind==='side'?1-(.035+.09*force):response.playerSpeedMultiplier;
  // The collision solve already provides the swept instant and normal. Read
  // the contact before separation moves the player back off the target.
  let sparkContact;
  if(player&&oriented){
   const at=a.oldD+(a.d-a.oldD)*cross.time;
   const x=a.oldX+(a.x-a.oldX)*cross.time;
   const [cx,cz,heading]=this.contactPose(at,x);
   const yaw=heading+(a.heading??0),rx=Math.cos(yaw),rz=-Math.sin(yaw);
   const arm=axHalf*Math.abs(cross.normalX*rx+cross.normalZ*rz)
    +azHalf*Math.abs(-cross.normalX*rz+cross.normalZ*rx);
   sparkContact={at,x:cx-cross.normalX*arm,z:cz-cross.normalZ*arm,normalX:cross.normalX,normalZ:cross.normalZ};
  }
  if(player){
   a.speed*=mult;
   a.x=clamp(a.x+sign*Math.min(.55,halfW-Math.min(halfW,Math.abs(dx))),-drivableEdge(a.d,-1)+1,drivableEdge(a.d,1)-1);
   if(trailing&&cross.kind==='rear'&&dz>-halfL)a.d=Math.min(a.d,b.distance-halfL);
   a.kick=sideKick;
  }else this.world.forceContact(a.id,mult,sideKick);
  if(b.stationary)this.world.bumpIncident(b.id,before,-sign);
  else{
   const push=civilian&&trailing&&cross.kind==='rear'?Math.min(12,Math.max(0,before-b.speed)*.4):0;
   this.world.forceContact(b.id,response.targetSpeedMultiplier,-sign*response.targetSideSpeed);
   b.speed+=push;
  }
  this.latched.set(key,this.time);
  const event={time:this.time,a:player?'player':aid,b:b.id,type:b.stationary?'incident':b.id>=rivalStart?'rival':'civilian',kind:cross.kind,force,before,after:a.speed,d:player?a.d:a.distance,...sparkContact&&{sparkContact}};

  if(this.contacts.length===80)this.contacts.shift();this.contacts.push(event);return event;
 }
}
