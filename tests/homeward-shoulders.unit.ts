import {describe,it,expect,afterEach} from 'vitest';
import {Scene} from 'three';
import {newDrive,tick} from '../src/homeward/drive';
import {rolling,contactAt,shoulderState,type Contact} from '../src/homeward/shoulder';
import {shoulderFX} from '../src/homeward/shoulder-fx';
import {level,mixRoad,rollingSample} from '../src/homeward/shoulder-sound';
import {keys,controls,preset,setup,soundKeys,validate} from '../src/homeward/shoulder-settings';
import {strips} from '../src/homeward/shoulder-zones';
import {dirt,lanes,rim,guard,runoffs} from '../src/homeward/network';
import {opening,sample,point} from '../src/homeward/route';
import {selectTouring} from '../src/touring';

afterEach(()=>{selectTouring(false);Object.assign(setup,preset());});
describe('Homeward shoulder trial',()=>{
 it('keeps the paved Easy solution identical for both cars',()=>{
  for(const tour of [false,true]){
   selectTouring(tour);
   const a=newDrive(8450),b=newDrive(8450);
   a.m.speed=b.m.speed=tour?38:72;
   for(let i=0;i<120;i++){
    for(const [d,old] of [[a,true],[b,false]] as const)
     tick(d,1/120,Math.sin(i/15)*.75,i<70?1:0,i>80?.7:0,preset(old));
    expect(a.m).toEqual(b.m);expect(a.s).toBe(b.s);
   }
  }
 });
 it('catches run-wide lines on the outside and keeps both exploration meadows',()=>{
  const outside=strips.filter(z=>z.use==='runoff');
  expect(outside.map(z=>z.target)).toEqual([7560,13850,18380,20220]);
  for(const {target,side,kind,start} of outside){
   expect(sample(target).k*side).toBeLessThan(0);
   expect(contactAt(target,side*(lanes(target).edge+1)).kind).toBe(kind);
   expect(dirt(target,-side)).toBe(0);
   expect(target-start).toBeGreaterThanOrEqual(350);
  }
  for(const s of [20184,20206,20274])expect(dirt(s,-1)).toBeGreaterThan(3);
  expect(dirt(13866,1)).toBeGreaterThan(3);
  expect(dirt(13936,1)).toBe(0);
  expect(dirt(6140,-1)).toBe(5.5);expect(dirt(10220,1)).toBe(3.7);
  expect(dirt(9220,1)).toBe(0);
 });
 it('keeps the widened rim, ground, barriers and tapered entrances together',()=>{
  for(const z of strips){
   expect(dirt(z.from,z.side)+dirt(z.to,z.side)).toBe(0);
   let max=0;
   for(let s=z.from+1;s<z.to;s++){
    const w=dirt(s,z.side),x=z.side*(lanes(s).edge+w*.5);
    max=Math.max(max,w);
    expect(guard(s,z.side)).toBe(true);
    expect(opening(s)).toBe(false);
    expect(rim(s,z.side)).toBeCloseTo(lanes(s).edge+w);
    expect(contactAt(s,x).kind).toBe(z.kind);
    expect(point(s,x).y).toBeCloseTo(sample(s).y+x*sample(s).bank);
    expect(Math.abs(dirt(s,z.side)-dirt(s-1,z.side))).toBeLessThan(.15);
   }
   expect(max).toBeCloseTo(z.width);
  }
  for(const s of [3910,5700,15150,16746])for(const side of [-1,1]){
   expect(dirt(s,side)).toBe(0);
   expect(contactAt(s,lanes(s).edge*side).kind).toBe('asphalt');
  }
  expect(contactAt(4950,-11.6).kind).toBe('leaf');
  expect(contactAt(4950,-7).kind).toBe('asphalt');
 });
 it('ramps from one tyre to four and decouples rolling force, steering and release',()=>{
  const v=shoulderState(),p=preset();
  const measure=(x:number,axis=0,yaw=0)=>rolling(v,8450,x,yaw,0,50,axis,1/120,p);
  expect(measure(10.63,0,.28)).toBe(0);
  expect(v.contact).toBeGreaterThan(0);expect(v.contact).toBeLessThanOrEqual(.25);
  const half=measure(12),full=measure(14);
  expect(half).toBeGreaterThan(0);expect(half).toBeLessThan(full*.5);
  expect(full).toBeCloseTo(.78*.65);expect(v.authority).toBeCloseTo(.9);
  p.soil=0;expect(measure(14)).toBe(0);expect(v.authority).toBeCloseTo(.9);
  p.soil=150;expect(measure(14)).toBeCloseTo(1.17);
  measure(8);expect(v.authority).toBeLessThan(1);
  for(let i=0;i<22;i++)measure(8);
  expect(v.authority).toBe(1);
  for(let i=0;i<55;i++)measure(14,-1);
  expect(v.authority).toBeGreaterThan(.999);
  // Straight section on the windward verge before the left bend.
  const d=newDrive(18244);d.m.lateral=14;d.m.speed=12;
  for(let i=0;i<60;i++)tick(d,1/120,0,1,0);
  expect(d.verge.contact).toBe(1);expect(d.m.lateral).toBe(14);
 });
 it('recovers on actual wheel footprints at equal speed, yaw, throttle and starting point',()=>{
  for(const [s,speed] of [[8450,60],[8450,140],[8450,260],[8450,300],[9540,200],[19800,140]]){
   const tour=speed<=160;
   selectTouring(tour);
   function recover(legacy:boolean){
    const p=preset(legacy),d=newDrive(s),side=runoffs.find(r=>r.s===s)!.side;
    if(tour)d.verge.axles=[-.865,.865].flatMap(x=>[-1.15,1.15].map(z=>({x,z})));
    d.m.lateral=side*(lanes(s).edge+2);d.m.speed=speed/3.6;
    d.m.previousGas=1;d.m.heading=side*.035;
    do{tick(d,1/120,-side,1,0,p);}while(d.verge.contact&&d.elapsed<6);
    expect(d.impacts).toBe(0);expect(d.verge.contact).toBe(0);
    return d;
   }
   const old=recover(true),trial=recover(false);
   expect(trial.elapsed).toBeLessThan(old.elapsed);
   expect(trial.m.speed).toBeGreaterThan(old.m.speed);
  }
 });
 it('preserves the outer arc and denies an inside shortcut on every loose strip',()=>{
  for(const {s,side} of [...runoffs,...strips.map(z=>({s:(z.from+z.to)/2,side:z.side}))]){
   const edge=lanes(s).edge,off=newDrive(s),on=newDrive(s),k=sample(s).k;
   off.m.speed=on.m.speed=55;off.m.lateral=(edge+1.75)*side;on.m.lateral=edge*side;
   tick(off,1/120,0,1,0);tick(on,1/120,0,1,0);
   expect(off.verge.load).toBeGreaterThan(.9);
   expect(off.m.speed).toBeLessThan(on.m.speed);expect(off.s).toBeLessThan(on.s);
   const arc=(off.s-s)*120*Math.sqrt(1+sample(s).g**2)/off.m.speed;
   expect(arc).toBeCloseTo(1/Math.max(.85,1-k*side*(k*side>0?edge:edge+1.75)));
  }
 });
 it('does not turn repeated re-entry into a steering impulse',()=>{
  const p=preset(),v=shoulderState();
  for(let n=0;n<80;n++){
   for(let i=0;i<240;i++){
    const x=12+2.7*Math.sin(i*Math.PI/120);
    rolling(v,8450,x,.29,0,76,i>=60&&i<180?-1:1,1/120,p);
    expect(v.authority).toBeGreaterThanOrEqual(.8999);
    expect(v.authority).toBeLessThanOrEqual(1);
    if(i===191){expect(v.authority).toBe(1);expect(v.drag).toBe(0);}
   }
  }
 });
 it('keeps both vehicles inside the narrowing shoulder in a high speed slide',()=>{
  for(const tour of [false,true]){
   selectTouring(tour);
   for(const z of strips){
    const d=newDrive(z.to-61);d.m.lateral=z.side*(rim(d.s,z.side)-1.6);
    d.m.rotation=.28*z.side;d.m.speed=tour?40:74;
    for(let i=0;i<400&&d.s<z.to+4;i++){
     tick(d,1/120,z.side*.7,1,0);
     expect(Math.abs(d.m.lateral)).toBeLessThan(rim(d.s,z.side));
     expect(d.m.speed).toBeGreaterThan(0);
    }
    expect(d.impacts).toBeGreaterThan(0);
   }
  }
 });
 it('validates bounds and the independent audio switches',()=>{
  for(const k of keys){
   const [,,lo,hi]=controls[k];
   expect(validate({[k]:-5})[k]).toBeGreaterThanOrEqual(lo);
   expect(validate({[k]:500})[k]).toBeLessThanOrEqual(hi);
  }
  expect(validate({onset:1.5,full:.5},'full').onset).toBe(.45);
  expect(validate({onset:1.5,full:.5},'onset').full).toBe(1.55);
  expect(validate({steer:95,inward:80},'inward').steer).toBe(80);
  for(const key of soundKeys){
   expect(rollingSample(key).some(n=>n!==0)).toBe(true);
   const w={kind:key,weight:1,side:1} as Contact;
   setup.mute=[];
   expect(mixRoad(key,50,[w]).pan).toBeLessThan(0);
   expect(mixRoad(key,50,[w]).volume).toBeGreaterThan(mixRoad(key,12,[w]).volume);
   setup.mute=[key];expect(level(key)).toBe(0);
  }
 });
 it('bounds both batches under braking, differentiates mud and grass, and releases the scene',()=>{
  const sc=new Scene(),abort=new AbortController(),fx=shoulderFX(sc,true,abort.signal);
  const run=(kind:Contact['kind'],wet=0)=>{
   const w={at:8450,offset:14,kind,weight:1,side:-1,rear:true} as Contact;
   for(let i=0;i<150;i++)fx.update(1/30,78,.36,1,wet,[w,w,w,w]);
   const state=fx.stats();fx.clear();expect(fx.stats()).toEqual({dust:0,fragments:0});
   return state;
  };
  Object.assign(setup,{blades:200,stones:200,dust:200,life:3,fall:3});
  expect(run('grass')).toEqual({dust:0,fragments:300});
  expect(run('soil').dust).toBe(100);
  expect(run('mud',1).dust).toBe(0);
  expect(run('mud',1).fragments).toBeGreaterThan(0);
  // A mute splash leaves only the two compressed tread marks.
  setup.splash=0;expect(run('mud',1).fragments).toBeLessThanOrEqual(52);
  abort.abort();expect(sc.children.length).toBe(0);
 });
});
