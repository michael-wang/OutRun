import type {TrafficWorldRecipe} from './race-traffic-world';

interface CoastPassWindow{
 /** Typical encounter on a 300-cap chase, not a trigger at this station. */
 station:number;time:number;
 cars:readonly {gap:number;kmh:number;lane:number;type:number}[];
}

export const COAST_PASS_WINDOWS:readonly CoastPassWindow[]=[
 {station:3470,time:42,cars:[
  {gap:-34,kmh:106,lane:2,type:2},{gap:38,kmh:116,lane:3,type:0},
  {gap:118,kmh:119,lane:1,type:2},{gap:197,kmh:129,lane:2,type:0},
 ]},
 {station:4210,time:53,cars:[
  {gap:-18,kmh:117,lane:2,type:0},{gap:72,kmh:130,lane:1,type:2},
  {gap:154,kmh:142,lane:3,type:0},
 ]},
 {station:6150,time:78,cars:[
  {gap:-36,kmh:131,lane:2,type:0},{gap:47,kmh:143,lane:4,type:2},
  {gap:126,kmh:151,lane:1,type:0},{gap:225,kmh:158,lane:2,type:2},
 ]},
 {station:8050,time:104,cars:[
  {gap:-29,kmh:135,lane:2,type:2},{gap:62,kmh:147,lane:1,type:0},
  {gap:149,kmh:153,lane:3,type:0},{gap:234,kmh:165,lane:2,type:2},
 ]},
 {station:8900,time:117,cars:[
  {gap:-27,kmh:145,lane:3,type:0},{gap:58,kmh:152,lane:1,type:2},
  {gap:146,kmh:158,lane:2,type:0},
 ]},
 // Stagger the village traffic so the obvious passing lane changes sides.
 {station:9610,time:122,cars:[
  {gap:0,kmh:75,lane:2,type:2},{gap:62,kmh:76,lane:1,type:0},
 ]},
 {station:9850,time:125,cars:[
  {gap:0,kmh:75,lane:3,type:2},{gap:52,kmh:78,lane:2,type:0},
 ]},
];

const wiggle=(seed:number,id:number)=>{
 let n=(seed^Math.imul(id+1,0x9e3779b1))>>>0;
 n=Math.imul(n^(n>>>16),0x85ebca6b);n=Math.imul(n^(n>>>13),0xc2b2ae35);
 return ((n^(n>>>16))>>>0)/4294967296-.5;
};

/** Staggered moving packs, seeded on the road before the race starts.
 * They follow the ordinary traffic AI and never hold a lane artificially or
 * materialize near the camera. Each pack uses at most three lanes;
 * the rest of the ordinary fleet, tutorial and emergency vehicles stay intact.
 */
export function coastPassingTraffic(seed:number,length:number):TrafficWorldRecipe[]{
 return COAST_PASS_WINDOWS.flatMap((wave,i)=>wave.cars.flatMap((car,member)=>{
  const id=1800000+i*8+member;
  const speed=(car.kmh+8*wiggle(seed^0x77e,id))/3.6;
  const distance=wave.station+car.gap+44*wiggle(seed^0x753,id)-speed*wave.time;
  return wave.station+car.gap>=length-100?[]:[{
   id,type:car.type,distance,speed,group:5000+i,member,startLane:car.lane,
  }];
 }));
}
