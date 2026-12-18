import {playerEdgeReach} from '../player-footprint';
import {cell,contact,present,start as barrierStart,end as barrierEnd} from './d12/blocks'
import {shoulder} from './d12/island.js'
import {createFlowMotion,stepEasyArcade,easySlideContact} from '../arcade/flow-driving';
import {createPowertrain} from '../powertrain';
import {dirt,guard,lanes,rim} from './network';
import {laneWidth,finish,sample,checkpoints} from './route';

export type Impact={kind:'rail'|'concrete'|'curb'|'car'|'heavy'|'light',side:number,force:number,glance:number};
export function newDrive(s=0){
 return {s,start:s,m:createFlowMotion(),gear:createPowertrain(),elapsed:0,impacts:0,cooldown:0,
  impact:undefined as Impact|undefined,max:0,split:0,checkpoint:s,offTime:0,shoulder:0,slide:0,gravel:0,dirtTime:0};
}
export type Drive=ReturnType<typeof newDrive>;
export function hit(d:Drive,retention:number,impact:Impact){
 if(d.cooldown>0)return;
 d.impact=impact;
 d.impacts++;d.cooldown=.72;d.m.speed*=retention;easySlideContact(d.m,.67);
}
export function tick(d:Drive,dt:number,axis:number,gas:number,brake:number){
 if(d.s>=finish)return;
 const m=d.m,p=sample(d.s),s=d.s;
 d.cooldown=Math.max(0,d.cooldown-dt);
 // Only the loose strip outside the paved shoulder adds rolling resistance.
 const penetration=Math.abs(m.lateral)+.84-lanes(s).edge;
 d.gravel=penetration>0&&dirt(s,Math.sign(m.lateral))>0?.78*Math.min(1,penetration/1.68):0;
 if(d.gravel>0)d.dirtTime+=dt;
 const lastX=m.lateral,lastYaw=m.heading+m.rotation;
 const {advance}=stepEasyArcade(m,d.gear,axis,gas,brake,dt,p.k,sample(s+m.speed*.22).k,p.g,d.gravel);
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
  const entry=Math.max(0,m.heading*dir);
  let bounce:number|undefined
  if(d.s>=barrierStart-1.6 && s<barrierEnd && d.cooldown<=0 && d.offTime<=0){
   // Sample where the body first crossed the B envelope. One fixed
   // simulation step can be longer than the clipped corner.
   const left=Math.max(0,rim(s,dir)-playerEdgeReach(lastYaw)-dir*lastX)
   const overshoot=Math.abs(m.lateral)-edge
   const u=s+(d.s-s)*left/(left+overshoot)
   bounce=contact(u,dir,m.heading,m.rotation)?.heading
  }
  if((entry>.015||d.offTime<=0)&&d.cooldown<=0){
   // Capture the surface before the rebound, including a nose crossing a block end.
   const kind=bounce!==undefined||present(d.s,dir)?'concrete':guard(cell(d.s),dir)?'rail':'curb';
   hit(d,.86-Math.min(.24,entry*.85),{kind,side:dir,
    force:Math.min(1,m.speed*(.035+entry)/16),glance:1-Math.min(1,entry/.22)});
  }
  m.lateral=dir*(edge-.015);
  if(bounce!==undefined)m.heading=bounce;
  else if(m.heading*dir>0)m.heading=-dir*Math.min(.095,m.heading*dir*.39);
  m.sideSpeed=m.speed*Math.sin(m.heading);
  d.offTime=.3;
 }else d.offTime=Math.max(0,d.offTime-dt);
 for(const cp of checkpoints)if(s<cp&&d.s>=cp){d.checkpoint=cp;d.split=d.elapsed}
}
