import {afterAll,beforeAll,expect,it,vi} from 'vitest';
import {advanceCheckpoints,startCheckpointRace} from '../src/arcade/race-rules.mjs';
let road:typeof import('../src/mountain/canyon-road');
let driver:typeof import('../src/mountain/canyon-driver');
let rivalModule:typeof import('../src/mountain/wild-ridge-rival');
let recovery:typeof import('../src/mountain/wr-race-recovery');
beforeAll(async()=>{
 vi.stubGlobal('location',{search:''});
 road=await import('../src/mountain/canyon-road');driver=await import('../src/mountain/canyon-driver');
 rivalModule=await import('../src/mountain/wild-ridge-rival');recovery=await import('../src/mountain/wr-race-recovery');
});
afterAll(()=>vi.unstubAllGlobals());

function example(){
 const gate=road.gates[0],drive=driver.createMountainDrive(),clock=startCheckpointRace(road.gates);
 const rival=rivalModule.createWildRidgeRivalMotion();
 for(let i=0;i<400;i++)rival.step(.1,i*7,55);
 const awarded=advanceCheckpoints(clock,gate.at-5,gate.at+5,39.9,40.1,[{id:'wild-ridge-opening',from:gate.at-100,to:gate.at-90}]);
 drive.s=gate.at+5;drive.elapsed=40.1;drive.motion.speed=64;drive.motion.lateral=1.7;drive.hit=2;
 return {drive,clock,rival,awarded};
}

it('restores crossed checkpoint, award, rival and momentum without a new crossing',()=>{
 const {drive,clock,rival,awarded}=example();
 expect(awarded?.kind).toBe('gate');
 expect(clock.awards).toBe(2);
 const wrecks=[{id:0,at:drive.s+10,x:2.4,time:40,born:4,lastPlayerContact:40.08,highway:false}];
 const packet=JSON.parse(JSON.stringify(recovery.saveWildRidgeSession(drive,clock,rival.snapshot(),310,wrecks)));
 const saved=recovery.restoreWildRidgeSession(packet,drive.elapsed)!;
 expect(saved.drive).toEqual(drive);
 expect(saved.clock).toEqual(clock);
 expect(saved.trafficSeed).toBe(310);
 expect(saved.wrecks).toEqual(wrecks);
 packet.wrecks[0].born=200;
 expect(recovery.restoreWildRidgeSession(packet,drive.elapsed)).toBeUndefined();
 expect(advanceCheckpoints(saved.clock,drive.s,drive.s+7,40.1,40.2,[])).toBeUndefined();
 expect(saved.clock.events).toHaveLength(1);
 const rebuilt=rivalModule.createWildRidgeRivalMotion();
 expect(rebuilt.restore(saved.rival,drive.elapsed)).toBe(true);
 expect(rebuilt.snapshot()).toEqual(rival.snapshot());
 expect(rebuilt.step(.1,drive.s,drive.motion.speed)).toEqual(rival.step(.1,drive.s,drive.motion.speed));
});
it('rejects stale/mismatched saved station and corrupted momentum',()=>{
 const {drive,clock,rival}=example();
 const packet=JSON.parse(JSON.stringify(recovery.saveWildRidgeSession(drive,clock,rival.snapshot(),1)));
 expect(recovery.restoreWildRidgeSession(packet,drive.elapsed+.3)).toBeUndefined();
 expect(recovery.restoreWildRidgeSession({...packet,clock:{...packet.clock,next:0}},drive.elapsed)).toBeUndefined();
 expect(recovery.restoreWildRidgeSession({...packet,drive:{...packet.drive,motion:{...packet.drive.motion,speed:null}}},drive.elapsed)).toBeUndefined();
});
