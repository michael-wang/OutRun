import {describe,it,expect,vi} from 'vitest';
import {point,sample,turns,finish,under,crossing,tower,half,laneWidth,checkpoints,banks,crossfall,opening} from '../src/homeward/route';
import {preset} from '../src/homeward/shoulder-settings';
import {tick,newDrive} from '../src/homeward/drive';
import {MathUtils,Object3D,InstancedMesh,Quaternion,Scene,Vector3} from 'three';
import {present as concreteContact} from '../src/homeward/d12/blocks';
import {visible as visibleConcrete} from '../src/homeward/d12/spacing.js';
import {strait} from '../src/homeward/strait';
import {mountainStation} from '../src/homeward/mountain-station';
import {busLoop,busX,courtY,pickupAt,stationTerrace} from '../src/homeward/station-terrace';
import {meadow} from '../src/homeward/meadow';
import {twinCreeks} from '../src/homeward/twin-creeks';
import {highlands} from '../src/homeward/highlands';
import {Group,Mesh,PerspectiveCamera,type WebGLRenderer} from 'three';
import {stationRamps} from '../src/homeward/places';
import {model} from '../src/homeward/world';
import {countryside} from '../scripts/homeward/countryside';
import {portLanes} from '../scripts/homeward/settlement';
import {land} from '../scripts/homeward/land';
import {Kit,type Label} from '../src/homeward/kit';
import {lighting,rainfront,streetPower} from '../src/homeward/day';
import {depressions,reflectionLayer,shower} from '../src/homeward/shower';
import {CarRain} from '../src/homeward/car-rain';
import {sweptPuddle} from '../src/coast-farm-spray';
import {access,guard,gateFoot,passing,bridgeCycle,bridgePath,pathHeight,runoffs,dirt,streetLights,laneOffset,lanes,rim} from '../src/homeward/network';
import {traffic,scooterLine} from '../src/homeward/traffic';
import {stages} from '../src/racing-stages';
import {OVERSPEED_SAFETY_LIMIT} from '../src/arcade/flow-driving';
import {isletArt} from '../scripts/homeward/islet-art';
import {postcards} from '../scripts/homeward/postcards';
import {closest} from '../scripts/homeward/land';

describe('Homeward full art journey',()=>{
 it('prepares hidden opponents and deliveries in the wet-road pass before driving',async()=>{
  vi.stubGlobal('matchMedia',()=>({matches:false}));
  try{
   const scene=new Scene(),camera=new PerspectiveCamera(),shadowMap={enabled:true};
   const coach=new Group(),rival=new Group(),truck=new Group(),mirrored:Object3D[]=[];
   rival.visible=truck.visible=false;
   let target:unknown=null,alpha=1,rendered=0;
   const renderer={
    shadowMap,getClearAlpha:()=>alpha,setClearAlpha:(n:number)=>{alpha=n},
    setRenderTarget:(t:unknown)=>{target=t},render:()=>{rendered++},
    async compileAsync(object:Object3D,view:PerspectiveCamera,world:Scene){
     expect(world).toBe(scene);
     if(view===camera){
      // The grid needs to go from a mirror to a shadowed main frame once.
      expect(mirrored).toHaveLength(0);expect(target).toBeNull();
      expect(shadowMap.enabled).toBe(true);return;
     }
     expect(view.layers.isEnabled(reflectionLayer)).toBe(true);
     expect(target).toBeTruthy();expect(shadowMap.enabled).toBe(false);
     mirrored.push(object);
    }
   } as unknown as WebGLRenderer;
   const weather=shower(scene,renderer);
   await weather.warm(camera,10620,coach,rival,truck);
   expect(mirrored).toEqual([coach,rival,truck]);
   expect(rendered).toBe(1);expect(target).toBeNull();
   expect(shadowMap.enabled).toBe(true);expect(alpha).toBe(1);
   expect(rival.visible||truck.visible).toBe(false);
   mirrored.length=0;
   await weather.warm(camera,12700,coach,undefined,truck);
   expect(mirrored).toEqual([coach,truck]);
  }finally{vi.unstubAllGlobals()}
 });
 it.each([true,false])('keeps grass identical to a fresh view through gaps, jumps and retries (compact=%s)',compact=>{
  const p=point(5600),x0=Math.floor(p.x/5)*5,z0=Math.floor(p.z/5)*5;
  const cells=[0,0];
  for(let x=x0-330;x<=x0+330;x+=5)for(let z=z0-330;z<=z0+330;z+=5){
   cells.push(x,p.y,z,0x228833);
  }
  cells[0]=(cells.length-2)/4;
  const ground=Float32Array.from(cells);
  function start(){
   const scene=new Scene(),update=meadow(scene,ground,{shade(){}},compact);
   return (s:number)=>{
    update(s,0);
    const m=scene.children[0] as InstancedMesh;
    return [m.count,m.visible,m.instanceMatrix.array.slice(0,m.count*16),
     m.count?m.instanceColor!.array.slice(0,m.count*3):null] as const;
   };
  }
  const advance=start();
  expect(advance(5472)[0]).toBeGreaterThan(0);
  for(const s of [5488,5492,5520,5584,5600,5696,5712,5808,0,5584,5472,5488]){
   expect(advance(s)).toEqual(start()(s));
  }
 });
 it('keeps new terrain props clear of the racing line and the gallery ceiling high',()=>{
  const labels:Label[]=[],violations:number[][]=[];
  let count=0;
  const k=new Kit(v=>{
   const [, ,x,y,z]=v;
   if(!v.every(Number.isFinite))throw new Error('invalid scenery');
   count++;
   const d=closest(x,-z);
   if(d.s>0&&d.s<finish&&d.dist<11.9&&y-d.high<5&&y-d.high>-.55)violations.push([d.s,d.dist,y-d.high]);
  },undefined,0,t=>labels.push(t));
  postcards(k);isletArt(k);countryside(k);portLanes(k);
  expect(count).toBeGreaterThan(1000);
  expect(violations.slice(0,3)).toEqual([]);
  const label=labels.find(t=>t.text==='雲 頂 水 塔')!;
  const view=point(9215).sub(new Vector3(label.x,label.y,label.z)).normalize();
  expect(view.dot(new Vector3(-Math.sin(label.angle),0,Math.cos(label.angle)))).toBeGreaterThan(.9);
 });
});

describe('Homeward harbour and mountain art',()=>{
 it('streams the farms and tea street in overlapping sight lines, disposing retired batches on jumps',()=>{
  const scene=new Scene(),update=highlands(scene,model,[],true);
  update(7400);expect(scene.children).toHaveLength(0);
  update(9160);
  const farm=scene.children[0],board=farm.children.at(-1) as Mesh;
  let freed=0;
  board.geometry.addEventListener('dispose',()=>freed++);
  if(Array.isArray(board.material))throw new Error("Expected a single board material");
  board.material.addEventListener('dispose',()=>freed++);
  const instances=farm.children[0] as InstancedMesh;
  instances.addEventListener('dispose',()=>freed++);
  update(9450);expect(scene.children).toHaveLength(2);
  expect(scene.children[0]).toBe(farm);
  update(10260);expect(freed).toBe(3);
  expect(scene.children.map(g=>g.name)).toEqual(['雲頂 · 山谷牧場']);
  update(11740);expect(scene.children.map(g=>g.name)).toEqual(['望海 · 茶寮']);
  update(12980);expect(scene.children.map(g=>g.name)).toEqual(['望海 · 茶莊','望海 · 雨中茶村']);
  const village=scene.children[1];
  update(14160);expect(scene.children).toEqual([village]);
  update(15110);expect(scene.children).toHaveLength(0);
  update(9100);expect(scene.children[0].name).toBe(farm.name);expect(scene.children[0]).not.toBe(farm);
 });
 it('leaves both carriageway and old-street lane free of new plots and farm props',()=>{
  const scene=new Scene();
  let main=Infinity,branch=Infinity;
  const update=twinCreeks(scene,draw=>{
   draw(new Kit(([,,x,_y,z,w,h,d,qx,qy,qz,qw])=>{
    const rotation=new Quaternion(qx,qy,qz,qw);
    for(const i of [-.5,.5])for(const j of [-.5,.5])for(const t of [-.5,.5]){
     const p=new Vector3(i*w,t*h,j*d).applyQuaternion(rotation);
     const {s,side,dist}=closest(x+p.x,-z-p.z),lane=access(s,Math.sign(side));
     main=Math.min(main,dist-rim(s,Math.sign(side)));
     if(lane!==undefined)branch=Math.min(branch,Math.abs(dist-lane));
    }
   }));
   return new Group();
  },()=>new Mesh(),false);
  update(5420);update(6460);update(7650);
  expect(main).toBeGreaterThan(2);
  expect(branch).toBeGreaterThan(laneWidth/2+1);
 });
});

describe('Homeward station approaches',()=>{
 it('fits the two-way driveway and brings the coach alongside the boarding kerb',()=>{
  const loop=busLoop();
  for(const v of [loop[0],loop.at(-1)!]){
   for(const z of [v.z-v.left,v.z+v.right])expect(guard(pickupAt-z,1)).toBe(false);
   expect(Math.abs(point(pickupAt).y+courtY(v.z)-point(pickupAt-v.z).y)).toBeLessThan(.05);
  }
  for(const z of [-8,12]){
   expect(loop.find(v=>v.z===z&&v.x===busX)).toMatchObject({dx:0,dz:1,right:1.69});
  }
  const g=stationTerrace();
  g.computeBoundingBox();
  expect(g.boundingBox!.min.x).toBeGreaterThan(12.39);
  expect(g.index!.count/3).toBeLessThan(700);
  g.dispose();
 });
 it('reuses the prepared tea street at the reveal and frees it after the station',()=>{
  const scene=new Scene();
  const update=mountainStation(scene,model,[],()=>new Mesh());
  update(0);
  const street=scene.getObjectByName('站前 · 茶街')!;
  expect(street.visible).toBe(false);
  update(13420);
  expect(scene.getObjectByName(street.name)).toBe(street);
  expect(street.visible).toBe(true);
  update(16000);
  expect(street.parent).toBeNull();
 });
 it('eases both ramp mouths along the auxiliary lane and clears ground at both verges',()=>{
  for(const {at,dir,curve} of stationRamps()){
   const p=point(at,access(at,1)!, .016);
   expect(curve.v0.distanceTo(p)).toBeLessThan(.001);
   const incoming=p.sub(point(at-dir*4,access(at-dir*4,1)!, .016));
   expect(curve.getTangentAt(0).angleTo(incoming)).toBeLessThan(.021);
   let prev=curve.getTangentAt(0);
   for(let i=0;i<=100;i++){
    const t=i/100,v=curve.getTangentAt(t),p=curve.getPointAt(t);
    expect(prev.angleTo(v)*100/curve.getLength()).toBeLessThan(.04);
    prev=v;
    for(const side of [-1,1]){
     const w=side*(2.37+1.28*t);
     expect(p.y-land(p.x-v.z*w,-p.z-v.x*w)).toBeGreaterThan(.12);
    }
   }
  }
 });
});

describe('Homeward bridge art sample',()=>{

 it('streams and retires the pylon, cable sockets and deck lights on retries',()=>{
  const scene=new Scene(),update=strait(scene,model);
  update(12700);
  expect(scene.children).toHaveLength(0);
  update(tower-160);
  const count=scene.children.length;
  expect(count).toBeGreaterThan(2);
  let batches=0,disposed=0;
  scene.traverse(o=>{
   if(o instanceof InstancedMesh){
    batches++;
    o.addEventListener('dispose',()=>disposed++);
    expect(o.instanceMatrix.array.every(Number.isFinite)).toBe(true);
   }
  });
  expect(batches).toBeGreaterThan(0);
  update(tower-160);
  expect(scene.children).toHaveLength(count);
  update(18520);
  expect(scene.children).toHaveLength(0);
  expect(disposed).toBe(batches);
  update(tower-160);
  expect(scene.children).toHaveLength(count);
  update(0);
  expect(scene.children).toHaveLength(0);
 });
});

describe('Homeward greybox',()=>{
 it('lists Homeward as a race, requiring baked data in development',()=>{
  expect(stages.map(v=>v.id)).toEqual(['homeward','coast','city','canyon']);
  expect(stages.filter(v=>v.enter).map(v=>v.id)).toEqual(['coast','city','canyon']);
  expect(stages.filter(v=>!v.underConstruction).map(v=>v.id)).toEqual(['homeward']);
  expect(finish*.85/OVERSPEED_SAFETY_LIMIT).toBeGreaterThan(180);
  expect(turns.length).toBe(44);
  let end=0;
  for(const [m,l,a] of turns){
   expect(m-l/2).toBeGreaterThan(end);
   expect(sample(m).k).toBeCloseTo(a*Math.PI/180/(l*.78),8);
   // The inside rail must retain at least 84% of centreline spacing even on
   // the tightest hairpin. The running lanes retain at least 89%.
   expect(1-Math.abs(sample(m).k)*rim(m,Math.sign(a))).toBeGreaterThan(.84);
   expect(Math.abs(sample(m).k)*(rim(m)-laneWidth)).toBeLessThan(.11);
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
 it('preserves normal full-width shoulders and the approved two-lane D12 island taper',()=>{
  expect(laneWidth).toBe(4);
  let four=0,islandReplacement=0;
  for(let s=0;s<finish;s+=4){
   const {edge,t,extra}=lanes(s);
   if(edge===half)four+=4;
   const coastal=MathUtils.smoothstep(s,18556,18712)-MathUtils.smoothstep(s,20716,20996);
   if(coastal>0&&t===0&&extra===0)islandReplacement+=4;
   if(Math.abs(edge*2-(laneWidth*(4-t+2*extra+2)-11*coastal))>1e-6||Math.abs(edge-rim(s+4))>(coastal>0?.22:.16))
    throw Error('cross section at '+s);
  }
  expect(four+islandReplacement).toBeGreaterThan(finish*2/3); expect(four).toBeGreaterThan(12000);
  for(const [start,open,merge,end] of passing){
   for(const s of [start,end])expect(rim(s)).toBe(12);
   for(const s of [open,merge]){
    expect(rim(s)).toBe(16);
    expect(laneOffset(s,-7.2)).toBeCloseTo(-10);
    expect(laneOffset(s,2.4)).toBeCloseTo(2);
   }
  }
  expect(rim(10000)).toBe(12);
  expect(rim(19350)).toBe(6.5); // Two 4 m lanes plus 2.5 m pavement on both sides.
  expect(rim(18556)).toBe(12);expect(rim(20996)).toBe(12);
  for(const s of [18960,18964,18968])expect(concreteContact(s,1)||concreteContact(s,-1)).toBe(true);
  expect([18960,18964,18968].filter(visibleConcrete)).toEqual([18960]);
 });
 it('favours the outer right lane with a few inner riders and individual corrections',()=>{
  const riders=traffic.filter(a=>a[3]==='scooter');
  const outer=riders.filter(a=>a[1]>5);
  expect(outer.length/riders.length).toBeGreaterThan(.8);
  expect(outer.length/riders.length).toBeLessThan(.93);
  const lines=outer.map(([at,d])=>scooterLine(1200,d,at));
  expect(Math.max(...lines)-Math.min(...lines)).toBeGreaterThan(1.25);
  for(const [at,d] of riders)for(const s of [1200,4600,16000,21200]){
   const x=scooterLine(s,d,at);
   expect(Math.abs(x-laneOffset(s,d))).toBeLessThan(.261);
   expect(Math.abs(x-scooterLine(s+1,d,at))).toBeLessThan(.009);
   expect(Math.abs(x)).toBeLessThan(rim(s)-laneWidth);
  }
 });
 it('keeps pavement clear through the old-street turn at 6.52 km',()=>{
  let prev=access(6360,1)!;
  for(let s=6362;s<=6672;s+=2){
   const d=access(s,1)!;
   expect(d-prev).toBeGreaterThanOrEqual(0);expect(d-prev).toBeLessThan(.62);
   for(const edge of [-1.82,0,1.82]){
    const p=point(s,d+edge);
    expect(land(p.x,-p.z)).toBeLessThan(p.y);
   }
   prev=d;
  }
  expect(prev).toBeCloseTo(78);expect(access(6673,1)).toBeUndefined();
 });
 it('raises the outside edge gradually, and returns to level before bridge decks',()=>{
  expect(banks).toHaveLength(16);
  const coast=new Map([[18830,.022],[19350,-.025],[19800,-.036],[20220,-.066],[20610,-.034]]);
  for(const {s,slope} of banks){
   if(coast.has(s))expect(slope).toBe(coast.get(s));
   else{
    expect(Math.atan(Math.abs(slope))*180/Math.PI).toBeGreaterThan(7.5);
    expect(sample(s).k*slope).toBeLessThan(0);
   }
   expect(point(s,6).y-point(s,-6).y).toBeCloseTo(12*slope);
  }
  for(let s=1;s<=finish;s++){
   const bank=crossfall(s);
   // Constrain the rate of roll and the maximum inclination independently.
   if(Math.abs(bank)>.25||(opening(s)&&bank!==0)||Math.abs(bank-crossfall(s-1))>.0032)
    throw Error('invalid bank transition at '+s);
  }
 });
 it('separates the bridge cycle deck from traffic, fixtures and the cable anchors',()=>{
  for(let s=15520;s<=17485;s+=4){
   const d=bridgeCycle(s);
   if(d-2.08<rim(s)+.65||d+2.2>21.1||Math.abs(d-bridgeCycle(s+4))>.13)
    throw Error('cycle track at '+s);
  }
  for(const s of [bridgePath.start,bridgePath.end])expect(pathHeight(s)).toBe(0);
  expect(pathHeight(tower)).toBeGreaterThan(.5);
  for(const s of [...checkpoints,finish])for(const side of [-1,1]){
   const foot=gateFoot(s,side);
   expect(foot-.36).toBeGreaterThan(rim(s,side));
   if(s>=15520&&s<=17485){
    expect(foot-.36).toBeGreaterThan(bridgeCycle(s)+2.2);
    expect(foot+.36).toBeLessThan(rim(s)+6.22);
   }
  }
  for(const {x,s,on} of streetLights()){
   if(!on||s<15520||s>17485)continue;
   expect(Math.abs(x)).toBeGreaterThan(rim(s));
   expect(Math.abs(x)).toBeLessThan(rim(s)+.7);
  }
 });
 it('keeps asphalt fast and applies loose surface drag only on the outside of selected bends',()=>{
  for(const {s,side,width} of runoffs){
   expect(side*sample(s).k).toBeLessThan(0);
   expect(dirt(s,-side)).toBe(0);
   const paved=lanes(s).edge;
   expect(rim(s,side)).toBeCloseTo(paved+width);
   expect(rim(s,-side)).toBe(paved);
   expect(point(s,side*(paved+width)).y-point(s,side*paved).y).toBeCloseTo(side*width*sample(s).bank);
  }
  const probe=(x:number,legacy=false)=>{
   const tuning=preset(legacy);
   const d=newDrive(8450);d.m.speed=300/3.6;d.m.lateral=x;
   for(let i=0;i<42;i++)tick(d,1/120,0,1,0,tuning);
   expect(d.impacts).toBe(0);
   return d;
  };
  const clean=probe(0),paved=probe(9),soil=probe(13);
  expect(paved.shoulder).toBeGreaterThan(.3);
  expect(paved.m.speed).toBeCloseTo(clean.m.speed,2);
  expect(paved.dirtTime).toBe(0);
  expect(soil.dirtTime).toBeGreaterThan(.3);
  const original=probe(13,true);
  expect(original.m.speed).toBeLessThan(paved.m.speed-7);
  expect(soil.m.speed).toBeLessThan(paved.m.speed-5);
  expect(soil.m.speed).toBeGreaterThan(original.m.speed);
 });
 it('keeps lighting continuous through checkpoints and reconstructs a section without history',()=>{
  const a=lighting(),b=lighting();
  for(const s of [...checkpoints,20380]){
   a.at(s-.1);b.at(s+.1);
   expect(a.sun.distanceTo(b.sun)).toBeLessThan(.001);
   expect(a.horizon.r).toBeCloseTo(b.horizon.r,4);
  }
  a.at(0);expect(a.sun.x).toBeGreaterThan(.8);
  expect(a.at(3000).haze).toBeCloseTo(b.at(3800).haze,9);
  expect(a.sun.distanceTo(b.sun)).toBeLessThan(1e-8);
  a.at(6200);b.at(8400);expect(a.sun.y-b.sun.y).toBeGreaterThan(.26);
  a.at(11030);expect(a.sun.y-b.sun.y).toBeGreaterThan(.20);
  expect(a.at(5000).haze).toBeGreaterThan(b.at(3400).haze);
  a.at(15730);expect(a.sun.x).toBeLessThan(-.8);
  expect(a.at(finish).day).toBeLessThan(.5);
  expect(a.at(13700)).toEqual(lighting().at(13700));
 });
 it('retains beads under cover, respects pause and drains with time and travel',()=>{
  const coat=new CarRain();
  const wet=coat.update(14280,0,0,1,true).clone();
  expect(wet.x).toBe(1);
  const shelter=coat.update(14310,1,30,0,true).clone();
  expect(shelter.x).toBeGreaterThan(.9);
  expect(shelter.x).toBeLessThan(wet.x);
  expect(shelter.y).toBe(0);
  expect(shelter.z).toBeGreaterThan(wet.z);
  expect(coat.update(14310,1,30,0,true)).toEqual(shelter);
  const idle=coat.update(14310,2,0,0,true).x;
  expect(idle).toBeLessThan(shelter.x);
  expect(shelter.x-idle).toBeLessThan(wet.x-shelter.x);
  expect(coat.update(15820,33,50,0,true).x).toBe(0);
  coat.update(14280,0,15,1,true);
  expect(coat.update(14280,0,15,0,false).x).toBe(0);
  coat.update(14280,0,15,1,true);
  coat.reset();
  expect(coat.update(13040,0,0,0,true).x).toBe(0);
 });
 it('leaves the gallery sheltered, dries gradually, and supports a completely dry repeat',()=>{
  const sky=lighting();
  for(let s=0;s<=finish;s+=10){
   const {cloud,rain,wet}=rainfront(s);
   if(Math.min(cloud,rain,wet)<-1e-6||Math.max(cloud,rain,wet)>1.000001)
    throw Error('invalid shower at '+s);
  }
  expect(rainfront(12650).rain).toBeGreaterThan(.2);
  expect(rainfront(13040).rain).toBe(0);
  expect(rainfront(13820).rain).toBe(1);
  expect(rainfront(15200).rain).toBe(0);
  expect(streetPower(12000,true)).toBe(0);
  expect(streetPower(13700,true)).toBeCloseTo(.49,1);
  expect(streetPower(13700,false)).toBe(0);
  expect(streetPower(15200,true)).toBe(1);
  expect(streetPower(17780,false)).toBe(1);
  expect(rainfront(17700).wet).toBeGreaterThan(.65);
  expect(rainfront(19350).wet).toBeCloseTo(0);
  expect(rainfront(21400).wet).toBeGreaterThan(.45);
  expect(rainfront(13770,false)).toEqual({rain:0,cloud:0,wet:0});
  expect(sky.at(13900,true).haze).toBeGreaterThan(sky.at(13900,false).haze);
  expect(sky.at(15730,true)).toEqual(sky.at(15730,false));
 });
 it('samples actual ruts along a moving wheel even when both ends miss the puddle',()=>{
  const mask=depressions();
  let wet=0,skipped=0;
  for(let s=13400;s<14900;s++){
   const x=.86;
   if(mask.at(s,x)>.5)wet++;
   if(mask.at(s,x)||mask.at(s+10,x))continue;
   const contact=sweptPuddle({distance:s,x},{distance:s+10,x},mask.at);
   if(contact.water>=.35)skipped++;
  }
  expect(wet).toBeGreaterThan(10);expect(wet).toBeLessThan(450);
  expect(skipped).toBeGreaterThan(0);
  expect(mask.at(14000,-2)).toBe(mask.at(15024,-2));
  expect(mask.at(14000,14)).toBe(0);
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
  'keeps a clean braking line at T%i where full throttle runs wide',(turn,target)=>{
  const [center,len]=turns[turn-1],entry=center-len/2;
  // Both runs have the same starting speed, steering feedback and initial position.
  function corner(late:boolean,tuning=preset()){
   const d=newDrive(entry-196);d.m.speed=300/3.6;
   let slide=0,lat=0;
   while(d.s<center+len/2+20&&d.elapsed<10){
    const m=d.m,k=sample(d.s+m.speed*.17).k;
    const brake=!late&&m.speed*3.6>target&&d.s<center+50;
    const u=m.speed**2*k/(17+m.slideBlend*37)-1.9*m.heading-.023*m.lateral;
    const raw=Math.sign(u)*(.055+.945*Math.min(1,Math.abs(u))**(1/1.28));
    tick(d,1/120,raw,brake?0:1,brake?1:0,tuning);
    slide=Math.max(slide,Math.abs(m.rotation));lat=Math.max(lat,Math.abs(m.lateral));
   }
   expect(d.s).toBeGreaterThan(center+len/2);
   return {hits:d.impacts,slide,lat,dirt:d.dirtTime,shoulder:d.shoulder};
  }
  const good=corner(false),miss=corner(true);
  expect(good.slide).toBeGreaterThan(.21);expect(good.hits).toBe(0);
  expect(good.shoulder).toBe(0);
  // At T39 the 6.5 m paved edge is followed by a 5 m runoff.
  // The stronger correction can start while still sliding over it.
  expect(corner(true,preset(true)).lat).toBeGreaterThan(10);
  if(turn===39)expect(miss.lat).toBeGreaterThan(lanes(center).edge+3);
  else expect(miss.lat).toBeGreaterThan(10);
  expect(miss.shoulder).toBeGreaterThan(0);
  if([15,25,41].includes(turn))expect(miss.hits).toBeGreaterThan(0);
  if(turn===39||turn===41)expect(miss.dirt).toBeGreaterThan(.1);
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
