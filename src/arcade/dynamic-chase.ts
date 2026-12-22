import {MathUtils,Vector3,type Object3D} from 'three';
import type {ChaseRoadPoint} from './chase-rig';

const {smoothstep,clamp}=MathUtils;

// Critically damped response to a step. A short brake tap should not snap
// the camera back, even when the input is sampled across uneven frame times.
class Response {
 value=0;
 private rate=0;
 clear(value=0){this.value=value;this.rate=0;}
 step(target:number,dt:number,attack:number,release:number){
  const k=target>this.value?attack:release;
  const offset=this.value-target,delta=(this.rate+k*offset)*dt;
  const decay=Math.exp(-k*dt);
  this.rate=(this.rate-k*delta)*decay;
  this.value=clamp(target+(offset+delta)*decay,0,1);
  if(!target&&this.value<.0001)this.clear();
  return this.value;
 }
}

/** Read only the authored centreline. Crossfall, suspension and the front
 * axle crossing a seam must not be interpreted as the start of a hill. */
export class DynamicChase {
 private readonly probe=new Vector3();
 private readonly rise=new Response();
 private readonly press=new Response();
 private previous=NaN;
 readonly status={lift:0,approach:0};
 reset(){
  this.rise.clear();this.press.clear();this.previous=NaN;
  this.status.lift=this.status.approach=0;
 }
 adjust(dt:number,s:number,speed:number,brake:number,road:ChaseRoadPoint,
        eye:Vector3,aim:Vector3,car:Object3D,fov:number,phone:boolean,orbit:number){
  if(Math.abs(this.previous-s)>18)this.reset();
  const cut=!Number.isFinite(this.previous);
  this.previous=s;
  dt=clamp(dt,0,.10);
  const look=clamp(.62*speed,24,52);
  const y0=road(s-12,0,this.probe).y;
  const y1=road(s+12,0,this.probe).y;
  const y2=road(s+look,0,this.probe).y;
  const y3=road(s+2*look,0,this.probe).y;
  const here=(y1-y0)/24,near=(y2-y1)/(look-12),far=(y3-y2)/look;
  const slope=.48*here+.36*near+.16*far;
  const climb=smoothstep(slope,.017,.117);
  const entry=.56*smoothstep(.64*near+.36*far,.034,.148);
  // Hold over a convex brow, then ease down as the current grade turns
  // negative. Ignore a downhill that simply gets steeper.
  const crest=smoothstep(here-far,.035,.14)*smoothstep(here,-.008,.064);
  // The original rig already lifts on very steep climbs to stay above
  // the car. Count that clearance so a tall hill cannot push the sky out.
  const demand=Math.max(climb,entry,crest)*(1-.34*smoothstep(here,.13,.265));
  if(cut)this.rise.clear(demand);
  const lift=this.rise.step(demand,dt,8,4.65);
  const push=this.press.step(smoothstep(brake,.035,.90)*smoothstep(speed,6,39),dt,17,7);
  // Orbit wraps at 2π. Fade by the shortest angle back to straight ahead.
  const follow=1-smoothstep(Math.abs(Math.atan2(Math.sin(orbit),Math.cos(orbit))),.035,.78);
  const height=this.status.lift=follow*lift*(phone?1.43:1.36);
  const closer=this.status.approach=follow*push*(phone ? .78:.69)*(1-.55*lift);
  if(!height&&!closer)return;

  // Move along the existing boom. Preserve the lateral target through
  // braking, and keep a point on the boot at a stable screen height.
  const p=car.position,dx=eye.x-p.x,dz=eye.z-p.z;
  const range=Math.max(1,Math.hypot(dx,dz)),change=.85*height-closer;
  const oldPitch=Math.atan2(aim.y-eye.y,Math.hypot(aim.x-eye.x,aim.z-eye.z));
  const before=Math.atan2(p.y+.76-eye.y,range);
  eye.x+=change*dx/range;eye.z+=change*dz/range;
  eye.y+=height-.28*closer-change*here;
  const after=Math.atan2(p.y+.76-eye.y,range+change);
  let pitch=oldPitch+after-before;
  const ax=aim.x-eye.x,az=aim.z-eye.z,d=Math.max(1,Math.hypot(ax,az));
  // Keep the low outside corner in frame on a banked climb. Never rotate
  // the car, change lateral lead or zoom away the road at turn-in.
  const margin=Math.atan(.961*Math.tan(fov*Math.PI/360));
  let safe=pitch;
  for(let side=-1;side<=1;side+=2){
   const corner=this.probe.set(side*.88,.15,-2.35).applyQuaternion(car.quaternion).add(p);
   const depth=((corner.x-eye.x)*ax+(corner.z-eye.z)*az)/d;
   safe=Math.min(safe,Math.atan2(corner.y-eye.y,Math.max(depth,1))+margin);
  }
  pitch+=(safe-pitch)*smoothstep(height+closer,0,.52);
  aim.y=eye.y+d*Math.tan(pitch);
 }
}
