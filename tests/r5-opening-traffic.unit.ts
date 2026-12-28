import {it,expect} from 'vitest';
import * as THREE from 'three';
import {COAST_STAGE} from '../src/content/coast-stage';
import {trafficRecipe,Traffic} from '../src/traffic';
import {breakdownLayout} from '../src/breakdowns';
import {worldSpeed} from '../src/rival-race';
import {coastPassingTraffic} from '../src/coast-passing-traffic';
import {straightRoad} from './fixtures/straight-road';

const sample=straightRoad();

const plan=COAST_STAGE.onboarding;

it('R5a: the race intro does not spawn new civilian cars at the 300m entry',()=>{
 const seed=804,traffic=new Traffic(new THREE.Scene(),sample,()=>8.75,10950,seed,
  ()=>true,[],undefined,true,false,false,0,plan.traffic);
 try{
  traffic.rivalLeaders=()=>[];
  traffic.enableRaceMode();
  const before=traffic.inspectWorld();
  const bus=before.rows.find(row=>row.id===0)!;
  expect(trafficRecipe(seed,10950,plan.traffic)[0].type).toBe(1);
  expect(bus.speed).toBeCloseTo(worldSpeed(plan.traffic.firstCruiseKmh/3.6));
  expect(before.total).toBe(trafficRecipe(seed,10950,plan.traffic).length+coastPassingTraffic(seed,10950).length);
  traffic.update(25,350,0,0);
  const after=traffic.inspectWorld();
  expect(after.rows.some(r=>r.id>=2000000)).toBe(false);
  expect(after.total).toBe(before.total);
  traffic.reset(17);
  expect(traffic.inspectWorld().total).toBe(trafficRecipe(seed^17,10950,plan.traffic).length+coastPassingTraffic(seed^17,10950).length);
 }finally{traffic.dispose();}
});

it('R5a: roadside breakdowns cannot interrupt the initial teaching corridor',()=>{
 for(const seed of [2,17,804,4019]){
  const rows=breakdownLayout(sample,()=>8.75,10350,seed,true,plan.breakdownsAfter);
  expect(rows.every(r=>r.distance>=plan.breakdownsAfter)).toBe(true);
 }
});
