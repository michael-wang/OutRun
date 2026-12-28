import {describe,expect,it} from 'vitest';
import {MathUtils,Mesh,PerspectiveCamera,Raycaster,Scene,Texture,Vector3} from 'three';
import {arcadeChase,poseArcadeChase} from '../src/arcade/chase-rig';
import {playerEdgeReach} from '../src/player-footprint';
import {bridge,finish,fordBed,isSharp,laneLines,point,retryAt,ridgeEnd,rim,road,sample,sections,starts,surface,turns,width,shoulderAt} from '../src/wild-ridge-h1/route';
import {orchardLight} from '../src/wild-ridge-h1/orchard-light';
import {teaSlopes} from '../src/wild-ridge-h1/plots';
import {grow} from '../src/wild-ridge-h1/ridge-crops';
import {cliffLight} from '../src/wild-ridge-h1/cliff-light';
import {footingSection,hasFooting,roadFootings} from '../src/wild-ridge-h1/road-footing';
import {shapeTeaSpur,upperTeaGarden} from '../src/wild-ridge-h1/tea-spur';
import type {Grove} from '../src/wild-ridge-h1/ravine-grove';
import {cedarShapes} from '../src/wild-ridge-h1/cedar-shapes';
import {daybreak} from '../src/wild-ridge-h1/daybreak';
import {sprayAmount,wheelSpray} from '../src/wild-ridge-h1/wheel-spray';
import {makeLand} from '../src/wild-ridge-h1/land';
import {ancientTrail,gate} from '../src/wild-ridge-h1/ancient-trail';
import {wallPoint} from '../src/wild-ridge-h1/relief';
import {bendAt,guidePoint,marked} from '../src/wild-ridge-h1/world';
import {newDrive,tick} from '../src/wild-ridge-h1/drive';
import {pilot,racingPilot} from './wild-ridge-h1.pilot.mjs';

const K=Array.from({length:finish+200},(_,i)=>sample(i).k);
const sharp=marked.filter(b=>b.sharp);

// These checks survey placement without creating a second forest.
function surveyGrove(plant:(point:Vector3)=>void=()=>{}):Grove{
 return {
  tree:plant,pine:plant,crown(){},scrub(){},fern(){},reed(){},cobble(){},ledge(){},
  flush(){},update(){},canopy(){},
  get leafy():never{throw new Error('Placement survey does not allocate materials');},
 };
}

// Isolate the authored line of sight. The Chrome drive covers movement, props and HUD.
function chaseView(s:number,land:ReturnType<typeof makeLand>,x=0){
 const rig=arcadeChase(80,x,0,0),camera=new PerspectiveCamera(rig.fov,16/9,.1,8000),aim=new Vector3();
 poseArcadeChase(rig,s,road,camera.position,aim,point(s,x),camera.fov,camera.aspect);
 camera.lookAt(aim);camera.updateMatrixWorld();
 return (target:Vector3)=>{
  let gap=Infinity;
  const v=new Vector3();
  for(let i=1;i<=400;i++){
   v.lerpVectors(camera.position,target,i/400);
   gap=Math.min(gap,v.y-land.at(v.x,v.z));
  }
  expect(gap).toBeGreaterThan(0);
  const projected=target.clone().project(camera);
  expect(Math.abs(projected.z)).toBeLessThan(1);
  expect(Math.abs(projected.y)).toBeLessThan(.8);
  return projected;
 };
}
function run(start:number,flat=false,controller=pilot){
 const d=newDrive(start),apex:number[]=[],braking=new Set<number>(),impacts=new Set<number>();
 const lines=new Map<number,{min:number,max:number,slowest:number,at:number,power:number}>();
 let clearance=Infinity,approachBraking=false,approachSpeed=Infinity;
 while(d.s<finish&&d.elapsed<250){
  const {axis,gas,brake}=controller(d.s,d.m,K,flat);
  tick(d,1/120,axis,gas,brake);
  if(d.s>=7900&&d.s<=bridge[1]&&brake)approachBraking=true;
  if(d.s>=8100&&d.s<=bridge[1])approachSpeed=Math.min(approachSpeed,d.m.speed*3.6);
  // Approach and exit overlap in the tea sequence. Associate each
  // brake with the upcoming apex, impacts with the turn being driven.
  const approach=sharp.find(b=>d.s>b.entry-150&&d.s<b.entry+b.length/2);
  if(approach&&brake)braking.add(approach.entry+approach.length/2);
  const zone=sharp.find(b=>d.s>b.entry&&d.s<b.entry+b.length+25);
  if(zone){
   const center=zone.entry+zone.length/2;
   if(d.impact)impacts.add(center);
   const bounds=lines.get(center)??{min:Infinity,max:-Infinity,slowest:Infinity,at:0,power:0};
   // Count only the uninterrupted full-throttle stretch before the original
   // end of the bend. Any later lift or brake starts the measurement over.
   if(d.s<=zone.entry+zone.length)bounds.power=gas===1&&!brake?bounds.power+1/120:0;
   bounds.min=Math.min(bounds.min,d.m.lateral);
   bounds.max=Math.max(bounds.max,d.m.lateral);
   if(d.s<=zone.entry+zone.length&&d.m.speed*3.6<bounds.slowest){
    bounds.slowest=d.m.speed*3.6;
    bounds.at=d.s;
   }
   lines.set(center,bounds);
  }
  const {lateral,heading,rotation}=d.m;
  clearance=Math.min(clearance,rim(d.s,Math.sign(lateral))-Math.abs(lateral)-playerEdgeReach(heading+rotation));
  if(d.s>=[5740,6760,7740][apex.length])apex.push(d.m.speed*3.6);
 }
 return {d,apex,clearance,braking,impacts,approachBraking,approachSpeed,lines};
}

describe('Wild Ridge H3 orchards and tea country',()=>{
 const land=makeLand();
 it('keeps the tea windbreak off the continuation behind the finish',()=>{
  const hill=makeLand(),scene=new Scene(),dawn=daybreak(),grain=new Texture();
  shapeTeaSpur(hill);
  for(let s=12000;s<=ridgeEnd;s+=2){
   for(const offset of [-rim(s,-1),0,rim(s,1)]){
    const p=point(s,offset);
    expect(hill.at(p.x,p.z)).toBe(land.at(p.x,p.z));
   }
  }
  const roots:Vector3[]=[];
  const plant=(p:Vector3)=>{roots.push(p);};
  const grove=surveyGrove(plant);
  upperTeaGarden(scene,hill,grove,grow(scene,hill,grove,orchardLight(dawn,grain)),cliffLight(dawn,grain));
  expect(roots.length).toBeGreaterThan(0);
  expect(roots.every(p=>hill.clear(p,5))).toBe(true);
 });
 it('joins every retaining panel to the highway lip, including after ribs and drains',()=>{
  const scene=new Scene(),art=cliffLight(daybreak(),new Texture());
  roadFootings(scene,land,art,surveyGrove());
  const key=(p:Vector3)=>p.toArray().map(Math.fround).join(',');
  const links=new Set<string>();
  for(const mesh of scene.children){
   if(!(mesh instanceof Mesh)||mesh.material!==art.concrete)continue;
   const pos=mesh.geometry.getAttribute('position'),ix=mesh.geometry.index!;
   const vertex=(i:number)=>key(new Vector3().fromBufferAttribute(pos,ix.getX(i)));
   for(let i=0;i<ix.count;i+=3)for(let j=0;j<3;j++){
    const a=vertex(i+j),b=vertex(i+(j+1)%3);
    links.add(a+';'+b);links.add(b+';'+a);
   }
  }
  const cap=(s:number)=>key(point(s,-rim(s,-1)-1.8,-.22));
  for(let s=0;s<finish;s+=2)if(hasFooting(s)){
   expect(links.has(cap(s)+';'+cap(s+2)),String(s)).toBe(true);
  }
  // The apron crosses a hollow as it returns to the existing bank.
  const end=footingSection(land,3482,MathUtils.smoothstep(8,0,18)).crag.at(-1)!;
  expect(end.y).toBeLessThanOrEqual(land.at(end.x,end.z)-.49);
 });
 it('shows one set of tea rows at a time and restores the detailed cut on returning from across the valley',()=>{
  const scene=new Scene(),cam=new PerspectiveCamera();
  const grove=surveyGrove();
  const art=orchardLight(daybreak(),new Texture()),crops=grow(scene,land,grove,art);
  teaSlopes(scene,land,true,crops);
  const rows=scene.children.filter((o):o is Mesh=>o instanceof Mesh&&o.material===art.hedge);
  expect(rows.length).toBeGreaterThan(20);
  for(let i=0;i<rows.length;i+=2){
   const near=rows[i],far=rows[i+1],g=near.geometry,h=far.geometry;
   expect(g.getAttribute('position')).toBe(h.getAttribute('position'));
   expect(h.index!.count).toBeGreaterThan(0);
   expect(h.index!.count).toBeLessThan(g.index!.count/4);
   for(const b of [g,h])expect(b.index!.array.every(j=>j<b.getAttribute('position').count)).toBe(true);
   for(const detail of [true,false,true]){
    cam.position.copy(detail?g.boundingSphere!.center:point(0,0));
    crops.update(cam);
    expect([near.visible,far.visible]).toEqual([detail,!detail]);
   }
  }
 });
});

describe('Wild Ridge H3 ravine',()=>{
 it('emits only while moving in water, keeping the two dry lines clear',()=>{
  for(const [s,side] of [[4430,-1],[4730,1]]){
   expect(sprayAmount(s,0,0)).toBe(0);
   expect(sprayAmount(s,0,60)).toBe(1);
   expect(sprayAmount(s,0,25)).toBeLessThan(1);
   for(let i=-55;i<=55;i++){
    for(let x=-10;x<=10;x++){
     const wet=surface(s+i,x).wet;
     expect(sprayAmount(s+i,x,70)>0).toBe(wet>.12);
    }
    expect(sprayAmount(s+i,side*8,70)).toBe(0);
   }
  }
 });
 it('freezes spray on pause, lets it fall away and clears it on retry',()=>{
  const scene=new Scene(),update=wheelSpray(scene),mesh=scene.children[0];
  update(4430,0,0,60,0);expect(mesh.visible).toBe(false);
  update(4431,0,0,60,.016);expect(mesh.visible).toBe(true);
  update(4431,0,0,60,.016);expect(mesh.visible).toBe(true);
  for(let i=1;i<24;i++)update(4431+i,-8,0,60,.016*(1+i));
  expect(mesh.visible).toBe(false);
  update(4730,0,0,60,1);update(4731,0,0,60,1.016);expect(mesh.visible).toBe(true);
  update(3810,0,0,0,0);expect(mesh.visible).toBe(false);
  expect(scene.children).toHaveLength(1);
 });
});

describe('Wild Ridge H3 cedar forest',()=>{
 it('supplies complete indexed or unindexed mesh attributes for the forest shaders',()=>{
  for(const shape of Object.values(cedarShapes()).flat()){
   const n=shape.getAttribute('position').count;
   for(const key of ['position','profile','uv','normal','color']){
    const a=shape.getAttribute(key);
    expect(a.count).toBe(n);
    expect(a.array.every(Number.isFinite)).toBe(true);
   }
   expect((shape.index?.count??n)%3).toBe(0);
   if(shape.index)expect(shape.index.array.every(i=>i>=0&&i<n)).toBe(true);
   expect(shape.boundingSphere!.radius).toBeGreaterThan(0);
  }
 });
});

describe('Wild Ridge H1 and H2',()=>{
 it('restores the same sun and weather at a station after a jump or retry',()=>{
  const light=daybreak(),other=daybreak();
  for(const at of [6160,8900,4405,7110,0,finish,...starts.map(([s])=>s)]){
   light.at(at);
   const sun=light.sun.clone(),weather=light.weather.clone();
   expect(light.at(at)).toBe(false);
   light.at(2950);
   light.at(at);
   expect(light.sun.equals(sun)&&light.weather.equals(weather)).toBe(true);
   other.at(at);
   expect(other.sun.equals(sun)&&other.weather.equals(weather)).toBe(true);
  }
  expect(light.at(0)).toBe(true);
  for(let s=0;s<=1150;s+=7.75)expect(light.at(s)).toBe(false);
  expect(light.at(bridge[0])).toBe(true);
  for(let s=bridge[0];s<=bridge[1];s+=3.5)expect(light.at(s)).toBe(false);
  expect(light.at(bridge[1])).toBe(false);
 });
 it('crosses the cloud between hairpins and clears before the second braking call',()=>{
  const light=daybreak(),[first,second,third]=marked.filter(b=>b.hairpin);
  let core=0,steepest=0,angle=0;
  const last=light.sun.clone(),previous=light.weather.clone();
  for(let s=0;s<=finish;s++){
   light.at(s);
   if(light.weather.z>.8)core++;
   if(light.weather.z>.15){
    expect(s).toBeGreaterThan(first.entry+first.length);
    expect(s).toBeLessThan(second.entry-286);
   }
   steepest=Math.max(steepest,previous.sub(light.weather).manhattanLength());
   angle=Math.max(angle,last.angleTo(light.sun));
   last.copy(light.sun);previous.copy(light.weather);
  }
  expect(core).toBeGreaterThan(160);
  expect(steepest).toBeLessThan(.02);
  expect(angle).toBeLessThan(.002);
  for(const turn of sharp){
   for(const lead of [286,150,100,50,0]){
    light.at(turn.entry-lead);
    expect(light.weather.z).toBeLessThan(.15);
   }
  }
  const forward=(s:number)=>{
   light.at(s);
   const {h}=sample(s);
   return light.sun.dot(new Vector3(Math.sin(h),0,-Math.cos(h)));
  };
  expect(forward(6160)).toBeLessThan(-.75);
  expect(forward(7110)).toBeGreaterThan(.90);
  expect(light.weather.w).toBeGreaterThan(.7);
  light.at(third.entry-150);
  expect(light.weather.w).toBeLessThan(.65);
 });
 it('keeps four full lanes through the braking zones and powered shoulders through both merges',()=>{
  const metres={four:0,three:0,two:0,taper:0,creek:0};
  let narrowest=Infinity,fastest=0,drag=0;
  for(let i=0;i<finish;i++){
   const s=i+.5;
   if(s>fordBed[0]&&s<fordBed[1]){metres.creek++;continue;}
   const {edge}=laneLines(s);
   metres[edge===8?'four':edge===6?'three':edge===4?'two':'taper']++;
   narrowest=Math.min(narrowest,width(s)-edge);
   fastest=Math.max(fastest,Math.abs(width(i+1)-width(i)));
   for(const side of [-1,1]){
    const x=side*(edge+4-playerEdgeReach(0));
    if(!shoulderAt(s,side))drag=Math.max(drag,surface(s,x).edge,surface(s,x).loose);
   }
  }
  expect(metres).toEqual({four:9636,three:312,two:350,taper:930,creek:772});
  expect(narrowest).toBeCloseTo(4,6);
  expect(fastest).toBeLessThan(.03);
  expect(drag).toBe(0);
  for(const s of [0,...sharp.map(b=>b.entry+b.length/2),finish]){
   expect(laneLines(s)).toEqual({edge:8,shift:0});
   expect(width(s)).toBe(12);
  }
  expect(laneLines(1800)).toEqual({edge:6,shift:2});
  expect(laneLines(9000)).toEqual({edge:4,shift:0});
  for(const b of sharp){
   const s=b.entry+b.length/2,side=b.right?-1:1;
   expect(rim(s,side)).toBeCloseTo(14.8,6);
   // The switchback flare is one paved surface, including the former apron.
   expect(surface(s,side*13).material).toBe('柏油');
  }
 });
 it('recovers from a sustained steering error on either side at race speed',()=>{
  const d=newDrive();
  // Allow the slower exits to accelerate past 230 km/h before each test.
  for(const at of [1140,5320,5990,7010,7890,11430]){
   while(d.s<at&&d.elapsed<240){
    const p=pilot(d.s,d.m,K);tick(d,1/120,p.axis,p.gas,p.brake);
   }
   expect(d.m.speed*3.6).toBeGreaterThan(230);
   for(const side of [-1,1]){
    const test=structuredClone(d);
    let furthest=0,enteredBand=false;
    // Replay 1.25 s of full lock, then let the normal controller correct.
    // No resets, lateral teleports or speed overrides.
    for(let i=0;i<520;i++){
     const p=pilot(test.s,test.m,K);
     tick(test,1/120,i<150?side:p.axis,p.gas,p.brake);
     if(shoulderAt(test.s,side)&&side*test.m.lateral>laneLines(test.s).edge)enteredBand=true;
     furthest=Math.max(furthest,side*test.m.lateral);
    }
    expect(furthest).toBeGreaterThan(8);
    expect(test.hits).toBe(0);
    // A new high-speed shoulder can now lie inside this recovery path.
    if(enteredBand)expect(test.gravel-d.gravel).toBeLessThan(1.25);
    else expect(test.gravel).toBe(d.gravel);
    expect(test.verge.loss).toBe(0);
    expect(surface(test.s,test.m.lateral).edge).toBe(0);
    expect(Math.abs(test.m.lateral)).toBeLessThan(4);
   }
  }
 });
 it('takes the upper road around the tea fields without another timed bend',()=>{
  const land=makeLand();
  expect(marked.every(b=>b.entry+b.length<finish)).toBe(true);
  expect(sample(finish).g).toBe(0);
  for(let s=finish;s<=ridgeEnd;s+=2){
   for(const x of [-width(s),0,width(s)]){
    const v=point(s,x);
    expect(v.y-land.at(v.x,v.z)).toBeGreaterThan(1);
   }
   expect(Math.abs(sample(s).g)).toBeLessThan(.13);
  }
  for(let s=11860;s<=11980;s+=10){
   const view=chaseView(s,land);
   const first=view(point(finish+145)),hill=view(point(finish+297));
   expect(first.x).toBeGreaterThan(.06);
   expect(hill.x).toBeLessThan(-.03);
   expect(hill.y).toBeGreaterThan(first.y+.04);
   if(s>=11965){
    expect(first.x).toBeLessThan(view(point(finish,7)).x);
    expect(hill.y).toBeLessThan(view(point(finish,0,6.65)).y);
   }
  }
 });
 it('keeps the route, both recoverable edges and the deck above the same valley',()=>{
  const land=makeLand();
  let clear=Infinity,span=Infinity,grade=0,step=0;
  for(let s=0;s<=finish;s++){
   const p=sample(s);
   grade=Math.max(grade,Math.abs(p.g));
   step=Math.max(step,point(s).distanceTo(point(s-1)));
   for(const sign of [-1,1])for(const r of [0,.5,.9,1]){
    const v=point(s,sign*rim(s,sign)*r);
    clear=Math.min(clear,v.y-land.at(v.x,v.z));
    if(s>bridge[0]+35&&s<bridge[1]-35)span=Math.min(span,v.y-land.at(v.x,v.z));
   }
  }
  expect(clear).toBeGreaterThan(1.5);
  expect(span).toBeGreaterThan(20);
  const middle=point((bridge[0]+bridge[1])/2);
  expect(middle.y-land.at(middle.x,middle.z)).toBeGreaterThan(300);
  expect(grade).toBeLessThan(.12);
  expect(step).toBeLessThan(1.01);
  expect(width(9000)).toBeLessThan(width(8400));
  expect(sections.map(([s])=>sample(s).y)).toEqual([850,760,600,620,870,900]);
  expect(sample(finish).y).toBe(1020);
 });
 it.each([false,true])('keeps chevrons clear and reveals the rear opening by parallax, H2 = %s',compose=>{
  const scene=new Scene(),ray=new Raycaster();
  ancientTrail(scene,makeLand(),compose);scene.updateMatrixWorld(true);
  function clear(eye:Vector3,target:Vector3){
   ray.set(eye,target.clone().sub(eye).normalize());
   ray.far=eye.distanceTo(target)-.01;
   return !ray.intersectObjects(scene.children,false).length;
  }
  const entry=marked.find(b=>Math.round(b.entry)===4533)!.entry;
  for(const s of [4340,4360,4380,4400])for(const x of [-8,0,8]){
   const eye=point(s-6.57,x*.95,2.39);
   for(const delta of [-24,-3,19,43]){
    const at=entry+delta;
    const board=guidePoint(at,1);board.y+=2.35;
    expect(clear(eye,board)).toBe(true);
   }
  }
  const beyond=gate(0,3.8,21);
  expect(clear(point(8180,0,2.39),beyond)).toBe(false);
  for(const s of [8800,8860,8900,8950])expect(clear(point(s-6.57,0,2.39),beyond)).toBe(true);
 });
 it.each([[false,false],[true,false],[true,true]])('keeps cut faces beyond the uphill rail and overhead rock above the chase camera, H2 = %s H3 = %s',(compose,detailed)=>{
  const land=makeLand();
  let headroom=Infinity,margin=Infinity;
  for(let s=1528;s<=3624;s+=compose?2:4){
   const road=sample(s);
   for(let j=0;j<15;j++){
    const v=wallPoint(land,s,j,compose,detailed);
    const x=(v.x-road.x)*Math.cos(road.h)+(v.z-road.z)*Math.sin(road.h);
    const clearance=v.y-road.y-x*road.bank;
    if(x<rim(s,1))headroom=Math.min(headroom,clearance);
    if(clearance<4)margin=Math.min(margin,x-rim(s,1));
   }
  }
  expect(headroom).toBeGreaterThan(6);
  expect(headroom).toBeLessThan(15);
  expect(margin).toBeGreaterThan(1);
 });
 it('keeps both dry shelves wide enough for the entire car and models a wet crossing',()=>{
  for(let s=4200;s<=5000;s++){
   expect(rim(s,-1)+rim(s,1)).toBeGreaterThanOrEqual(24);
   if(s>=4340&&s<=4840)expect(width(s)).toBeCloseTo(10.9,8);
  }
  for(const [s,side] of [[4430,-1],[4730,1]]){
   expect(surface(s,0).wet).toBe(1);
   for(let i=-40;i<=40;i++){
    expect(surface(s+i,side*6.9).wet).toBe(0);
    expect(rim(s+i,side)).toBeGreaterThan(9.5);
   }
   const runAt=(x:number)=>{
    const d=newDrive(s-9);d.m.speed=55;d.m.lateral=x;
    for(let i=0;i<36;i++)tick(d,1/120,0,0,0);
    return d;
   };
   expect(runAt(0).m.speed).toBeLessThan(runAt(side*8.1).m.speed-1);
  }
 });
 it('holds each linked call until the apex and leaves time for the reversal',()=>{
  const linked=marked.filter(b=>b.linked);
  expect(linked.map(b=>b.entry+b.length/2)).toEqual([9780,10010]);
  for(const bend of linked){
   const at=bend.entry+bend.length/2;
   expect(bendAt(at-.01)).toBe(bend);
   const next=bendAt(at)!;
   expect(next.right).toBe(!bend.right);
   expect(next.entry-at).toBeGreaterThan(150);
  }
  expect(bendAt(10150)?.linked).toBe(false);
 });
 it('opens once after peak curvature and rejoins the H3 scenery at the same station',()=>{
  // Surveyed 12 m beyond each original exit on v0.12.90. Keep later landmarks
  // in place even when a small change in heading would accumulate over 12 km.
  for(const [center,x,z,h] of [
   [1520,1448.3856,266.1187,3.2379705],[2430,1120.8326,983.9089,2.2143690],
   [2760,1272.1415,1213.8481,3.8633580],[3200,1120.0863,1554.1837,1.9373163],
   [5740,3179.6264,1767.2643,-1.2365814],[6760,2492.3438,1331.1184,1.7688240],
   [7740,3233.9343,1252.9768,-1.1693859],[11220,3318.1959,-81.2086,-.5667983],
  ]){
   const b=sharp.find(b=>b.entry+b.length/2===center)!;
   const end=b.entry+b.length,anchor=sample(Math.ceil(end+12));
   expect(Math.hypot(anchor.x-x,anchor.z-z)).toBeLessThan(.01);
   expect(anchor.h).toBeCloseTo(h,6);
   const arc=K.slice(Math.ceil(b.entry),Math.ceil(end+12)+1).map(Math.abs);
   const peak=arc.indexOf(Math.max(...arc)),where=peak/b.length;
   expect(where).toBeLessThan(center===6760?.70:.50);
   if(center===6760)expect(where).toBeGreaterThan(.60);
   expect(arc.slice(peak+1).every((v,i)=>v<=arc[peak+i]+1e-12)).toBe(true);
   expect(arc.at(-1)).toBe(0);
  }
 });
 it('rewards controlled braking and provides acceleration between the hairpins',()=>{
  const {d,apex,clearance,braking,approachBraking,approachSpeed,lines}=run(0),pinned=run(0,true);
  for(const center of [1520,2430,2760,3200,5740,6760,7740,11220]){
   expect(lines.get(center)!.power).toBeGreaterThan(.8);
  }
  const targets=[1520,2430,2760,3200,5740,6760,7740,9780,10250,11220];
  // The short left between the tea rights can be driven on a lift.
  expect([...braking].filter(s=>s!==10010)).toEqual(targets);
  expect(approachBraking).toBe(false);
  expect(approachSpeed).toBeGreaterThan(270);
  expect([...pinned.impacts]).toEqual(targets);
  expect(d.clock.outcome).toBe('finish');
  expect(d.clock.events.map(e=>e.at)).toEqual([2200,4200,5000,8400,9600,finish]);
  expect(d.hits).toBe(0);
  expect(clearance).toBeGreaterThan(.25);
  expect(d.peak*3.6).toBeGreaterThan(295);
  expect(apex[1]).toBeLessThan(apex[0]);expect(apex[0]).toBeLessThan(apex[2]);
  expect(pinned.d.hits).toBeGreaterThan(0);
  expect(pinned.d.elapsed).toBeGreaterThan(d.elapsed);
  expect(pinned.clearance).toBeGreaterThanOrEqual(-1e-5);
 });
 it('rewards taking a wide line without rewarding full throttle against the barriers',()=>{
  const line=racingPilot(turns,isSharp),fast=run(0,false,line),pinned=run(0,true,line);
  expect(fast.d.clock.outcome).toBe('finish');
  expect(fast.d.hits).toBe(0);
  expect(fast.clearance).toBeGreaterThan(1);
  expect(fast.approachBraking).toBe(false);
  const [first,second,third]=[5740,6760,7740].map(s=>fast.lines.get(s)!);
  for(const center of [1520,2430,2760,3200,5740,6760,7740,11220]){
   expect(fast.lines.get(center)!.power).toBeGreaterThan(.9);
  }
  expect(second.power).toBeLessThan(first.power);
  expect(first.power).toBeLessThan(third.power);
  expect(second.slowest).toBeLessThan(first.slowest-15);
  expect(third.slowest).toBeGreaterThan(second.slowest+20);
  expect(second.at).toBeGreaterThan(6760+30);
  expect(third.at).toBeLessThan(7740-30);
  expect(fast.lines.get(9780)!.max).toBeGreaterThan(5);
  expect(fast.lines.get(10010)!.min).toBeLessThan(-4);
  expect(fast.lines.get(10250)!.max).toBeGreaterThan(5);
  expect(pinned.impacts.size).toBeGreaterThanOrEqual(10);
  expect(pinned.d.elapsed-fast.d.elapsed).toBeGreaterThan(5);
 });
 it('does not advance a retry past the last visited start',()=>{
  expect(retryAt(5010)).toBe(3810);
  expect(retryAt(5180)).toBe(5180);
  for(const [s] of starts){
   expect(retryAt(s)).toBe(s);
   const {d}=run(s);
   expect(d.clock.outcome).toBe('finish');
   expect(d.hits).toBe(0);expect(d.start).toBe(s);
  }
 });
 it('does not bounce repeatedly or pass through the wall under sustained steering',()=>{
  const d=newDrive(5180);
  let clearance=Infinity;
  for(let i=0;i<120*50;i++){
   tick(d,1/120,1,1,0);
   const m=d.m;
   clearance=Math.min(clearance,rim(d.s,Math.sign(m.lateral))-Math.abs(m.lateral)-playerEdgeReach(m.heading+m.rotation));
  }
  expect(clearance).toBeGreaterThanOrEqual(-1e-5);
  expect(d.s).toBeGreaterThan(5900);
  expect(d.hits).toBeGreaterThan(0);
  expect(d.hits).toBeLessThan(30);
 });
});
