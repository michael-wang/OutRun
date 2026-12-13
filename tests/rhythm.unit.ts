import {it,expect} from 'vitest';
import {createState,step} from '../src/handling';
import {createTrack} from '../src/track';
import {COURSE,REFERENCE_SPEED,requiredSteering,curvatureForDemand,steeringAuthority,curvePressure} from '../src/challenges';
// The reference track still calibrates the offline road audit. Live driving uses Easy.
it('inverse demand calibrates every authored core at reference and safe speed',()=>{
 const table=COURSE.filter(c=>c.targetRequiredSteering).map(c=>({id:c.id,target:c.targetRequiredSteering,k:curvatureForDemand(c.targetRequiredSteering),at230:requiredSteering(curvatureForDemand(c.targetRequiredSteering),REFERENCE_SPEED),at190:requiredSteering(curvatureForDemand(c.targetRequiredSteering),190/3.6)}));
 for(const row of table)expect(row.at230).toBeCloseTo(row.target,10);
 expect(table.find(r=>r.id==='extreme')!.at190).toBeLessThan(1);
});
it('normal core matching cancels drift, neutral fails and excess input moves inward',()=>{
 for(const u of [-.25,.5,.75]){
  const k=curvatureForDemand(u),v=REFERENCE_SPEED;
  expect(steeringAuthority(v)*u-curvePressure(k,v)).toBeCloseTo(0,10);
  for(const [input,sign] of [[0,-Math.sign(u)],[u,0],[Math.sign(u),Math.sign(u)]]){
   const s={...createState(),speed:v};for(let i=0;i<240;i++){s.speed=v;step(s,{gas:false,brake:false,steer:input},1/120,k,1.75);}
   if(sign)expect(s.lateral*sign).toBeGreaterThan(3);else {expect(Math.abs(s.lateral)).toBeLessThan(.46);expect(Math.abs(s.lateralRate)).toBeLessThan(.01);};
  }
 }
});
it('straight neutral preserves lateral offset after strong correction; visual yaw cannot drive path',()=>{
 const s={...createState(),speed:60,lateral:2,heading:2,velocityHeading:-1,yawRate:100,slipAngle:1};
 for(let i=0;i<360;i++)step(s,{gas:true,brake:false,steer:0},1/120,0,1.75);
 expect(s.lateral).toBe(2);expect(s.lateralRate).toBe(0);expect(s.heading).toBe(0);expect(s.slip).toBe(0);
});
it('keeps the reference road tangent continuous and closes the loop',()=>{
 const track=createTrack();
 for(let d=0;d<track.length;d+=5){
  const a=track.sample(d),b=track.sample(d+.01);
  const delta=b.position.clone().sub(a.position).normalize();
  expect(delta.dot(a.tangent)).toBeGreaterThan(.99999);
  expect(Math.abs(a.curvature)).toBeLessThan(.008);
 }
 expect(track.sample(track.length-.001).position.distanceTo(track.sample(0).position)).toBeLessThan(.002);
});
