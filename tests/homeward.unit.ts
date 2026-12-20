import {describe,it,expect,vi} from 'vitest';
import {point,sample,turns,finish,under,crossing,tower,half,laneWidth,checkpoints,banks,crossfall,opening} from '../src/homeward/route';
import {preset} from '../src/homeward/shoulder-settings';
import {tick,newDrive} from '../src/homeward/drive';
import {IcosahedronGeometry,MathUtils,Object3D,InstancedMesh,Quaternion,Scene,Vector3} from 'three';
import {present as concreteContact} from '../src/homeward/d12/blocks';
import {visible as visibleConcrete} from '../src/homeward/d12/spacing.js';
import {strait} from '../src/homeward/strait';
import {returningBoats} from '../src/homeward/returning-boats';
import {flagPosts} from '../src/homeward/catch-flags';
import {concourse,mountainStation,stationPath} from '../src/homeward/mountain-station';
import {busLoop,busX,courtY,pickupAt,stationTerrace} from '../src/homeward/station-terrace';
import {headlamps} from '../src/homeward/headlamps';
import {grassZone,meadow,pasture} from '../src/homeward/meadow';
import {checkpointView} from '../src/homeward/checkpoints';
import {flights,flocks} from '../src/homeward/flocks';
import {harbourScene} from '../src/homeward/harbour';
import {twinCreeks} from '../src/homeward/twin-creeks';
import {highlands} from '../src/homeward/highlands';
import {Group,Mesh,PerspectiveCamera,type WebGLRenderer} from 'three';
import {railway,stationRamps,stationWalk} from '../src/homeward/places';
import {batches,model,tileIndex} from '../src/homeward/world';
import {waterMain} from '../scripts/homeward/landmarks';
import {street} from '../scripts/homeward/street';
import {countryside} from '../scripts/homeward/countryside';
import {portLanes} from '../scripts/homeward/settlement';
import {shore,land,tideline,grazingLand} from '../scripts/homeward/land';
import {Kit,type Label} from '../src/homeward/kit';
import {lighting,rainfront,streetPower} from '../src/homeward/day';
import {depressions,reflectionLayer,shower} from '../src/homeward/shower';
import {CarRain} from '../src/homeward/car-rain';
import {markCoastShadowCaster} from '../src/coast-shadow-layers';
import {sweptPuddle} from '../src/coast-farm-spray';
import {seaGate} from '../scripts/homeward/island';
import {access,branches,guard,gateFoot,cycleway,passing,bridgeCycle,bridgePath,pathHeight,runoffs,dirt,streetLights,laneOffset,lanes,rim} from '../src/homeward/network';
import {frontages,localEdges,driveways,wireOffset,guideOffset,islandHomes} from '../src/homeward/network';
import {traffic,scooterLine} from '../src/homeward/traffic';
import {lamp,lantern,cable,ropeway,shipPosition} from '../src/homeward/places';
import {stages} from '../src/racing-stages';
import {OVERSPEED_SAFETY_LIMIT} from '../src/arcade/flow-driving';
import {passage} from '../src/homeward/passage';
import {cabinPosition} from '../src/homeward/night-pier';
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
 it('reflects the street without submitting the shared player shadow meshes',()=>{
  const player=markCoastShadowCaster(new Mesh(),'dynamic','player');
  const street=model(k=>k.box(0xffbc78,1,2,3,1,2,3)).children[0];
  expect(player.layers.isEnabled(0)).toBe(true);
  expect(player.layers.isEnabled(reflectionLayer)).toBe(false);
  expect(street.layers.isEnabled(reflectionLayer)).toBe(true);
 });
 it('partitions small crowd details without losing transforms, colours or large props',()=>{
  const parts:number[]=[],kit=new Kit(v=>parts.push(...v));
  for(let i=0;i<420;i++)kit.orb(i%2?0xed6a60:0x126ab7,-1560+i%4*100,1,-2112-i%3,.35,.4);
  kit.orb(0xffffff,-1400,5,-2120,8,9);
  const original=batches(parts),mobile=batches(parts,undefined,undefined,undefined,true);
  function instances(group:Group){
   return (group.children as InstancedMesh[]).flatMap(m=>Array.from({length:m.count},(_,i)=>
    [m.instanceMatrix.array.slice(i*16,i*16+16),m.instanceColor!.array.slice(i*3,i*3+3)].join('/'))).sort();
  }
  const cells=mobile.children.filter(m=>m.name==='small-crowd');
  expect(cells).toHaveLength(8);
  expect(cells.every(m=>!m.layers.isEnabled(reflectionLayer))).toBe(true);
  expect(mobile.children[0].layers.isEnabled(reflectionLayer)).toBe(true);
  expect((mobile.children[0] as InstancedMesh).count).toBe(1);
  expect(instances(mobile)).toEqual(instances(original));
  expect(batches(parts).children).toHaveLength(1);
 });
 it('shares vertices across crowd instances without changing faces, normal or UV seams',()=>{
  const mesh=model(k=>k.orb(0xffffff,0,0,0,1,1)).children[0] as InstancedMesh;
  const original=new IcosahedronGeometry(.52,1),expanded=mesh.geometry.toNonIndexed();
  expect(mesh.geometry.attributes.position.count).toBeLessThan(original.attributes.position.count);
  for(const key of ['position','normal','uv']){
   expect(expanded.attributes[key].array).toEqual(original.attributes[key].array);
  }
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
 it('keeps base and art in one survey including art-only tiles and rejects mismatched loads',()=>{
  const tiles=[{key:'valley',x:200,z:200,offset:0,count:2,art:12},{key:'pier',x:600,z:200,offset:36,count:0,art:24}];
  const survey=Float32Array.from({length:60},(_,i)=>i);
  const index=tileIndex(tiles,survey);
  expect(index.get('valley')?.length).toBe(36);
  expect(index.get('pier')?.[0]).toBe(36);
  expect(index.get('pier')?.buffer).toBe(survey.buffer);
  expect(()=>tileIndex(tiles,survey.subarray(0,36))).toThrow();
  expect(()=>tileIndex([tiles[0],{...tiles[1],offset:24}],survey)).toThrow();
 });
 it('plants both creek approaches but not the river or bridge, and opens the sea outside the shoulder',()=>{
  for(const side of [-1,1]){
   for(const s of [5500,5620,5830,5980,6040,10180])expect(grassZone(s,side)).toBeDefined();
   for(const s of [5700,16000])expect(grassZone(s,side)).toBeUndefined();
  }
  const height=(s:number,d:number)=>{
   const p=point(s,d),y=land(p.x,-p.z);
   return [y,tideline(p.x,-p.z,y)];
  };
  for(const [start,end,side] of [[2350,3050,-1],[19600,21100,1]]){
   for(let s=start;s<end;s+=5){
    const [y,art]=height(s,side*(Math.max(rim(s,side),(access(s,side)??0)+3.9)+4));
    expect(art).toBe(y);
   }
  }
  for(const s of [2440,2670,2880,3005,19800,20225,20610,20900])expect(height(s,s<3050?-32:34)[1]).toBeLessThan(0);
  for(const s of [2600,20044])expect(height(s,s<3000?-28:26)[1]).toBeGreaterThan(0);
 });
 it('opens the pasture to the right without changing the camber or the returning hairpin',()=>{
  for(let s=10000;s<=10600;s+=10){
   for(const d of [-65,-24,0,12,rim(s,1)+5]){
    const p=point(s,d),y=land(p.x,-p.z);
    expect(grazingLand(p.x,-p.z,y)).toBe(y);
   }
  }
  for(const s of [10205,10240,10295])for(let d=35;d<=140;d+=5){
   const p=point(s,d),y=grazingLand(p.x,-p.z,land(p.x,-p.z));
   expect(Math.abs(y-p.y)).toBeLessThan(5);
  }
 });
 it('keeps a second line of housing, fields outside the branch and stepped tea above eye level',()=>{
  const homes=new Set<number>(),grains=new Set<number>(),tea=new Set<number>();
  const k=new Kit(([,c,x,y,z])=>{
   const {s,side,high}=closest(x,-z);
   if(c===0x958979&&side>50&&side<110)homes.add(Math.floor(s/200));
   if((c===0xe9b839||c===0x82b348)&&side>0){
    expect(side).toBeGreaterThan((access(s,1)??0)+5);
    grains.add(Math.floor(s/100));
   }
   if((c===0x728333||c===0x778d38)&&side<0&&y>high+8)tea.add(Math.floor(s/100));
  });
  portLanes(k);countryside(k);
  for(const block of [13,14,15,16,18])expect(homes.has(block)).toBe(true);
  for(const block of [60,61,62,63])expect(grains.has(block)).toBe(true);
  for(const block of [115,116,119,121,122])expect(tea.has(block)).toBe(true);
 });
 it('keeps the approved lighting windows clear and blends continuously through the hairpins',()=>{
  for(const s of [2990,4850,14500,16670,17824])expect(passage(s).toArray()).toEqual([0,0,0,0]);
  expect(passage(0).x).toBe(1);
  expect(passage(9210).y).toBe(1);
  expect(passage(finish).toArray()).toEqual([0,0,1,1]);
  let prev=passage(0),largest=0;
  for(let s=1;s<=finish;s++){
   const next=passage(s);
   largest=Math.max(largest,next.clone().sub(prev).length());
   prev=next;
  }
  expect(largest).toBeLessThan(.0031);
 });
 it('hangs the gondolas evenly on one axle and keeps the lowest cabin above the plaza',()=>{
  for(const time of [0,1,31.5,196,277]){
   const a=cabinPosition(0,time);
   expect(a.clone().add(cabinPosition(12,time)).length()).toBeLessThan(1e-6);
   for(let i=0;i<24;i++){
    const p=cabinPosition(i,time);
    expect(p.length()).toBeCloseTo(24);
    expect(p.y+28-3.25).toBeGreaterThan(.7);
    expect(p.distanceTo(cabinPosition(i+1,time))).toBeGreaterThan(6);
   }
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
 it('keeps the mountain plots, shelter and portal details clear of the driving surface',()=>{
  let main=Infinity,service=Infinity;
  const update=highlands(new Scene(),draw=>{
   draw(new Kit(([,,x,y,z,w,h,d,qx,qy,qz,qw])=>{
    const rotation=new Quaternion(qx,qy,qz,qw);
    for(const i of [-.5,.5])for(const j of [-.5,.5])for(const t of [-.5,.5]){
     const p=new Vector3(i*w,t*h,j*d).applyQuaternion(rotation);
     const {s,side,dist}=closest(x+p.x,-z-p.z);
     if(y+p.y>=sample(s).y+8)continue; // lintel above the existing tunnel roof
     main=Math.min(main,dist-rim(s,Math.sign(side)));
     const road=frontages.find(b=>b.side===Math.sign(side)&&s>=b.start&&s<b.end);
     if(road)service=Math.min(service,dist-localEdges(s,road).outer);
    }
   }));
   return new Group();
  },[],false);
  for(const s of [9100,10260,11740,12780,14100])update(s);
  expect(main).toBeGreaterThan(1);
  expect(service).toBeGreaterThan(.5);
 });
 it('keeps the same citrus tank across the switchbacks and releases both farm textures on exit',()=>{
  const scene=new Scene(),update=twinCreeks(scene,model,()=>new Mesh(),true);
  const tank='雙溪 · 蜜柑蓄水塔',house='雙溪 · 蜜柑字牌';
  update(4000);expect(scene.children).toHaveLength(0);
  update(5420);expect(scene.getObjectByName('雙溪 · 橋畔')).toBeDefined();
  update(7050);
  const top=scene.getObjectByName(tank) as Mesh,sign=scene.getObjectByName(house) as Mesh;
  let retired=0;
  for(const part of [top,sign]){
   part.geometry.addEventListener('dispose',()=>retired++);
   part.material.addEventListener('dispose',()=>retired++);
  }
  update(7160);update(7640);
  expect(scene.getObjectByName(tank)).toBe(top);
  expect(scene.getObjectByName(house)).toBeUndefined();expect(retired).toBe(2);
  update(8590);expect(scene.children).toHaveLength(0);expect(retired).toBe(4);
  update(7140);
  expect(scene.getObjectByName(tank)).toBeDefined();expect(scene.getObjectByName(tank)).not.toBe(top);
  expect(scene.getObjectByName(house)).toBeDefined();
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
 it('places the checkpoint crest at each real trigger and clears it behind the camera',()=>{
  for(const [index,at] of checkpoints.entries()){
   expect(checkpointView(at-120)).toEqual({index,at,lead:120});
   expect(checkpointView(at)?.index).toBe(index);
   expect(checkpointView(at+7)).toBeNull();
  }
  expect(checkpointView(finish)).toBeNull();
 });
 it('fits blade roots to both diagonals of the ground and skips non-green ground',()=>{
  function field(x:number,c=0x61914a){
   return pasture(new Float32Array([4,0,x,4,0,c,x+5,6,0,c,x,6,-5,c,x+5,12,-5,c]));
  }
  expect(field(0)(2.5,2.5)).toBeCloseTo(6);
  expect(field(5)(7.5,2.5)).toBeCloseTo(8);
  expect(field(0,0xe7c594)(2,3)).toBeUndefined();
  expect(field(0)(0,10)).toBeUndefined();
 });
 it('keeps birds in one animated batch above the road, including after a section restart',()=>{
  const scene=new Scene(),update=flocks(scene),mesh=scene.children[0] as Mesh;
  for(const [at] of flights){
   update(at-90,1);
   const g=mesh.geometry,p=g.getAttribute('position'),first=p.getY(0);
   expect(mesh.visible).toBe(true);
   expect(g.drawRange.count).toBeLessThanOrEqual(p.count);
   for(let i=0;i<g.drawRange.count;i++)expect(p.getY(i)).toBeGreaterThan(sample(at).y+6);
   update(at-88,1.2);expect(p.getY(0)).not.toBe(first);
   update(at-90,0);expect(p.getY(0)).toBeCloseTo(first);
  }
  update(13040,1);expect(mesh.visible).toBe(false);expect(scene.children).toHaveLength(1);
 });
 it('shows the auction marque to approaching traffic and releases one near fleet on exit',()=>{
  const scene=new Scene(),fleet=new Group(),labels:Label[]=[];
  const update=harbourScene(scene,fleet,[],model,a=>{labels.push(a);return new Mesh()});
  update(0);
  const prepared=scene.children[0];
  expect(prepared.visible).toBe(false);expect(fleet.visible).toBe(true);
  update(2900);update(3310);expect(fleet.visible).toBe(false);expect(scene.children).toHaveLength(1);
  expect(scene.children[0]).toBe(prepared);expect(prepared.visible).toBe(true);
  const shops=prepared.getObjectByName('白帆 · 拍賣場與攤棚')!;
  const panels=prepared.getObjectByName('白帆 · 市場字牌') as Mesh;
  expect(shops.visible&&panels.visible).toBe(true);
  expect(shops.children.length).toBeLessThanOrEqual(6);
  expect(panels.geometry.index!.count).toBeGreaterThanOrEqual(9*6);
  const uv=panels.geometry.getAttribute('uv');
  for(let i=0;i<uv.count;i++){
   expect(Math.min(uv.getX(i),uv.getY(i))).toBeGreaterThan(0);
   expect(Math.max(uv.getX(i),uv.getY(i))).toBeLessThan(1);
  }
  const landing=prepared.getObjectByName('白帆 · 卸魚與港街')!;
  const prints=prepared.getObjectByName('白帆 · 船名與港街招牌') as Mesh;
  expect(landing.children.length).toBeLessThanOrEqual(6);
  expect(prints.geometry.index!.count).toBeGreaterThan(20*6);
  let sheetsReleased=0;
  prints.geometry.addEventListener('dispose',()=>sheetsReleased++);
  let released=false;
  panels.geometry.addEventListener('dispose',()=>{released=true});
  const a=labels.find(v=>v.text==='白帆漁港')!;
  const v=point(3330).sub(new Vector3(a.x,a.y,a.z)).normalize();
  expect(v.dot(new Vector3(-Math.sin(a.angle),0,Math.cos(a.angle)))).toBeGreaterThan(.72);
  update(3600);expect(shops.visible||panels.visible).toBe(false);
  expect(landing.visible&&prints.visible).toBe(true);
  update(5090);expect(fleet.visible).toBe(true);expect(scene.children).toHaveLength(0);
  expect(released).toBe(true);expect(sheetsReleased).toBe(1);
  update(2660);expect(scene.children).toHaveLength(1);
  update(3390);
  const restored=scene.getObjectByName(panels.name)!;
  expect(restored).not.toBe(panels);expect(restored.visible).toBe(true);
  expect(scene.getObjectByName(prints.name)?.uuid).not.toBe(prints.uuid);
  expect(scene.getObjectByName(prints.name)?.visible).toBe(true);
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
 it('keeps the walk from the upper lobby to the valley crossing clear of the hillside',()=>{
  const path=stationPath();
  expect(path[0].distanceTo(point(14606.5,27.4,path[0].y-point(14606.5).y))).toBeLessThan(.01);
  expect(path.at(-1)!.distanceTo(railway(new Kit(()=>{}),1).at(59,-.12,-80))).toBeLessThan(.01);
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],t=b.clone().sub(a).normalize();
   expect(Math.abs(t.y)/Math.hypot(t.x,t.z)).toBeLessThan(.084);
   for(let j=0;j<=10;j++){
    const p=a.clone().lerp(b,j/10);
    for(const d of [-1.5,1.5])expect(p.y-land(p.x-t.z*d,-p.z-t.x*d)).toBeGreaterThan(.1);
   }
  }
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
 it('fades the actual bulbs with cloud cover and restores running lights on replay or dry weather',()=>{
  const car=new Object3D(),front={emissiveIntensity:.6},lamps=headlamps();
  car.userData.optionBLights={front};
  expect(lamps.update(car,14240,true)).toBe(1);expect(front.emissiveIntensity).toBeGreaterThan(3);
  expect(lamps.update(car,12500,true)).toBe(0); // Before visible rain.
  expect(lamps.update(car,14900,true)).toBe(1); // Still wet near the station.
  const fade=lamps.update(car,15100,true);expect(fade).toBeGreaterThan(0);expect(fade).toBeLessThan(1);
  expect(lamps.update(car,15400,true)).toBe(0);expect(front.emissiveIntensity).toBe(.6);
  expect(lamps.update(car,14240,false)).toBe(0);
  expect(lamps.update(car,0,true)).toBe(0);
  expect(lamps.update(car,21400,false,true)).toBe(1);
  expect(lamps.update(car,21400,false,false)).toBe(0);
  expect(lamps.update(car,0,false,true)).toBe(0);
 });
});

describe('Homeward bridge art sample',()=>{
 it('keeps both approaches offshore and releases the moving welcome flags on a jump',()=>{
  const scene=new Scene(),update=strait(scene,model);
  update(16190,10);
  const fleet=scene.children.filter(m=>m.name==='回帆橋 · 白帆歸航');
  expect(fleet).toHaveLength(2);
  for(const time of [10,22,1200]){
   update(17050,time);
   for(const [i,m] of fleet.entries()){
    const {yaw,size}=returningBoats[i];
    for(const x of [-10,0,10])for(const z of [-34,0,39]){
     const a=m.position.x+size*(x*Math.cos(yaw)-z*Math.sin(yaw));
     const b=m.position.z+size*(x*Math.sin(yaw)+z*Math.cos(yaw));
     expect(land(a,-b)).toBeLessThan(-5);
    }
   }
  }
  const flags=scene.getObjectByName('風口庄 · 迎船大漁旗') as Mesh;
  const pos=flags.geometry.attributes.position;
  const fixed=pos.getZ(0),tip=pos.getZ(24);
  expect(pos.count).toBe(26*flagPosts.length);
  update(17051,1200.3);
  expect(pos.getZ(0)).toBe(fixed);expect(pos.getZ(24)).not.toBe(tip);
  let disposed=0;
  flags.geometry.addEventListener('dispose',()=>disposed++);
  update(14100,0);
  expect(disposed).toBe(1);
  expect(fleet.every(m=>!m.parent)).toBe(true);
 });
 it('keeps the glazed station passage and its lift cores clear of both shoulders',()=>{
  const o=point(stationWalk),{h}=sample(stationWalk);
  const right=new Vector3(Math.cos(h),0,Math.sin(h));
  const extent=Math.max(rim(stationWalk,-1),rim(stationWalk,1));
  let overhead=0;
  concourse(new Kit(v=>{
   const center=new Vector3().fromArray(v,2).sub(o);
   const q=new Quaternion().fromArray(v,8);
   const axes=[new Vector3(v[5],0,0),new Vector3(0,v[6],0),new Vector3(0,0,v[7])];
   let radius=0,low=center.y;
   for(const a of axes){
    a.applyQuaternion(q);
    radius+=Math.abs(right.dot(a))*.5;low-=Math.abs(a.y)*.5;
   }
   if(Math.abs(right.dot(center))-radius<=extent){
    expect(low).toBeGreaterThan(7.5);
    overhead++;
   }
  }));
  expect(overhead).toBeGreaterThan(0);
 });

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
 it('connects local lanes, the valley terminus and the separate station feeder',()=>{
  for(const b of branches){
   for(const s of [b.leave,b.back])expect(rim(s)).toBe(12);
   for(const s of [b.drop,b.join]){
    expect(rim(s)).toBe(10);
    expect(laneOffset(s,7.2)).toBeCloseTo(4);
    expect(lanes(s).shift).toBeCloseTo(2*b.side);
    expect(access(s,-b.side)).toBeUndefined();
    if(b.drop===6200&&s===b.join||b.drop===14744&&s===b.drop){
     expect(access(s,b.side)).toBeUndefined();
     continue;
    }
    expect(access(s,b.side)!-2.37).toBeGreaterThan(rim(s));
    expect(access(s===b.drop?b.leave:b.back,b.side)).toBeCloseTo(6);
    expect(guard(s,b.side)).toBe(false);
   }
  }
  expect(guard(14650,1)).toBe(false);expect(guard(15030,1)).toBe(true);
  expect(guard(16600,-1)).toBe(true);expect(access(10000,1)).toBeUndefined();
  expect(cycleway(924)-cycleway(740)).toBeGreaterThan(3.5);
 });
 it('keeps both approach foundations visible without blocking the puddle camera',()=>{
  const parts:number[]=[],k=new Kit(p=>parts.push(...p));
  waterMain(k);
  k.box(0x948e83,11,-10,0,4,20,12.2); // fair wall in the same finish
  for(const compact of [false,true]){
   const group=batches(new Float32Array(parts),undefined,undefined,undefined,compact);
   const all=group.children as InstancedMesh[];
   const hidden=all.filter(m=>!m.layers.isEnabled(reflectionLayer));
   expect(hidden).toHaveLength(1);
   const [base]=hidden;
   expect(base.count).toBe(22); // ten girders and one end pier per shore
   expect(base.layers.isEnabled(0)&&base.castShadow&&base.receiveShadow).toBe(true);
   expect(all.reduce((total,m)=>total+m.count,0)).toBe(parts.length/12);
   for(const [end,dir] of [[15520,-1],[17485,1]]){
    const locations=Array.from({length:11},(_,j)=>new Vector3().fromArray(
      base.instanceMatrix.array,16*(j+(dir<0?0:11))+12));
    for(let j=0;j<10;j++)
     expect(locations[j].distanceTo(point(end+dir*(8*j+4),0,-2.34))).toBeLessThan(.001);
    expect(locations[10].y).toBeLessThan(point(end).y);
   }
  }
 });
 it('runs the water main under the deck and terminates both ends below terrain',()=>{
  const parts:number[][]=[];
  waterMain(new Kit(p=>parts.push(p)));
  const pipes=parts.filter(p=>p[0]===1&&p[1]===0x287e90);
  const runs=pipes.slice(0,-4);
  expect(runs.length).toBeGreaterThan(150);
  let last:Vector3|undefined;
  for(const [i,p] of runs.entries()){
   const s=15520+1965*(i+.5)/runs.length;
   const centre=new Vector3().fromArray(p,2);
   expect(centre.distanceTo(point(s,-rim(s)-3.94,-5.25))).toBeLessThan(.22);
   const along=new Vector3(0,p[6]/2,0).applyQuaternion(new Quaternion().fromArray(p,8));
   if(last)expect(centre.clone().add(along).distanceTo(last)).toBeLessThan(.17);
   last=centre.sub(along);
  }
  for(const [i,s] of [15520,17485].entries()){
   const [drop,duct]=pipes.slice(runs.length+i*2);
   expect(drop[3]+drop[6]/2).toBeCloseTo(sample(s).y-5.25);
   expect(drop[3]-drop[6]/2).toBeCloseTo(duct[3]);
   const end=new Vector3().fromArray(duct,2).multiplyScalar(2).sub(new Vector3().fromArray(drop,2));
   expect(duct[3]+duct[5]/2).toBeLessThan(land(end.x,-end.z));
  }
 });
 it('keeps both ends of inhabited blocks open while protecting the viaducts',()=>{
  for(const b of frontages){
   const {start,end,side}=b;
   for(const s of [start,end])expect(localEdges(s,b).outer).toBe(half);
   for(const s of [start+26,end-26]){
    const {inner,outer}=localEdges(s,b);
    expect(inner).toBe(half);
    expect(outer-inner).toBeGreaterThan(5);
   }
   for(let s=start;s<end;s+=4){
    expect(guard(s,side)).toBe(false);
    const {inner,outer}=localEdges(s,b),x=Math.abs(guideOffset(s,side));
    expect(x<inner||x>outer).toBe(true);
    if(s>=start+40&&s<=end-40)expect(outer-inner).toBeGreaterThan(5);
   }
  }
  for(const [s,x] of islandHomes)expect(guard(s,Math.sign(x))).toBe(false);
  for(const {s,side,width} of driveways){
   for(const u of [s-width+1,s,s+width-1]){
    expect(guard(u,side)).toBe(false);
    expect(opening(u)).toBe(false);
   }
  }
  for(const s of [3910,5670,15020,16440,17480])for(const side of [-1,1])expect(guard(s,side)).toBe(true);
 });
 it('shares poles with the utility lines and keeps lights out of entrances',()=>{
  const fixtures=Array.from(streetLights()).sort((a,b)=>a.s-b.s);
  for(const side of [-1,1]){
   let prev=-Infinity;
   for(const {s,x,mounted} of fixtures.filter(p=>p.x*side>0)){
    expect(s-prev).toBeGreaterThanOrEqual(50);
    prev=s;
    const block=frontages.find(b=>b.side===side&&s>=b.start&&s<=b.end);
    expect(mounted).toBe(!!block);
    if(block){
     expect(block.poles).toContain(s);
     expect(x).toBe(wireOffset*side);
    }
    if(side>0)expect(s).toBeGreaterThan(3720);
    expect(driveways.some(b=>b.side===side&&Math.abs(b.s-s)<b.width)).toBe(false);
   }
  }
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
 it('keeps market bikes visible on the route, the gondolas overhead and the liner offshore',()=>{
  const locals=traffic.filter(([,,v,t])=>t==='bike'&&v<5);
  expect(locals.length).toBeGreaterThanOrEqual(6);
  for(const t of ['bike','scooter']){
   const offsets=traffic.filter(a=>a[3]===t).map(a=>a[1]);
   expect(Math.min(...offsets)).toBeLessThan(-2);
   expect(Math.max(...offsets)).toBeGreaterThan(4);
   expect(offsets.some(d=>Math.abs(d)<3.5)).toBe(true);
  }
  for(const side of [-1,1]){
   const p=cable(-ropeway.left/(ropeway.right-ropeway.left),side);
   expect(p.y-point(ropeway.at+side*3.2).y).toBeGreaterThan(18);
  }
  for(let s=0;s<=finish;s+=600){
   const p=shipPosition(s);
   expect(shore(p.x,-p.z)).toBeLessThan(-20);
   expect(land(p.x,-p.z)).toBeLessThan(0);
  }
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
 it('opens two island coves while preserving the road bench and the offshore arch',()=>{
  for(const s of [19400,19700,20000,20500,20800]){
   const p=point(s,120);
   expect(shore(p.x,-p.z)).toBeLessThan(0);
   expect(land(p.x,-p.z)).toBeLessThan(-1);
  }
  for(let s=17400;s<=21200;s+=8)for(const x of [-11,0,11]){
   const p=point(s,x);
   if(land(p.x,-p.z)>p.y-.1||shore(p.x,-p.z)<5)throw Error('road bench at '+s);
  }
  const data:number[]=[];seaGate(data);
  const [count,indices]=data;
  expect(data.length).toBe(2+count*4+indices);
  expect(Math.max(...data.slice(2+4*count))).toBeLessThan(count);
  let top=0,low=Infinity;
  for(let i=2;i<2+4*count;i+=4){
   top=Math.max(top,data[i+1]);low=Math.min(low,data[i+1]);
  }
  expect(top).toBeGreaterThan(75);expect(low).toBeLessThan(0);
 });
 it('keeps the lighthouse clear of the run-off and cuts real water beside the finish quay',()=>{
  expect(lamp.distanceTo(point(finish+128))).toBeCloseTo(100);
  for(const s of [21350,21500,21600]){
   const p=point(s,65);
   expect(shore(p.x,-p.z)).toBeLessThan(-10);
   expect(land(p.x,-p.z)).toBeLessThan(0);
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
