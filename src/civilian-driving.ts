// All distances are in road metres and speeds in m/s. Each course supplies
// only occupants of the same carriageway, in the driver's travel direction.
export type RoadBody={s:number,x:number,speed:number,halfX:number,halfZ:number};
export type Obstacle=RoadBody & {vx?:number,avoid?:boolean};
export type RoadProp=Obstacle & {avoid:boolean};
export type DriverSignals={hornAt?:number,blockedAt?:number,crashedAt?:number};

export function predictX(b:Obstacle,t:number){
 // Physical projectiles and crossing wildlife follow their measured velocity.
 // Don't extrapolate a steering input for several seconds.
 return b.x+(b.vx??0)*(b.avoid===undefined?Math.min(.55,t):t);
}
export function clearance(a:RoadBody,b:RoadBody){return a.halfX+b.halfX+.44;}
export function overlaps(a:RoadBody,b:Obstacle){
 return b.avoid!==false&&Math.abs(a.s-b.s)<a.halfZ+b.halfZ&&Math.abs(a.x-b.x)<a.halfX+b.halfX;
}
// A square bumper lock can leave Easy steering without forward velocity.
// Allow a controlled crawl along the contact face only under throttle + steer.
export function bumperSlide(steer:number,gas:number,speed:number,dt:number){
 return steer*gas*4*Math.max(0,1-speed/14)*dt;
}
export function stopAfterCrash(a:DriverSignals & {speed:number,vx?:number,steer?:number},time:number){
 a.crashedAt??=time;
 a.speed=0;
 if(a.vx!==undefined)a.vx=0;
 if(a.steer!==undefined)a.steer=0;
}

// One warning per obstruction. Queueing or a flickering edge cannot keep
// the horn on. A short global limiter is also applied at the audio listener.
export function protest(a:DriverSignals,time:number,speed:number){
 if(a.crashedAt!==undefined)return;
 if(speed>2&&time-(a.blockedAt??-10)>1.8&&time-(a.hornAt??-10)>5)a.hornAt=time;
 a.blockedAt=time;
}

// Predict both bumper arrival and a moving object's lateral crossing.
// A null result leaves the course's normal cruising / passing rules alone.
export function approachRisk(a:RoadBody,cruise:number,b:Obstacle,project?:(t:number)=>number,other?:(t:number)=>number){
 if(b.avoid===false||a===b||b.s<a.s)return;
 const room=b.s-a.s-a.halfZ-b.halfZ;
 const closing=Math.max(a.speed,cruise)-b.speed;
 if(room>Math.max(0,closing)*3.4+5)return;
 const t=Math.max(0,Math.min(3.4,room/Math.max(.1,closing)));
 const x=project?project(t):a.x;
 const width=clearance(a,b);
 const at=other?other(t):predictX(b,t);
 if(Math.abs(x-at)>=width&&(Math.abs(a.x-b.x)>=width||b.avoid&&t>.6))return;
 const free=room-2.2-.31*a.speed;
 const safe=Math.max(0,b.speed+(free<0?free:Math.sqrt(2*5.8*free)));
 return {blocked:closing>1,limit:Math.min(safe,cruise),room};
}

// Reject a gap that closes during the merge. Includes overtakers approaching
// from behind and oncoming traffic on a two-way road.
export function laneConflict(a:RoadBody,b:Obstacle,x:number,duration:number,speed=a.speed){
 if(b.avoid===false)return false;
 const gap=b.s-a.s,end=gap+(b.speed-speed)*duration;
 const margin=a.halfZ+b.halfZ+3.2;
 if(Math.min(gap,end)>margin+4||Math.max(gap,end)<-margin)return false;
 const last=predictX(b,duration),w=clearance(a,b);
 return Math.min(b.x,last)<x+w&&Math.max(b.x,last)>x-w;
}
