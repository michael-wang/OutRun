import {civilianContact} from '../arcade-contact';
import {bumperSlide} from '../civilian-driving';
import {playerEdgeReach,playerHalf,playerProjectedHalfWidth} from '../player-footprint';
import {followAt,hit,type Drive} from './drive';
import {rim} from './network';

// Relative resistance of the body, independent of the speed of its driver.
const weight={bike:.42,scooter:.56,car:1,pickup:1.10,van:1.18,bus:1.4,rival:1};
type Vehicle=keyof typeof weight;
type Body={s:number,x:number,speed:number,touchingPlayer:boolean,steer?:number,vx?:number,contactAt?:number};
const unit=(x:number)=>Math.max(0,Math.min(1,x));

// Normal is from the player towards the other body. Longitudinal and lateral
// closures have different scales: passing a bus at speed isn't a side impact.
export function meetVehicle(d:Drive,a:Body,type:Vehicle,halfX:number,halfZ:number,previousS:number,vx:number,streetEdge?:number){
 const m=d.m,gap=a.s-d.s,dx=a.x-m.lateral;
 const reach=playerHalf.z+halfZ;
 if(Math.abs(gap)>reach+.7){a.touchingPlayer=false;return;}
 const width=playerProjectedHalfWidth(m.heading+m.rotation)+halfX;
 if(Math.abs(dx)>width+.32)a.touchingPlayer=false;
 if(Math.abs(gap)>=reach||Math.abs(dx)>=width)return;

 const first=!a.touchingPlayer;
 a.touchingPlayer=true;
 const dir=type!=='rival'&&Math.abs(dx)<.08?(a.x>0?1:-1):Math.sign(dx)||1;
 const material=weight[type];
 const kind=material<1?'light':material>1?'heavy':'car';
 const side=dx/width;
 const closing=m.speed-a.speed;
 const slip=Math.max(0,(m.sideSpeed-vx)*dir);
 // Test the entering face before choosing the shortest escape. At 300 km/h
 // one step can bury the bumper well past the corner of a slow vehicle.
 const previousGap=previousS-d.previous.s;
 const overlap=width-Math.abs(dx);
 const longitudinal=Math.abs(previousGap)>=reach&&Math.abs(previousGap-gap)<1.2;
 const lateralLimit=(streetEdge??rim(d.s,-dir))-playerEdgeReach(m.heading+m.rotation);
 const room=width+.02-dir*a.x<=lateralLimit;
 const rear=longitudinal?overlap>.22||!room:reach-Math.abs(gap)<overlap;
 // A movable civilian can be deflected. A stopped queue or the GT must
 // still be able to hold the player's nose and guard a checkpoint.
 if(type!=='rival'&&(a.steer!==undefined||a.speed>0||material<1)){
  const behind=rear&&gap<0;
  const normal=rear?Math.max(0,behind?-closing:closing):slip;
  const force=unit(.05+normal/(rear?47:13)+(rear?0:Math.abs(closing)/320));
  const kick=civilianContact(rear?'rear':'side',!behind,force,material);
  if(first){
   hit(d,kick.playerSpeedMultiplier,{kind,civilian:material>=1,side:rear?side:dir,force:force*(material<1?.62:1),
    glance:rear?Math.abs(side)*.5:1-unit((slip-1.5)/9),face:behind?'behind':rear?'rear':'side'});
   const yaw=Math.min(.106,kick.playerSideSpeed/Math.max(18,m.speed));
   m.heading=rear?m.heading-dir*yaw:dir*Math.min(dir*m.heading,-yaw);
   m.sideSpeed=m.speed*Math.sin(m.heading);
   a.contactAt=d.elapsed;
   a.steer=a.vx=dir*Math.min(3.65,kick.targetSideSpeed);
   // Transfer forward momentum on a rear hit, scrub it on a side hit.
   if(rear&&!behind)a.speed+=Math.min(12,normal*.32/material);
   else a.speed*=kick.targetSpeedMultiplier;
  }
  if(material<1){
   if(!rear)m.lateral-=dir*Math.min(.12,overlap+.012);
   return behind?'behind':rear?'rear':'side';
  }
  if(behind){
   a.s=Math.min(a.s,d.s-reach-.01);a.speed=Math.min(a.speed,m.speed);
  }else if(rear){
   followAt(d,a.s-reach-.01);
   // Short bumper slide while the two bodies are separating. If the road
   // really is blocked, settle into following rather than pushing through.
   const age=d.elapsed-(a.contactAt??d.elapsed);
   if(age<.5){
    const slide=dir*(1.4+Math.min(3.2,m.speed*.06))*d.previous.dt;
    m.lateral=-dir*Math.min(lateralLimit,-dir*(m.lateral-slide));
   }else m.speed=Math.max(0,m.speed-Math.min(Math.max(0,closing),26*d.previous.dt));
  }else{
   const clear=halfX+playerProjectedHalfWidth(m.heading+m.rotation)+.012;
   m.lateral=-dir*Math.min(lateralLimit,Math.max(-dir*m.lateral,clear-dir*a.x));
  }
  return behind?'behind':rear?'rear':'side';
 }
 if(rear){
  const behind=gap<0;
  const approach=Math.max(0,behind?-closing:closing);
  const force=unit((.045+approach/(type==='rival'?27:49))*Math.sqrt(material));
  if(first){
   hit(d,behind?1-.025*force:1,{kind,side,force:behind?force*.45:force,glance:Math.abs(side)*.5,face:behind?'behind':'rear'});
   // A square hit stays straight. Only an offset bumper catches and turns.
   const deflection=side*force*(behind?.027:.067);
   m.heading-=deflection;
  }
  if(behind){
   a.s=Math.min(a.s,d.s-reach-.01);
   a.speed=Math.min(a.speed,m.speed);
  }else{
   // The front car keeps its line. Remove the closing speed even during
   // another impact's feedback. Leave enough wheel speed to steer out.
   const recoil=first?Math.min(a.speed*.16,approach*.29*material):0;
   m.speed=Math.min(m.speed,Math.max(4,a.speed-recoil));
   followAt(d,a.s-reach-.01);
   // At a crawl the normal turn radius would trap a square nose. Let the
   // driven wheels slide along the bumper, only under throttle and steering.
   const slide=bumperSlide(m.steering,m.previousGas,a.speed,d.previous.dt);
   if(slide){
    const sign=Math.sign(slide),limit=(streetEdge??rim(d.s,sign))-playerEdgeReach(m.heading+m.rotation);
    m.lateral=sign*Math.min(limit,sign*m.lateral+Math.abs(slide));
   }
  }
  m.sideSpeed=m.speed*Math.sin(m.heading);
  return behind?'behind':'rear';
 }

 const force=unit((.055+slip/13+Math.abs(closing)/320)*material);
 if(first)hit(d,1-(.012+.18*force)*material,{kind,side,force,glance:1-unit((slip-1.5)/9),face:'side'});
 // Cancel only the inward component. Countersteering is effective immediately.
 const inward=dir*m.heading;
 if(inward>0||first){
  const bounce=first?Math.min(.115,(.24+slip*.36)*material/Math.max(16,m.speed)):0;
  m.heading=dir*Math.min(inward,-bounce);
  m.sideSpeed=m.speed*Math.sin(m.heading);
 }
 const clear=halfX+playerProjectedHalfWidth(m.heading+m.rotation)+.012;
 m.lateral=-dir*Math.min((streetEdge??rim(d.s,-dir))-playerEdgeReach(m.heading+m.rotation),Math.max(-dir*m.lateral,clear-dir*a.x));
 return 'side';
}
