import {describe,it,expect} from 'vitest';
import {Color,Vector3,Vector2,InterleavedBufferAttribute} from 'three';
import {wheelWater} from '../src/homeward/wheel-water';
import {depressions,reflectionLayer} from '../src/homeward/shower';
import {rainfront} from '../src/homeward/day';
import {capacity,lensWater} from '../src/homeward/lens-water';
import {lensSplash} from '../src/homeward/lens-splash';

const normal=new Vector3(0,1,0),sun=new Vector3(0,1,0),sky=new Color(.4,.5,.7);
const full=()=>1;
function contact(s:number,side=-1,rear=false,angle=0){
 return {at:s,offset:-side,side,rear,name:String(side)+rear,angle,surface:[-side,0,-s],onRoad:true};
}
function rig(pool:(s:number,x:number)=>number=full,compact=false){
 const water=wheelWater(pool,compact);
 function step(t:number,feet:ReturnType<typeof contact>[],speed=72,film=1){
  water.update(t,speed,film,feet,normal,sky,.5,.5,sun,0);
  return water.inspect();
 }
 return {...water,step};
}

describe('Homeward wheel water',()=>{
 it('samples the same periodically filtered texture across the seam',()=>{
  const {pixels,at}=depressions();
  for(const x of [-8,-4.2,0,4,8]){
   const k=64+Math.round(x*5);
   const val=(i:number)=>pixels[i*128+k]+pixels[i*128+k-1];
   expect(at(0,x)).toBeCloseTo((val(0)+val(2047))/(4*255));
   expect(at(1024,x)).toBe(at(0,x));
  }
 });
 it('intercepts a pool between frames and emits only under the traversing tyre',()=>{
  const w=rig((s,x)=>s>13401&&s<13402&&x>0?1:0);
  const feet=(s:number)=>[contact(s),contact(s,1),contact(s-3,-1,true)];
  w.step(0,feet(13400));
  const first=w.step(.05,feet(13403.6));
  expect(first.front).toBeGreaterThan(0);
  expect(first.rear).toBe(0);
  const a=w.mesh.geometry.attributes;
  for(let i=0;i<first.particles;i++){
   if(a.shape.getX(i)===2)continue;
   expect(a.launch.getX(i)).toBeGreaterThan(1);
   expect(a.velocity.getX(i)).toBeGreaterThan(0);
   expect(-a.launch.getZ(i)).toBeGreaterThan(13401);
   expect(-a.launch.getZ(i)).toBeLessThan(13402);
  }
  expect(w.step(.1,feet(13407.2)).rear).toBeGreaterThan(0);
 });
 it('tracks the wheel heading and opens outward on both sides',()=>{
  function heading(side:number,yaw:number){
   const w=rig();
   w.step(0,[contact(13400,side,false,yaw)]);
   w.step(.02,[contact(13401.44,side,false,yaw)]);
   const {velocity:v,shape}=w.mesh.geometry.attributes;
   let i=0;while(i<w.inspect().particles&&shape.getX(i)!==0)i++;
   expect(i).toBeLessThan(w.inspect().particles);
   return Math.atan2(v.getX(i),-v.getZ(i));
  }
  expect(heading(1,0)).toBeLessThan(0);
  expect(heading(-1,0)).toBeGreaterThan(0);
  expect(heading(1,.26)-heading(1,0)).toBeCloseTo(.26);
 });
 it('preserves spacing across frame rates, bounds capacity and retires live instances',()=>{
  function run(hz:number){
   const w=rig(full,true);
   for(let i=0;i<=hz;i++){
    const s=13500+80*i/hz;
    const r=w.step(i/hz,[-1,1].flatMap(k=>[contact(s,k),contact(s-3,k,true)]),80);
    expect(r.particles).toBeLessThanOrEqual(r.capacity);
   }
   const bursts=w.inspect().bursts;
   expect(bursts).toBeGreaterThan(980);
   expect(w.inspect().hits).toBe(1);
   expect(w.lens.layers.isEnabled(reflectionLayer)||w.mesh.layers.isEnabled(reflectionLayer)).toBe(false);
   for(let i=1;i<=6;i++)w.step(1+i*.2,[],0);
   expect(w.inspect().particles).toBe(0);
   // The spray stops with the wheels. The wet lens outlasts it.
   expect(w.mesh.visible).toBe(false);
   expect(w.lens.visible).toBe(true);
   w.clear();
   expect(w.lens.visible).toBe(false);
   expect(w.inspect()).toMatchObject({hits:0,front:0,rear:0,bursts:0,lens:0});
   return bursts;
  }
  expect(run(30)).toBe(run(60));
 });
 it('keeps the dry coast, gallery, off-road and stopped car free of spray',()=>{
  for(const [s,enabled,speed,onRoad] of [[3300,true,75,true],[13600,false,75,true],[13050,true,75,true],
   [13600,true,75,false],[13600,true,0,true],[19350,true,75,true]] as const){
   const w=rig();
   for(let i=0;i<6;i++){
    const p=s+i*speed*.02;
    const result=w.step(.02*i,[{...contact(p),onRoad}],speed,rainfront(p,enabled).wet);
    expect(result).toMatchObject({particles:0,hits:0,bursts:0});
   }
  }
 });
 it('does not join a retry across a pool or turn wet asphalt into a large splash',()=>{
  const w=rig(()=>.04);
  w.step(0,[contact(13600)]);
  expect(w.step(.03,[contact(13650)]).particles).toBe(0);
  for(let i=1;i<=50;i++)w.step(.03+i*.02,[contact(13650+i*1.4)]);
  expect(w.inspect()).toMatchObject({hits:0,bursts:0});
  expect(w.inspect().particles).toBeGreaterThan(0);
  w.step(0,[contact(0)],0,0);
  expect(w.mesh.visible||w.lens.visible).toBe(false);
 });
});

describe('Homeward camera glass',()=>{
 it('collects rain in proportion to exposure without altering the tyre simulation',()=>{
  const wet=wheelWater(full,true),control=wheelWater(full,true);
  for(let i=0;i<=120;i++){
   const feet=[contact(13510+i*1.25)];
   for(const w of [wet,control])w.update(i/60,75,1,feet,normal,sky,.5,.5,sun,0,w===wet?1:0);
  }
  const {hits,particles,front,rear,bursts}=control.inspect();
  expect(wet.inspect()).toMatchObject({hits,particles,front,rear,bursts});
  expect(wet.inspect().drops).toBeGreaterThan(control.inspect().drops);
  const particleData=(w:typeof wet)=>(w.mesh.geometry.attributes.launch as InterleavedBufferAttribute).data.array;
  expect(particleData(wet)).toEqual(particleData(control));
  wet.update(2.01,75,0,[],normal,sky,.5,.5,sun,0,0);
  expect(wet.lens.visible).toBe(false);
  expect(wet.inspect().drops).toBe(0);
 });

 it('holds, coalesces and drains water without a timer cut at the end of the rain',()=>{
  function run(hz:number){
   const w=lensWater(true);
   let clock=0;
   const drive=(seconds:number,rain:number)=>{
    for(let i=0;i<hz*seconds;i++){
     const n=w.update(++clock/hz,1/hz,75,rain,2.22);
     expect(n).toBeLessThanOrEqual(capacity);
    }
   };
   drive(8,1);
   const {drops,merges,washed}=w.inspect();
   expect(merges).toBeGreaterThan(0);expect(washed).toBeGreaterThan(0);
   const live=w.drops.slice(0,drops);
   expect(live.some(d=>d.age>3)).toBe(true);
   expect(live.some(d=>Math.hypot(d.tx,d.ty)>.04)).toBe(true);
   expect(live.some(d=>d.r>.023)).toBe(true);
   expect(live.every(d=>d.y>.69||Math.abs(d.x-.5)>.14)).toBe(true);
   drive(1,0);expect(w.inspect().drops).toBeGreaterThan(0);
   drive(12,0);expect(w.inspect().drops).toBe(0);
   return {drops,merges,washed};
  }
  const reference=run(60);
  expect(run(30)).toEqual(reference);
  expect(run(120)).toEqual(reference);
 });

 it('keeps puddle impacts on their own side and shares one bounded optical source',()=>{
  for(const compact of [true,false])for(const side of [-1,1]){
   const l=lensSplash(compact);
   l.hit(0,50,1,32,side,13510);l.hit(.01,50,.4,78,side,13511);
   expect(l.inspect().hits).toBe(0);
   l.hit(.1,5,1,75,side,13512);
   l.update(.11,.01,75,0);expect(l.mesh.visible).toBe(false);
   l.update(.25,.14,75,0);
   expect(l.inspect()).toMatchObject({hits:1,lens:side});
   const {bead}=l.mesh.geometry.attributes;
   expect(l.mesh.geometry.instanceCount).toBeGreaterThan(1);
   expect((bead.getX(0)-.5)*side).toBeGreaterThan(.17);
   expect(bead.getZ(0)).toBeGreaterThan(.025);
   if(compact)expect(bead.getY(0)).toBeGreaterThan(.7);
   let copies=0;
   for(const [w,h] of [[1098,493],[1920,1080],[320,720],[98,56]]){
    const renderer={getDrawingBufferSize:(v:Vector2)=>v.set(w,h),
     copyFramebufferToTexture:(t:{image:{width:number,height:number}},offset:Vector2)=>{
      copies++;
      expect(t.image.width).toBe(w);
      expect(t.image.height+offset.y).toBe(h);
      expect(t.image.height).toBeLessThanOrEqual(compact?720:1024);
     }};
    Reflect.apply(l.mesh.onBeforeRender,l.mesh,[renderer]);
   }
   expect(copies).toBe(4);
   l.hit(.7,10,1,75,side,13540);
   l.update(1.2,.1,75,0);
   expect(l.inspect()).toMatchObject({hits:1,lens:0});
   expect(l.mesh.visible).toBe(true);
   l.clear();expect(l.inspect()).toMatchObject({hits:0,lens:0,drops:0,merges:0,washed:0});
   expect(l.mesh.geometry.instanceCount).toBe(0);
  }
 });
});
