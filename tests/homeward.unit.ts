import {describe,it,expect} from 'vitest';
import {point,sample,turns,finish,under,crossing,tower,half,checkpoints} from '../src/homeward/route';
import {tick,newDrive} from '../src/homeward/drive';
import {street} from '../scripts/homeward/street';
import {shore,land} from '../scripts/homeward/land';
import {Kit,type Label} from '../src/homeward/kit';
import {lantern} from '../src/homeward/places';
import {stages} from '../src/racing-stages';
import {OVERSPEED_SAFETY_LIMIT} from '../src/arcade/flow-driving';

describe('Homeward greybox',()=>{
 it('retains three ordinary entries and one isolated 21.6 km trial',()=>{
  expect(stages.map(v=>v.id)).toEqual(['coast','city','canyon']);
  expect(finish*.85/OVERSPEED_SAFETY_LIMIT).toBeGreaterThan(180);
  expect(turns.length).toBe(44);
  let end=0;
  for(const [m,l,a] of turns){
   expect(m-l/2).toBeGreaterThan(end);
   expect(sample(m).k).toBeCloseTo(a*Math.PI/180/(l*.78),8);
   expect(Math.abs(sample(m).k)*half).toBeLessThan(.15);
   end=m+l/2;
  }
  expect(finish-end).toBe(560);
 });
 it('resolves the two decks and projects the red pylon through the correct tea-valley window',()=>{
  const low=point(under),high=point(crossing);
  expect(low.y).toBeCloseTo(7);expect(high.y).toBeCloseTo(52);
  expect(high.clone().setY(low.y).distanceTo(low)).toBeLessThan(.5);
  const v=point(tower).sub(point(11450));
  expect(Math.hypot(v.x,v.z)).toBeCloseTo(4709,-1);
  expect((Math.atan2(v.x,-v.z)-sample(11450).h+Math.PI*2)%(Math.PI*2)*180/Math.PI).toBeCloseTo(19,0);
 });
 it('breaks repeated street frontages and retains a single convenience store',()=>{
  const labels:Label[]=[];
  street(new Kit(()=>{},undefined,0,v=>labels.push(v)));
  const fronts=labels.filter(v=>v.w>v.h);
  expect(fronts.filter(v=>v.text==='山海便利商店')).toHaveLength(1);
  expect(labels.some(v=>v.h>v.w)).toBe(true);
  for(let i=1;i<fronts.length;i++){
   const a=fronts[i-1],b=fronts[i];
   if(Math.hypot(a.x-b.x,a.z-b.z)<24)expect(a.text).not.toEqual(b.text);
  }
 });
 it('keeps the inlet wet beside the quay and the beacon above the finish',()=>{
  const boat=point(3200,-45);
  expect(shore(boat.x,-boat.z)).toBeLessThan(0);
  expect(land(boat.x,-boat.z)).toBeLessThan(0);
  expect(point(3200).y).toBeCloseTo(4.1,1);
  let top=0;
  lantern(new Kit(v=>{top=Math.max(top,v[3]+v[6]/2)}));
  expect(top-point(finish).y).toBeGreaterThan(70);
 });
 it('starts at rest, keeps the grade sign, and does not induce a slide in straight braking',()=>{
  const first=newDrive();tick(first,1/120,0,1,0);expect(first.m.speed).toBeGreaterThan(0);
  const run=(s:number)=>{const d=newDrive(s);d.m.speed=300/3.6;
   for(let i=0;i<120;i++)tick(d,1/120,0,1,0);
   return d.m.speed*3.6};
  expect(run(8340)).toBeLessThan(300);expect(run(11920)).toBeGreaterThan(300);
  const d=newDrive(16000);d.m.speed=74;
  for(let i=0;i<160;i++)tick(d,1/120,0,0,1);
  expect(d.m.rotation).toBe(0);expect(d.m.speed).toBeLessThan(44);
 });
 it('climbs in alternating turns and straightens the causeway before the cables',()=>{
  const bends=[7230,7560,7900].map(sample);
  expect(bends.map(b=>Math.sign(b.k))).toEqual([-1,1,-1]);
  expect(bends[2].y-bends[0].y).toBeGreaterThan(30);
  expect(sample(15893).k).toBeLessThan(0);
  expect(sample(16163).k).toBeGreaterThan(0);
  expect(sample(15760).y).toBeLessThan(45);
  for(let s=tower-293;s<=tower+293;s+=5){
   expect(sample(s).k).toBe(0);
   expect(sample(s).y).toBeCloseTo(52,6);
   expect(sample(s).g).toBeCloseTo(0,8);
  }
 });
 it.each([[14,229],[15,205],[25,221],[29,224],[39,225],[41,200]])(
  'keeps a clean braking line at T%i where the full-throttle approach hits the rail',(turn,target)=>{
  const [center,len]=turns[turn-1],entry=center-len/2;
  // Both runs have the same starting speed, steering feedback and initial position.
  function corner(late:boolean){
   const d=newDrive(entry-196);d.m.speed=300/3.6;
   let slide=0,lat=0;
   while(d.s<center+len/2+20&&d.elapsed<10){
    const m=d.m,k=sample(d.s+m.speed*.17).k;
    const brake=!late&&m.speed*3.6>target&&d.s<center+50;
    const u=m.speed**2*k/(17+m.slideBlend*37)-1.9*m.heading-.023*m.lateral;
    const raw=Math.sign(u)*(.055+.945*Math.min(1,Math.abs(u))**(1/1.28));
    tick(d,1/120,raw,brake?0:1,brake?1:0);
    slide=Math.max(slide,Math.abs(m.rotation));lat=Math.max(lat,Math.abs(m.lateral));
   }
   expect(d.s).toBeGreaterThan(center+len/2);
   return {hits:d.impacts,slide,lat};
  }
  const good=corner(false),miss=corner(true);
  expect(good.slide).toBeGreaterThan(.21);expect(good.hits).toBe(0);
  expect(miss.hits).toBeGreaterThan(0);expect(miss.lat).toBeGreaterThan(good.lat);
 });
 it('retains progress across gates and closes timing at the finish',()=>{
  for(const s of checkpoints){
   const d=newDrive(s-.1);d.m.speed=60;tick(d,1/120,0,1,0);expect(d.checkpoint).toBe(s);
  }
  const d=newDrive(finish-.1);d.m.speed=80;tick(d,1/120,0,1,0);const t=d.elapsed;
  tick(d,1/120,0,1,0);expect(d.s).toBe(finish);expect(d.elapsed).toBe(t);
  expect(newDrive().elapsed).toBe(0);
 });
});
