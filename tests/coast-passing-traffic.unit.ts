import {expect,it} from 'vitest';
import {coastPassingTraffic,COAST_PASS_WINDOWS} from '../src/coast-passing-traffic';
import {COAST_STAGE} from '../src/content/coast-stage';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {RaceTrafficWorld} from '../src/race-traffic-world';
import {coastSurfaceAt} from '../src/coast-surface-profile';

it('gives longer passing stretches with staggered moving packs, not blockage walls',()=>{
 for(const seed of [0,17,244,804,1234587]){
  const assets=coastPassingTraffic(seed,10750),model=(type:number)=>({width:type===2?2.4:1.9,length:4.8});
  expect(assets).toHaveLength(22);
  expect(assets).toEqual(coastPassingTraffic(seed,10750));
  const w=new RaceTrafficWorld(assets,seed,10750,()=>8.75,model,true,false);
  COAST_PASS_WINDOWS.forEach((zone,i)=>{
   const members=w.cars.filter(c=>c.group===5000+i);
   const lanes=new Set(members.map(c=>c.lateral));
   expect(lanes.size).toBeGreaterThanOrEqual(2);
   expect(lanes.size).toBeLessThanOrEqual(3);
   for(const car of members){
    expect(car.stationary).not.toBe(true);
    expect(car.distance).toBeGreaterThan(1850);
    expect(car.distance+car.cruiseSpeed*32).toBeGreaterThan(3020);
    expect(car.distance+car.cruiseSpeed*zone.time).toBeGreaterThan(zone.station+zone.cars[car.member].gap-23);
    expect(car.distance+car.cruiseSpeed*zone.time).toBeLessThan(zone.station+zone.cars[car.member].gap+23);
   }
  });
 }
});

it('marks only the short real-grip apexes and retains fast release gaps',()=>{
 const {track}=coastWorkerRoad(),turns=COAST_STAGE.road.turns.filter(t=>t.warnOnApproach);
 const gravel=turns.filter(t=>coastSurfaceAt((t.start+t.end)/2).gravel>.9);
 expect(gravel).toHaveLength(2);
 expect(turns).toHaveLength(12);
 for(const turn of turns.filter(t=>!gravel.includes(t))){
  const radius=1/Math.abs(track.sample((turn.start+turn.end)/2).curvature);
  expect(radius).toBeLessThan(130);
  expect(radius).toBeGreaterThan(94);
  expect(turn.start).toBeGreaterThan(2820);
 }
 for(const turn of gravel){
  const radius=1/Math.abs(track.sample((turn.start+turn.end)/2).curvature);
  expect(radius).toBeGreaterThan(130);
  expect(radius).toBeLessThan(200);
 }
 for(const [a,b] of [[5190,5510],[6690,6830],[9930,10150]]){
  for(let d=a;d<b;d+=20)expect(Math.abs(track.sample(d).curvature)).toBeLessThan(.0001);
 }
});

it('gives the finish approach gentle opposing bends and a clear runoff',()=>{
 const {track}=coastWorkerRoad();
 const a=track.sample(9728),b=track.sample(9863);
 expect(a.curvature).toBeLessThan(-.001);
 expect(b.curvature).toBeGreaterThan(.001);
 expect(Math.abs(a.curvature)).toBeLessThan(.003);
 expect(Math.abs(b.curvature)).toBeLessThan(.003);
 expect(track.sample(9660).tangent.angleTo(track.sample(10000).tangent)).toBeLessThan(.01);
 const finish=COAST_STAGE.road.startDistance+COAST_STAGE.road.length;
 for(const seed of [0,17,244,804,1234587]){
  const cars=coastPassingTraffic(seed,finish).filter(c=>c.group>=5005);
  expect(cars).toHaveLength(4);
  expect(cars.every(c=>c.speed<23&&c.distance+c.speed*130<finish-115)).toBe(true);
  expect(cars.map(c=>c.startLane)).toEqual([2,1,3,2]);
 }
});
