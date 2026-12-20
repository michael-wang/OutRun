import {rolling,shoulderState} from './shoulder';
import {setup} from './shoulder-settings';
import {playerEdgeReach} from '../player-footprint';
import {cell,contact,start as barrierStart,end as barrierEnd} from './d12/blocks'
import {shoulder} from './d12/island.js'
import {createFlowMotion,stepEasyArcade,easySlideContact} from '../arcade/flow-driving';
import {createPowertrain} from '../powertrain';
import {dirt,guard,lanes,rim} from './network';
import {finish,sample,checkpoints} from './route';

export type Impact={kind:'rail'|'concrete'|'curb'|'car'|'heavy'|'light',side:number,force:number,glance:number,
 face?:'rear'|'side'|'behind',civilian?:boolean};
export function newDrive(s=0){
 return {verge:shoulderState(),s,start:s,m:createFlowMotion(),gear:createPowertrain(),elapsed:0,impacts:0,cooldown:0,
  previous:{s,checkpoint:s,split:0,dt:0},impactAt:-Infinity,edgeSide:0,rub:0,rubKind:'curb' as Impact['kind'],
  impact:undefined as Impact|undefined,max:0,split:0,checkpoint:s,offTime:0,shoulder:0,slide:0,gravel:0,dirtTime:0};
}
export type Drive=ReturnType<typeof newDrive>;
export function hit(d:Drive,retention:number,impact:Impact){
 // Each body latches its own contact. Only merge simultaneous impulses.
 if(d.impactAt===d.elapsed)return;
 d.impacts++;
 d.impactAt=d.elapsed;d.impact=impact;d.cooldown=.72;
 d.m.speed*=retention;
 if(impact.force>.24)easySlideContact(d.m,impact.force);
 else d.m.rotation*=1-impact.force;
}
export function followAt(d:Drive,limit:number){
 // A blocked nose must not trip a checkpoint or move backwards.
 d.s=Math.max(d.previous.s,Math.min(d.s,limit));
 if(d.checkpoint>d.s){d.checkpoint=d.previous.checkpoint;d.split=d.previous.split;}
}
export function tick(d:Drive,dt:number,axis:number,gas:number,brake:number,tuning=setup){
 if(d.s>=finish)return;
 const m=d.m,p=sample(d.s),s=d.s;
 d.previous.s=s;d.previous.checkpoint=d.checkpoint;d.previous.split=d.split;d.previous.dt=dt;
 d.cooldown=Math.max(0,d.cooldown-dt);
 d.rub=Math.max(0,d.rub-dt*6);
 // Only the loose strip outside the paved shoulder adds rolling resistance.
 d.gravel=rolling(d.verge,s,m.lateral,m.heading+m.rotation,p.k,m.speed,axis,dt,tuning);
 if(d.gravel>0)d.dirtTime+=dt;
 const lastX=m.lateral,lastYaw=m.heading+m.rotation;
 const {advance}=stepEasyArcade(m,d.gear,axis,gas,brake,dt,p.k,sample(s+m.speed*.22).k,p.g,d.gravel,0,0,
  !tuning.legacy&&(d.verge.contact||d.verge.loss)?d.verge:undefined);
 d.s=Math.min(finish,s+Math.max(0,advance*dt));
 d.elapsed+=dt;
 d.max=Math.max(d.max,m.speed);
 if(Math.abs(m.rotation)>.09)d.slide+=dt;
 // Contact is resolved in route space. The high bridge and the promenade never share collisions.
 const paved=lanes(d.s).edge,width=paved+dirt(d.s,Math.sign(m.lateral));
 const edge=width-playerEdgeReach(m.heading+m.rotation);
 if(Math.abs(m.lateral)>paved-shoulder(d.s)-.94)d.shoulder+=dt;
 if(Math.abs(m.lateral)>edge){
  const dir=Math.sign(m.lateral);
  const first=d.offTime<=0||d.edgeSide!==dir;
  const island=d.s>=barrierStart-1.6&&s<barrierEnd;
  let block:ReturnType<typeof contact>=null;
  if(island){
   // Sample where the body first crossed the B envelope. One fixed
   // simulation step can be longer than the clipped corner.
   const left=Math.max(0,rim(s,dir)-playerEdgeReach(lastYaw)-dir*lastX)
   const overshoot=Math.abs(m.lateral)-edge
   const u=s+(d.s-s)*left/(left+overshoot)
   block=contact(u,dir,m.heading,m.rotation);
  }
  // A narrowing shoulder can approach the car even when the wheel is straight.
  const tangent=Math.atan2(rim(d.s+.5,dir)-rim(d.s-.5,dir),Math.max(.85,1-p.k*dir*width));
  const entry=block?.entry??Math.max(0,m.heading*dir-tangent);
  const kind=block?'concrete':island||!guard(cell(d.s),dir)?'curb':'rail';
  const force=Math.min(1,m.speed*(.012+Math.sin(entry))/15);
  d.rubKind=kind;
  if(first){
   const resistance=block?.corner ? .36+.12*block.corner : kind==='concrete'?.36:kind==='rail'?.28:.18;
   hit(d,1-.008-force*resistance,{kind,side:dir,force,glance:1-Math.min(1,entry/.20)});
  }else{
   // Holding the stick into a barrier scrubs speed without repeated bounces.
   const pressure=Math.max(0,dir*m.steering);
   m.speed*=Math.exp(-dt*(.11+.36*pressure));
   d.rub=Math.min(1,m.speed/45)*(.42+.58*pressure);
  }
  if(first&&block)m.heading=block.heading;
  else if(entry>0)m.heading=dir*Math.min(0,Math.max(-.15,tangent)-(first?Math.min(.1,entry*(kind==='rail'?.34:.21)):0));
  m.lateral=dir*(Math.min(edge,width-playerEdgeReach(m.heading+m.rotation))-.006);
  m.sideSpeed=m.speed*Math.sin(m.heading);
  d.offTime=.32;d.edgeSide=dir;
 }else d.offTime=Math.max(0,d.offTime-dt);
 for(const cp of checkpoints)if(s<cp&&d.s>=cp){d.checkpoint=cp;d.split=d.elapsed}
}
