import {describe,expect,it} from 'vitest';
import {Scene} from 'three';
import {createMountainRaceTraffic} from '../src/mountain/wild-ridge-traffic';

describe('mobile bicycle hazard collection',()=>{
 it('marks active riders at their live pose, but stops marking the hit rider immediately',()=>{
  const traffic=createMountainRaceTraffic(new Scene());
  const collect=(s:number,t:number)=>{
   const points:number[][]=[];
   traffic.visitCollisionCyclists(s,t,(...point)=>points.push(point));
   return points;
  };
  expect(collect(0,0)).toHaveLength(0);
  let encounter:{s:number;t:number;bike:ReturnType<typeof traffic.inspect>[number]}|undefined;
  for(let s=0;s<9000;s+=8){
   const t=s/45;
   traffic.update(s,t);
   const bike=traffic.inspect(s,t).find(r=>r.kind==='bicycle'&&r.opacity>=.55&&r.gap>=20&&r.gap<100);
   if(bike&&collect(s,t).length){encounter={s,t,bike};break;}
  }
  expect(encounter).toBeDefined();
  const {s,t,bike}=encounter!;
  const before=collect(s,t);
  expect(before.every(p=>p[3]===1.05&&p[4]===1.92&&p[5]===180)).toBe(true);
  const hasBike=(positions:number[][])=>positions.some(([x,y,z])=>traffic.root.children.some(model=>model.visible&&Math.hypot(x-model.position.x,y-model.position.y-.96,z-model.position.z)<1e-6));
  expect(hasBike(before)).toBe(true);
  const hit=traffic.hitPlayer(bike.s-4,bike.x,bike.s+4,bike.x,t-.04,t+.04);
  expect(hit?.kind).toBe('bicycle');
  traffic.update(s,t+.04);
  expect(collect(s,t+.04)).toHaveLength(before.length-1);
  expect(collect(bike.s+200,t+.04)).toHaveLength(0);
  traffic.reset(244);
  expect(collect(s,t+.04)).toHaveLength(0);
 });
});
