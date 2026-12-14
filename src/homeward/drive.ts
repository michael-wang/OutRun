import {contact,start as barrierStart,end as barrierEnd} from './d12/blocks'
import {shoulder} from './d12/island.js'
import {createFlowMotion,stepEasyArcade,easySlideContact} from '../arcade/flow-driving';
import {createPowertrain} from '../powertrain';
import {dirt,lanes,rim} from './network';
import {laneWidth,finish,sample,checkpoints} from './route';

export function newDrive(s=0){
 return {s,start:s,m:createFlowMotion(),gear:createPowertrain(),elapsed:0,impacts:0,cooldown:0,
  max:0,split:0,checkpoint:s,offTime:0,shoulder:0,slide:0,gravel:0,dirtTime:0};
}
export type Drive=ReturnType<typeof newDrive>;
export function hit(d:Drive,retention:number){
 if(d.cooldown>0)return;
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
 const edge=width-.97-1.35*Math.sin(Math.min(.78,Math.abs(m.heading+m.rotation)));
 if(Math.abs(m.lateral)>paved-shoulder(d.s)-.94)d.shoulder+=dt;
 if(Math.abs(m.lateral)>edge){
  const dir=Math.sign(m.lateral);
  const entry=Math.max(0,m.heading*dir);
  let bounce:number|undefined
  if(d.s>=barrierStart-1.6 && s<barrierEnd && d.cooldown<=0 && d.offTime<=0){
   // Sample where the body first crossed the B envelope. One fixed
   // simulation step can be longer than the clipped corner.
   const left=Math.max(0,rim(s,dir)-.97-1.35*Math.sin(Math.min(.78,Math.abs(lastYaw)))-dir*lastX)
   const overshoot=Math.abs(m.lateral)-edge
   const u=s+(d.s-s)*left/(left+overshoot)
   bounce=contact(u,dir,m.heading,m.rotation)?.heading
  }
  if(entry>.015||d.offTime<=0)hit(d,.86-Math.min(.24,entry*.85));
  m.lateral=dir*(edge-.015);
  if(bounce!==undefined)m.heading=bounce;
  else if(m.heading*dir>0)m.heading=-dir*Math.min(.095,m.heading*dir*.39);
  m.sideSpeed=m.speed*Math.sin(m.heading);
  d.offTime=.3;
 }else d.offTime=Math.max(0,d.offTime-dt);
 for(const cp of checkpoints)if(s<cp&&d.s>=cp){d.checkpoint=cp;d.split=d.elapsed}
}
