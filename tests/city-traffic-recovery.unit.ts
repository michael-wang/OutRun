import {expect,it} from 'vitest';
import {CityTraffic,civilianCount,rivalStart} from '../src/city/city-traffic.mjs';

it('round-trips City traffic identity, a moved wreck, race metadata and contact latches',()=>{
 const original=new CityTraffic(12345);
 const away={d:-100,oldD:-100,x:0,oldX:0,speed:0,vel:0,kick:0};
 original.step(.03,away);
 original.world.bumpIncident(civilianCount,27,-1);
 for(let i=0;i<36;i++)original.step(1/60,away);
 original.passIds.add(1);original.finishedRivals.set(rivalStart,.25);original.latched.set(12800+1,.3);
 const saved=JSON.parse(JSON.stringify(original.snapshot()));
 const restored=new CityTraffic(12345);
 const actors=restored.actors;
 restored.restore(saved);
 expect(restored.actors).toBe(actors);
 expect(restored.time).toBe(original.time);
 expect(restored.actors[civilianCount].incidentMotion).toEqual(original.actors[civilianCount].incidentMotion);
 expect([...restored.passIds]).toEqual([1]);
 expect(restored.finishedRivals.get(rivalStart)).toBe(.25);
 expect(restored.latched.get(12801)).toBe(.3);
 expect(JSON.parse(JSON.stringify(restored.snapshot())).world.cars).toEqual(saved.world.cars);
 restored.step(1/60,away);expect(restored.time).toBeGreaterThan(original.time);
});

it('rejects malformed City actor identities before changing traffic',()=>{
 const traffic=new CityTraffic(5390);
 const saved=traffic.snapshot();saved.world.cars[5].id=4;
 const before=traffic.actors[5].distance;
 expect(()=>traffic.restore(saved)).toThrow('Invalid City traffic checkpoint');
 expect(traffic.actors[5].distance).toBe(before);
});
