import {it,expect} from 'vitest';
import {bodyYawTarget} from '../src/body-pose';
import {createState,step} from '../src/handling';
import {COURSE,PRESSURE_GAIN,REFERENCE_SPEED,curvatureForDemand,requiredSteering} from '../src/challenges';
import {createTrack} from '../src/track';
it('earlier proportional pose stays quiet on straights and reaches a genuine loaded peak',()=>{
 const rows=[0,.1,.25,.5,.75,1].map(u=>({u,afterDegrees:bodyYawTarget(u,u===1?1.2:u,REFERENCE_SPEED)*180/Math.PI}));
 expect(rows.map(r=>r.afterDegrees)).toEqual([0,expect.any(Number),6,20,40,57]);
 for(const u of [.1,.25,1])expect(bodyYawTarget(u,0,REFERENCE_SPEED)).toBe(0);
 expect(bodyYawTarget(1,.75,REFERENCE_SPEED)*180/Math.PI).toBe(50);
 expect(bodyYawTarget(-1,-1.2,REFERENCE_SPEED)).toBe(-bodyYawTarget(1,1.2,REFERENCE_SPEED));
});
it('both substantial sweepers preserve the accepted gain and pass full gas without brakes',()=>{
 expect(PRESSURE_GAIN).toBeCloseTo(.6094527155598083,12);const track=createTrack();
 for(const id of ['medium','high']){const c=COURSE.find(c=>c.id===id)!,angle=Math.abs(curvatureForDemand(c.targetRequiredSteering)*(c.length-c.transitionLength))*180/Math.PI;
  expect(angle).toBeGreaterThan(70);expect(angle).toBeLessThan(110);
  const s={...createState(),distance:c.start-80,speed:REFERENCE_SPEED};
  for(let i=0;i<1200 && s.distance<c.end+40;i++){
   const k=track.sample(s.distance).curvature,steer=Math.round(requiredSteering(k,s.speed)*4)/4;
   for(let j=0;j<6;j++)step(s,{gas:true,brake:false,steer},1/120,track.sample(s.distance).curvature,1.75);
   expect(s.offRoad).toBe(false);
   expect(s.speed*3.6).toBeGreaterThanOrEqual(220);
  }
  expect(s.distance).toBeGreaterThanOrEqual(c.end+40);
 }
});
