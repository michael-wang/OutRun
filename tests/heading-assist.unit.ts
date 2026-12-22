import {describe,it,expect} from 'vitest';
import {createFlowMotion,stepEasyArcade} from '../src/arcade/flow-driving';
import {trialCodes,trialAlignment,selectTrial,steeringTrial} from '../src/arcade/heading-assist';
import {createPowertrain} from '../src/powertrain';

describe('Heading assist trial',()=>{
 it('leaves the regular Easy step independent of any selected letter',()=>{
  expect(steeringTrial).toBe(false);
  for(const code of trialCodes){
   selectTrial(code);
   const s={...createFlowMotion(),speed:80,heading:.08};
   stepEasyArcade(s,createPowertrain(),0,1,0,.01,0,0,0,0);
   expect(s.heading).toBe(.08+.01*(-5.4*.08));
  }
  selectTrial('A');
 });
 it('keeps exactly one reference and four distinct exits',()=>{
  const s={speed:80,heading:.06,steering:0,recovery:0};
  const gains=trialCodes.map(c=>trialAlignment(c,5.4,s));
  expect(gains.filter(g=>g===5.4)).toHaveLength(1);
  expect(new Set(gains).size).toBe(4);
 });
 it('keeps low speed and recovery unchanged',()=>{
  for(const code of trialCodes)for(const [speed,recovery] of [[0,0],[10,0],[75,.01]]){
   expect(trialAlignment(code,3.3,{speed,recovery,heading:-.1,steering:.2})).toBe(3.3);
  }
 });
 it('has positive, bounded, mirror-symmetric damping and no double equilibrium at fixed input',()=>{
  for(const code of trialCodes)for(const speed of [12,27,38,65,300/3.6,100]){
   for(const steering of [-.8,-.184,0,.025,.184,.6,1]){
    let last=0;
    for(let i=1;i<=1100;i++){
     const heading=i*.0005;
     const g=trialAlignment(code,5.4,{speed,heading,steering,recovery:0});
     const mirror=trialAlignment(code,5.4,{speed,heading:-heading,steering:-steering,recovery:0});
     if(!(g*heading>last&&g<=5.4&&g===mirror))throw Error(JSON.stringify({code,speed,heading,steering,g,last}));
     last=g*heading;
    }
   }
  }
 });
});
