import {createFlowMotion,stepEasyArcade,easySlideContact} from '../arcade/flow-driving';
import {startCheckpointRace,advanceCheckpoints,barrierSpeedLoss} from '../arcade/race-rules.mjs';
import {playerEdgeReach} from '../player-footprint';
import {createPowertrain} from '../powertrain';
import {finish,gates,rim,sample,surface} from './route';
import {newVerge,vergeContact} from './shoulder';

// Standalone, untimed H1. No writes to race saves, unlocks or rankings.
export function newDrive(start=0){
 return {s:start,start,m:createFlowMotion(),gear:createPowertrain(),clock:startCheckpointRace(gates,start),verge:newVerge(),
  elapsed:0,peak:0,hits:0,side:0,hold:0,rub:0,impact:0,wet:0,slide:0,gravel:0};
}
export type Drive=ReturnType<typeof newDrive>;
// Both the standalone art trial and the race take this exact physics step.
// The race resolves moving traffic before testing the final crossing position.
export function advanceDrive(d:Drive,dt:number,axis:number,gas:number,brake:number){
 const {m,s}=d,p=sample(s),ground=surface(s,m.lateral);
 d.impact=0;
 const verge=vergeContact(d.verge,s,m.lateral,m.heading+m.rotation,p.k,axis,dt);
 // A scrape never turns off Easy's slide or the driver's return input.
 // Rail impulses and sustained contact are resolved below, independently.
 if(!d.hold)d.side=0;
 const {advance}=stepEasyArcade(m,d.gear,axis,brake>0?0:gas,brake,dt,p.k,sample(s+m.speed*.22).k,
   p.g,verge.drag,.44*ground.loose+.32*ground.wet,0,verge.steering);
 m.speed=Math.max(0,m.speed-dt*(1.15*ground.loose+8.5*ground.wet)*Math.min(1,m.speed/18));
 d.s=s+Math.max(0,advance*dt);
 d.elapsed+=dt;
 d.peak=Math.max(d.peak,m.speed);
 if(ground.wet>.1)d.wet+=dt;
 if(ground.edge>.25)d.gravel+=dt;
 if(Math.abs(m.rotation)>.10)d.slide+=dt;
 const side=Math.sign(m.lateral)||1;
 const limit=rim(d.s,side),before=playerEdgeReach(m.heading+m.rotation);
 d.hold=Math.max(0,d.hold-dt);d.rub=Math.max(0,d.rub-5*dt);
 if(Math.abs(m.lateral)+before>limit){
  const tangent=Math.atan2(rim(d.s+.5,side)-rim(d.s-.5,side),1-p.k*side*limit);
  const entry=Math.max(0,m.heading*side-tangent);
  if(d.side!==side||!d.hold){
   d.hits++;
   d.impact=Math.min(1,m.speed*(.015+Math.sin(entry))/15);
   // Keep hard crashes slower than braking for a hairpin, without a
   // lingering steering penalty. The extra loss requires >50 km/h of
   // speed *into* the rail and never applies to riding the shoulder.
   const closing=m.speed*Math.sin(entry);
   const crash=Math.max(0,Math.min(1,(closing-14)/5));
   m.speed-=Math.max(m.speed*(.008+.28*d.impact+.25*crash),barrierSpeedLoss(m.speed,closing));
   if(d.impact>.24)easySlideContact(m,d.impact);
  }else m.speed*=Math.exp(-dt*(.11+.36*Math.max(0,side*m.steering)));
  if(entry>0)m.heading=side*Math.max(-.15,Math.min(0,tangent)-Math.min(.10,entry*.34));
  m.lateral=side*(limit-Math.max(before,playerEdgeReach(m.heading+m.rotation))-.008);
  m.sideSpeed=m.speed*Math.sin(m.heading);
  d.side=side;d.hold=.30;d.rub=1;
 }
}
export function tick(d:Drive,dt:number,axis:number,gas:number,brake:number){
 if(d.clock.outcome!=='racing')return;
 const {s,elapsed}=d;
 advanceDrive(d,dt,axis,gas,brake);
 const event=advanceCheckpoints(d.clock,s,d.s,elapsed,d.elapsed,[],true);
 if(event?.kind==='finish'){d.s=finish;d.elapsed=event.time;}
 return event;
}
