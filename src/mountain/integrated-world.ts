import {mountCedarLaneRock} from './cedar-lane-rock-scene';
import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {getBridgeUniforms,integration,h3Repair,r8Engineering,r8Art,FINISH,gates,halfForSide,point,sample,stationAtZ} from './canyon-road';
import {civilianCar} from '../city/civilian-cars.mjs';
import trees from '../generated/roadside-trees.json' with {type:'json'};
import { openWildlifeVerge } from './wild-ridge-habitat';
import { dressRegionalEdges } from './wild-ridge-road-edges';
import { addCedarGallery } from './wild-ridge-gallery';
import { cedarGrassEnabled } from './cedar-grass-shoulder';
import { dressCrestBridge } from './wr-ap02-bridge';
import {mountFordEdgeLamps} from './wr-ford-edge-lamps';

const root=import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/';
const payload=(name:string,signal:AbortSignal)=>fetch(root+name,{signal}).then(res=>{
 if(!res.ok)throw Error("Wild Ridge integration: "+name+" "+res.status);
 return res;
});
function addFinishTurnout(group:T.Group){
 const positions:number[]=[],indices:number[]=[];
 const columns=[-17,-15,-12,-10,-7.98];
 for(let i=0;i<=54;i++){
  const d=FINISH-76+i*3;
  for(const lane of columns)positions.push(...point(d,lane,-.075+Math.min(0,(lane+13.7)*.018)));
  for(let j=1;i&&j<columns.length;j++){
   const a=(i-1)*columns.length+j-1,b=a+columns.length;
   indices.push(a,b,a+1,a+1,b,b+1);
  }
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
 const turnout=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x7d7964,roughness:1,side:T.DoubleSide}));
 turnout.name='Finish River Turnout | Crest fan terrace gravel';group.add(turnout);
 const material=new T.MeshStandardMaterial({color:'#614938',roughness:.88});
 const rail=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,108),dummy=new T.Object3D();
 let count=0;
 for(let i=0;i<54;i++){
   const d=FINISH-76+i*3,a=new T.Vector3(...point(d,-9.2,.76)),b=new T.Vector3(...point(d+3,-9.2,.76));
   dummy.position.copy(a);dummy.position.y-=.37;dummy.rotation.set(0,0,0);dummy.scale.set(.125,.88,.125);dummy.updateMatrix();rail.setMatrixAt(count++,dummy.matrix);
   dummy.position.copy(a).lerp(b,.5);dummy.lookAt(b);dummy.scale.set(.075,.12,a.distanceTo(b));dummy.updateMatrix();rail.setMatrixAt(count++,dummy.matrix);
 }
 rail.name='Finish terrace race-side fence';group.add(rail);
}
type Update=(t:number,z:number)=>void;
const presentation=new WeakMap<T.Object3D,Update>();
export function updateIntegratedWorld(world:T.Object3D|undefined,t:number,z:number){if(world)presentation.get(world)?.(t,z);}
export async function loadIntegratedWorld(signal:AbortSignal, stage?:T.Scene, allowDeferredArt=false,render?:{renderer:T.WebGLRenderer;camera:T.Camera}){
 if(!integration)throw Error("Integrated route is not enabled");
 const loader=new GLTFLoader();
 const group=new T.Group();group.name="Wild Ridge | integrated local candidate";
 const ids=['ranch','tea','ford','cedar','crest','joints'] as const;
 const params=wildRidgeLocalQuery();
 const a5=(import.meta.env.DEV||import.meta.env.PROD)&&(import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1');
 const parallel=import.meta.env.DEV&&params.get('wrLoadParallel')==='1';
 const trace=(name:string)=>{if(import.meta.env.VITE_WR_MOBILE_TIMING==='1'||(import.meta.env.DEV&&params.get('startupdiag')==='1'))performance.mark('wr-'+name);};
 const json=async(name:string)=>(await payload(name+'.json',signal)).json();
 const loadRanchPresentation=()=>Promise.all([
  import('./integrated-ranch/alpine-composition.mjs'),import('./integrated-ranch/d21-summit.mjs'),import('./integrated-ranch/d21-rock.mjs'),import('./integrated-ranch/d3-details.mjs'),import('./integrated-ranch/d2-art.mjs'),
  json(a5?'A5-composition-props-entrance-clear':'composition-props'),json('Alpine-D3.runtime-guide'),json(a5?'A5-scenic-d2-entrance-clear':'scenic-d2'),
 ]);
 const r11=(import.meta.env.DEV||import.meta.env.PROD) && params.get('wrH3R10')==='1';
 const land=r11 && params.get('wrR11Land')==='1';
 const streamTea=allowDeferredArt&&a5&&land&&params.get('wrAp01')!=='0'&&import.meta.env.VITE_WR_STAGED_TEA==='1';

 const ungroupPrepared=(container:T.Group,name:string)=>{
   const items:T.Object3D[]=[];container.traverse(node=>{if(node.userData.bakeName===name)items.push(node);});
   if(items.length!==1)throw Error('Prepared terrain root missing or duplicated: '+name);
   const src=items[0];src.traverse(node=>{if(typeof node.userData.bakeName==='string')node.name=node.userData.bakeName;if(node instanceof T.Mesh){const s=node.userData.preparedShadow;if(Array.isArray(s)){node.castShadow=!!s[0];node.receiveShadow=!!s[1];}const p=node.userData.preparedOffset;if(Array.isArray(p)&&!Array.isArray(node.material)){node.material=node.material.clone();node.material.polygonOffset=true;node.material.polygonOffsetFactor=p[0];node.material.polygonOffsetUnits=p[1];node.material.depthWrite=!!p[2];}}});
   const g=new T.Group();g.position.copy(src.position);g.quaternion.copy(src.quaternion);g.scale.copy(src.scale);
   for(const n of [...src.children])g.add(n);
   return g;
 };
 const loadMesh=async(id:typeof ids[number])=>{
  const revised=land && ['2','3'].includes(params.get('wrR11Banks')??'') && (id==='ford'||id==='cedar'||id==='joints');
  const skyline=revised && id==='cedar' && params.get('wrR11Banks')==='3' && params.get('wrR11Skyline')==='1';
  const suffix=skyline?'-r11-final':revised && id==='joints' && params.get('wrR11Banks')==='3'?'-r11-hand':revised?'-r11b':land && id!=='ranch'?'-r11':'';
  const filename=streamTea&&id==='tea'?'staged-tea/base-fc2cdae94ede.glb':a5&&id==='joints'?'A5-joints-deck-and-graded-bank.glb':id+suffix+'.glb';

  const prepared=a5&&(id==='ford'||id==='joints'||id==='cedar'||id==='crest');
  const selected=prepared?(id==='ford'?'ford-native-final-v1.glb':id==='cedar'?'cedar-stock-native-v1.glb':id+'-landscape-v1.glb'):filename;
  const bytes=await (await payload(selected,signal)).arrayBuffer();

  trace(id+'-bytes');
  const scene=(await loader.parseAsync(bytes,'')).scene;
  trace(id+'-mesh');return prepared?ungroupPrepared(scene,'Wild Ridge '+id):scene;
 };
 const loadMeshes=()=>Promise.all(ids.map(loadMesh));
 const twoPhase=allowDeferredArt&&a5;
 trace('native-assets-start');
 const [scenes,presentationParts]=parallel?await Promise.all([loadMeshes(),loadRanchPresentation()] as const):[twoPhase?await Promise.all(ids.map((id,i)=>i===0||i===5?loadMesh(id):Promise.resolve(new T.Group()))):await loadMeshes(),await loadRanchPresentation()] as const;
 trace('native-assets-ready');
 const [art,summit,rock,details,d2,props,guide,dressing]=presentationParts;
 const offsets=[integration.ranch,integration.transforms.tea,integration.ford,integration.transforms.cedar,integration.bridge];
 const ranch=scenes[0];
 const {z:rz}=integration.ranch;
 const ranchEnd=integration.regions[1].entryZ;
 const edge=integration.joints[0];const p=edge.first;
 const inRanch=(r:number[])=>r.length>=3&&-(r[0]-p.x)*Math.sin(p.heading)+(r[2]+rz-p.z)*Math.cos(p.heading)<-.35;
 const clipRows=(db:Record<string,unknown>)=>Object.fromEntries(Object.entries(db).map(([key,rows])=>[key,Array.isArray(rows)&&rows.length&&Array.isArray(rows[0])&&typeof rows[0][0]==='number'?rows.filter(inRanch):rows]));



 trace('a5-land-start');
 const loadA5Geometry=async(file:string)=>(await loader.parseAsync(await (await payload(file,signal)).arrayBuffer(),'')).scene;
 const [a5Source,a5OutletEarth]=a5?await Promise.all([loadA5Geometry('A5-left-outlet-retie-r2.glb'),loadA5Geometry('A5-outlet-to-cp1-graded-earth.glb')]):[null,null];
 trace('a5-land-loaded');
 if(a5OutletEarth){a5OutletEarth.name='A5 Blender daylight to CP1 graded earth';group.add(a5OutletEarth);}
 const terrain=ranch.getObjectByName('Terrain');
 if(!(terrain instanceof T.Mesh))throw Error('Ranch terrain missing');
 if(a5Source){
  const exterior=a5Source.children.find(o=>o.name.startsWith('A5_native_exterior_exact'));
  if(!(exterior instanceof T.Mesh)||!exterior.geometry.index)throw Error('A5 indexed source terrain missing');
  exterior.updateWorldMatrix(true,false);terrain.updateWorldMatrix(true,false);
  const toRanch=new T.Matrix4().makeTranslation(-integration.ranch.x,-integration.ranch.y,-integration.ranch.z);
  terrain.geometry.dispose();terrain.geometry=exterior.geometry.applyMatrix4(terrain.matrixWorld.clone().invert().multiply(toRanch).multiply(exterior.matrixWorld));
  if(!terrain.geometry.hasAttribute('uv'))terrain.geometry.setAttribute('uv',new T.Float32BufferAttribute(terrain.geometry.getAttribute('position').count*2,2));
  exterior.removeFromParent();
 }
 trace('part-ranch-summit');
 summit.summitPatch(terrain.geometry.getAttribute('position').array,guide.rows);
 terrain.geometry.getAttribute('position').needsUpdate=true;
 trace('part-ranch-refine');
 if(import.meta.env.VITE_WR_RANCH_REFINE_BAKE==='1'){
  const {installBakedRanchRefinement}=await import('./wr-ranch-refine-bake');
  installBakedRanchRefinement(ranch,guide,h3Repair,()=>rock.refineTerrain(T,ranch,guide,h3Repair),
   Boolean(r8Art)&&import.meta.env.VITE_WR_RANCH_SKIP_INTERMEDIATE_DERIVED==='1');
 }else rock.refineTerrain(T,ranch,guide,h3Repair);
 const landscape=r8Art?await import('./wr-r8-landscape'):undefined;
 trace('part-ranch-shape');
 landscape?.shapeSpur(terrain,rz);
 trace('part-ranch-reseat');
 const refined=rock.prepareRockDressing(T,ranch,clipRows(dressing),guide,clipRows(props));
 if(h3Repair){
   const road=ranch.getObjectByName('Pavement');
   if(!(road instanceof T.Mesh))throw Error('H3 Ranch pavement missing');
   road.updateWorldMatrix(true,false);
   const p=road.geometry.getAttribute('position'),weights=new Float32Array(p.count),q=new T.Vector3();
   for(let i=0;i<p.count;i++){
     q.fromBufferAttribute(p,i).applyMatrix4(road.matrixWorld);
     const s=stationAtZ(q.z+rz),row=sample(s);
     // Signed distance on the outside of the first sustained left bend.
     const u=(q.x-row.x)*Math.cos(row.heading);
     const bend=T.MathUtils.smoothstep(s,225,300)*(1-T.MathUtils.smoothstep(s,535,605));
     weights[i]=bend*T.MathUtils.clamp(u/row.leftHalf,0,1.12);
   }
   road.geometry.setAttribute('h3Outer',new T.BufferAttribute(weights,1));
 }
 trace('part-ranch-compose');
 art.composeAlpine(T,ranch,refined.props,h3Repair);if(stage)art.alpineLights(T,stage);
 if(r11 && params.get('wrR11Pave')==='1'){
  const {ranchEntryLight}=await import('./wr-road-surface');
  for(const name of ['Pavement','Shoulders']){
   const mesh=ranch.getObjectByName(name),anchor='#include <colorspace_fragment>';
   if(!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.ShaderMaterial) ||
      !mesh.material.fragmentShader.includes(anchor))throw Error('R11 Ranch surface missing '+name);
   mesh.material.fragmentShader=mesh.material.fragmentShader.replace(anchor,
    ranchEntryLight(name==='Shoulders','p.xz','dep','gl_FragColor.rgb')+anchor);
   mesh.material.needsUpdate=true;
  }
 }
 trace('part-ranch-grove');
 if(import.meta.env.VITE_WR_RANCH_DERIVED_VERIFY==='1'){
  const {ranchTerrainFingerprint}=await import('./wr-ranch-refine-bake');
  Object.assign(globalThis,{__wrRanchFinalGeometry:ranchTerrainFingerprint(terrain.geometry)});
 }
 landscape?.groveAtSpur(ranch,terrain,rz);
 // The isolated roadside lodge has no service connection. Remove it before
 // its timber, roof and footing are consolidated into shared material batches.
 if(r8Engineering){
  if(refined.data.lodge.length!==1||refined.data.lodge[0].station!==268)throw Error('R8 opening lodge changed');
  refined.data.lodge=[];
 }
 trace('ranch-art-start');
 const sun=r8Engineering&&params.get('wrDawn')==='1'?(await import('./wr-dawn')).solar:null;
 const ranchUpdate:Update=await d2.addD2(T,ranch,refined.data,civilianCar,trees,sun,r11 && params.get('wrR11Shade')==='1');trace('ranch-art-ready');
 details.installD3Details(T,ranch,{
  point:(s:number,u:number,lift:number)=>{const p=point(s,u,lift);return [p[0],p[1],p[2]-rz];},
  sample:(s:number)=>{const p=sample(s);return {...p,z:p.z-rz};},
  stationAtZ:(z:number)=>stationAtZ(z+rz),finish:0,edge:8,
 },false);
 const mountNative=(scene:T.Group,i:number)=>{const offset=offsets[i];if(offset)scene.position.set(offset.x,offset.y,offset.z);scene.name='Wild Ridge '+ids[i];group.add(scene);};
 const pauseWork=async()=>{if(twoPhase){await new Promise<number>(ok=>requestAnimationFrame(ok));signal.throwIfAborted();}};
 let ranchBanks:((s:number,t:number,reduced:boolean)=>void)|undefined;
 if(twoPhase){
  mountNative(scenes[0],0);mountNative(scenes[5],5);
 if(a5Source){a5Source.name='A5 Blender offline tunnel and banked deck';group.add(a5Source);console.info('A5_NATIVE_MOUNT '+a5Source.children.map(o=>o.name).join(','));}

 trace('part-pasture-start');
 const pastureProduction=params.get('wrPastureProduction');
 if((import.meta.env.DEV||import.meta.env.PROD)&&(pastureProduction==='1'||pastureProduction==='2')){
  const {mountPasture}=await import('./wp01-pasture.mjs');
  const a4PastureRef=(import.meta.env.DEV||import.meta.env.PROD) && (a5||import.meta.env.VITE_WR_A4_ROUTE==="1")?await import("./canyon-road-baseline"):{point,stationAtZ,sample};
  await mountPasture(ranch,{point:a4PastureRef.point,stationAtZ:a4PastureRef.stationAtZ,legalHalf:(s:number,u:number)=>halfForSide(a4PastureRef.sample(s),u)},root,signal,pastureProduction==='2'?2:1,r8Art);
 }
 trace('part-pasture-done');
 if(r8Art){
  const paint=ranch.getObjectByName('Markings');
  if(!(paint instanceof T.Mesh)||!(paint.material instanceof T.ShaderMaterial)||
     !paint.material.fragmentShader.includes('float chip=n2(p.xz*7.);'))throw Error('R8 Ranch lane paint changed');
  paint.material.fragmentShader=paint.material.fragmentShader.replace('float f=pow(',`
   float bays=smoothstep(504.,543.,p.z)*(1.-smoothstep(611.,649.,p.z));
   float climb=smoothstep(173.,214.,p.z)*(1.-smoothstep(346.,400.,p.z));
   base*=1.-max(bays,climb)*smoothstep(.43,.76,n2(p.xz*.39))*(.14+.21*chip);
   float f=pow(`);
  paint.material.needsUpdate=true;
 }

 if(a5){
  const offlineRanch=(await loader.parseAsync(await (await payload(import.meta.env.VITE_WR_MOBILE_FAST==='1'?'A5-ranch-road-only.glb':'A5-ranch-deck-source-trim.glb',signal)).arrayBuffer(),'')).scene;
  for(const n of ['Pavement','Shoulders','Markings']){
   const rendered=ranch.getObjectByName(n),cut=offlineRanch.getObjectByName(n);
   if(!(rendered instanceof T.Mesh)||!(cut instanceof T.Mesh))throw Error('A5 native road gen missing '+n);
   offlineRanch.updateMatrixWorld(true);rendered.updateWorldMatrix(true,false);
   const toRanch=new T.Matrix4().makeTranslation(integration!.ranch.x,integration!.ranch.y,integration!.ranch.z);
   const g=cut.geometry.applyMatrix4(rendered.matrixWorld.clone().invert().multiply(toRanch).multiply(cut.matrixWorld));
   if(!g.hasAttribute('uv')||n==='Pavement'){const uv=new Float32Array(g.getAttribute('position').count*2);if(n==='Pavement')for(let i=0;i<uv.length/2;i++)uv[i*2]=i%2;g.setAttribute('uv',new T.BufferAttribute(uv,2));}
   if(n==='Pavement'&&h3Repair){const p=g.getAttribute('position'),weights=new Float32Array(p.count),q=new T.Vector3();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i).applyMatrix4(rendered.matrixWorld);const s=stationAtZ(q.z),row=sample(s);weights[i]=T.MathUtils.smoothstep(s,225,300)*(1-T.MathUtils.smoothstep(s,535,605))*T.MathUtils.clamp((q.x-row.x)*Math.cos(row.heading)/row.leftHalf,0,1.12);}g.setAttribute('h3Outer',new T.BufferAttribute(weights,1));}
   rendered.geometry.dispose();rendered.geometry=g;
  }
  console.info('A5_OFFLINE_DECK_BOUND');
  const cue=(await loader.parseAsync(await (await payload('A5-tunnel-guide.glb',signal)).arrayBuffer(),'')).scene;
  cue.name='A5 baked non-colliding tunnel wayfinding';group.add(cue);
  console.info('A5_GUIDANCE_READY '+cue.children.length);
  const emergency=(await loader.parseAsync(await (await payload('A5-tunnel-emergency-stations.glb',signal)).arrayBuffer(),'')).scene;
  emergency.name='A5 | Blender emergency call stations';group.add(emergency);
  if(import.meta.env.DEV&&(params.get('a5Inspect')==='1'||import.meta.env.VITE_WR_A5_FORD_LEAD==='1'))Object.assign(window,{nativeA5Scene:group});
 }

  if(h3Repair)ranchBanks=(await import('./wr-h3-banks')).mountH3RanchOnly(group);
  const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
  presentation.set(group,(t,z)=>{ranchUpdate(t,z-rz);ranchBanks?.(stationAtZ(z),t,motionPreference.matches);});
 }
 const {start,end,z:cz}=integration!.bridge;
 const secs={value:-1},load={value:-100000};
 const installBridge=(crest:T.Group)=>{
 if(wildRidgeLocalQuery().get('wrAp02')!=='0')dressCrestBridge(crest,h3Repair);
 crest.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  const kind=o.name.startsWith('SuspensionDeck')?1:o.name.startsWith('SuspensionCable')?2:o.name.startsWith('SuspensionHanger')?3:0;
  if(!kind)return;
  o.frustumCulled=false;
  const configure=(material:T.Material)=>{
   const m=material.clone();m.customProgramCacheKey=()=>'wild-ridge-bridge-'+kind;
   m.onBeforeCompile=shader=>{
    shader.uniforms.wrTime=secs;shader.uniforms.wrLoad=load;
    shader.vertexShader='uniform float wrTime; uniform float wrLoad;\n'+shader.vertexShader;
    const weight=kind===1?'1.0':kind===2?'.24':'mix(.24,1.0,clamp((mix(214.0,209.0,t)+2.8+22.5*arch-position.y)/(3.25+22.5*arch),0.0,1.0))';
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>',
      'float t=clamp((position.z-'+start.toFixed(1)+')/'+(end-start).toFixed(1)+',0.0,1.0);',
      'float arch=(2.0*t-1.0)*(2.0*t-1.0);',
      'float shape=wrTime<0.0?0.0:pow(max(0.0,sin(3.14159265*t)),1.4);',
      'float d=(position.z-wrLoad)/32.0;',
      'float ld=wrLoad>'+start.toFixed(1)+'&&wrLoad<'+end.toFixed(1)+'?exp(-d*d):0.0;',
      'transformed.x+='+weight+'*shape*(1.25*sin(wrTime*1.62+1.1*t)+.49*sin(wrTime*.74-2.4*t));',
      'transformed.y+='+weight+'*shape*(.135*sin(wrTime*2.21-2.1*t)+ld*(-.56+.34*sin(wrTime*8.5-1.9*t)));',
    ].join('\n'));
   };
   return m;
  };
  o.material=Array.isArray(o.material)?o.material.map(configure):configure(o.material);
 });

 };
 const buildFollowing=async()=>{
 const slice=undefined; // compatibility path only; production uses prepared sectors.
 const crest=scenes[4];
 installBridge(crest);
 trace('part-base-scene-done');
 let updateSlope:((time:number)=>void)|undefined;
 let updateBanks:((s:number,t:number,reduced:boolean)=>void)|undefined;
 const reducedH3=h3Repair?matchMedia('(prefers-reduced-motion: reduce)'):null;
 // Pilot: stream only a non-interactive late overlay, not road or terrain.
 let pumpLateArt:((z:number)=>void)|undefined;
 let pumpTeaArt:((z:number)=>void)|undefined;
 let pumpCedarShadows:((z:number)=>void)|undefined;
 let pumpLowerFord:((z:number)=>void)|undefined;
 let updateCanopy:((z:number)=>void)|undefined;
 let updateAp01Ford:((t:number)=>void)|void;
 presentation.set(group,(t,z)=>{
  ranchBanks?.(stationAtZ(z),t,reducedH3!.matches);
  if(updateBanks)updateBanks(stationAtZ(z),t,reducedH3!.matches);
  updateSlope?.(reducedH3?.matches?0:t);
  updateAp01Ford?.(t);
  updateCanopy?.(z);
  pumpLateArt?.(z);
  pumpTeaArt?.(z);
  pumpCedarShadows?.(z);pumpLowerFord?.(z);
  const frame=getBridgeUniforms();secs.value=frame.seconds;load.value=frame.load-cz;
  if(z<=ranchEnd+150)ranchUpdate(t,z-rz);
 });
 if(!twoPhase){
 scenes.forEach((scene,i)=>{
  const offset=offsets[i];
  if(offset)scene.position.set(offset.x,offset.y,offset.z);
  scene.name='Wild Ridge '+ids[i];group.add(scene);
 });
 }
 if(streamTea){
  const files=['hedges-part-0-fd4281038918.glb','hedges-part-1-0b51c04d470e.glb','hedges-part-2-f3be8fb4088a.glb','hedges-part-3-7e1311bb4b2f.glb'];
  const nextFrame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
  const launchAt=600;
  pumpTeaArt=z=>{
   if(signal.aborted||stationAtZ(z)<launchAt)return;
   pumpTeaArt=undefined;
   trace('staged-tea-request');
   void (async()=>{
    for(const [i,name] of files.entries()){
     signal.throwIfAborted();
     const data=await (await payload('staged-tea/'+name,signal)).arrayBuffer();
     await nextFrame();signal.throwIfAborted();
     const art=(await loader.parseAsync(data,'')).scene;
     if(signal.aborted){
      art.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of [o.material].flat())m.dispose();}});
      return;
     }
     scenes[1].add(art);
     trace('staged-tea-tile-'+i);
     await nextFrame();
    }
    if(!signal.aborted)trace('staged-tea-mounted');
   })().catch(error=>{
    if(!signal.aborted){trace('staged-tea-failed');console.warn('WR staged tea pilot incomplete',error);}
   });
  };
 }
 if(!twoPhase){
 if(a5Source){a5Source.name='A5 Blender offline tunnel and banked deck';group.add(a5Source);console.info('A5_NATIVE_MOUNT '+a5Source.children.map(o=>o.name).join(','));}
 }
 let mountEntry:((world:T.Group)=>Promise<{dispose():void;stats:unknown}>)|undefined;
 if((import.meta.env.DEV||import.meta.env.PROD)&&['1','2'].includes(params.get('wrCedarEntryCanopy')??'')){
  try{
   const {prepareWrCedarEntryCanopy}=await import('./wr-cedar-entry-canopy');
   mountEntry=await prepareWrCedarEntryCanopy(scenes[3],signal);
  }catch(error){
   signal.throwIfAborted();console.warn('WR cedar entry survey skipped '+String(error));
  }
 }
 openWildlifeVerge(scenes[3]);
 if((import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrAp09CedarEdge')==='1'){
  (await import('./wr-ap09-cedar-edge')).settleDistalCedarEdge(scenes[3]);
 }
 dressRegionalEdges(group);
 trace('part-grass-start');
 if(cedarGrassEnabled){
  const preset=a5?params.get('a5CedarGrassArt'):null;
  const [bake,clumps]=await Promise.all([preset==='1'||preset==='2'||preset==='3'?json('A5-Cedar-Worn-Grass-Material-A'):undefined,preset==='2'||preset==='3'?json('A5-Cedar-Worn-Grass-Scatter-C'):undefined]);
  let grassDeadline=performance.now()+7;
  const grassWork=twoPhase?()=>performance.now()<grassDeadline?undefined:pauseWork().then(()=>{grassDeadline=performance.now()+7;}):undefined;
  trace('part-grass-art-start');
  await (await import('./cedar-grass-dressing')).dressCedarGrass(scenes[3],bake,clumps,preset==='3',grassWork);
  trace('part-grass-art-done');
 }
 // Local production art only: the accepted route and contact surfaces are unchanged.
 trace('part-grass-done');
 await pauseWork();
 trace('part-ap01');
 if(wildRidgeLocalQuery().get('wrAp01')!=='0'){
  const [teaArt,fordArt,jointArt]=await Promise.all([import('./wr-ap01-tea'),import('./wr-ap01-ford'),import('./wr-ap01-joint-faces')]);
  await teaArt.mountAp01Tea(group,slice);
  await pauseWork();updateAp01Ford=await fordArt.mountAp01Ford(group,slice);
  if(wildRidgeLocalQuery().get('wrAp01Joint')!=='0')jointArt.mountAp01JointFaces(group);
 }
 // Both scopes stay side by side until the Tea terrain has passed at-speed QA.
 await pauseWork();
 trace('part-ap03');
 if(wildRidgeLocalQuery().get('wrAp03')==='1'){
    await (await import('./wr-ap03-tea')).mountAp03Tea(group,slice);
    (await import('./wr-ap03-crest')).mountAp03Crest(crest);
  (await import('./wr-ap03-cedar')).mountAp03Cedar(group);
 }
 trace('part-ap04');
 if(wildRidgeLocalQuery().get('wrAp04')==='1'){
  (await import('./wr-ap04-cedar-floor')).dressCedarGroundTexture(scenes[3]);
 }
 if(wildRidgeLocalQuery().get('wrAp04Bank')==='1'){
  (await import('./wr-ap04-tea-seam')).dressTeaFordFarBank(group);
 }
 trace('part-ap-yard');
 const yard=wildRidgeLocalQuery().get('wrAp07JuliaYard');
 if(yard==='1'||yard==='2'){
  await (await import('./wr-ap07-bridge-yard')).mountBridgeYard(crest,signal);
  if(yard==='2'){
   const mount=async()=>{
    const {mountBridgeFacades}=await import('./wr-ap07-bridge-facades');
    signal.throwIfAborted();
    return mountBridgeFacades(crest,signal);
   };
   if(allowDeferredArt&&import.meta.env.VITE_WR_STAGED_LOAD==='1'){
    // Conservative pilot lead distance; not a measured worst-case deadline.
    const launchAt=Math.max(1,stationAtZ(cz+1220)-4200);
    pumpLateArt=z=>{
     if(signal.aborted||stationAtZ(z)<launchAt)return;
     pumpLateArt=undefined;
     trace('staged-facades-request');
     void mount().then(mounted=>{
      if(!signal.aborted)trace(mounted?'staged-facades-mounted':'staged-facades-skipped');
     }).catch(error=>{
      if(!signal.aborted){trace('staged-facades-failed');console.warn('WR staged facade overlay skipped',error);}
     });
    };
   }else await mount();
  }
 }else if(wildRidgeLocalQuery().get('wrAp04Hamlet')==='1'){
  (await import('./wr-ap04-crest-landing')).mountCrestHamletLanding(crest);
 }
 trace('part-ap-ford');
 if(wildRidgeLocalQuery().get('wrAp04FordToe')==='1'){
  (await import('./wr-ap04-ford-return-foot')).dressFordReturnFoot(group);
 }
 if(wildRidgeLocalQuery().get('wrAp04CedarRim')==='1'){
  (await import('./wr-ap04-cedar-ridge')).dressCedarExitRidge(group);
 }
 if(wildRidgeLocalQuery().get('wrAp04TeaVista')==='1'){
  (await import('./wr-ap04-tea-upper-vista')).warmTeaUpperVista(group);
 }
 if(wildRidgeLocalQuery().get('wrAp04FordRevetment')==='1'){
  (await import('./wr-ap04-ford-revetment')).mountFordStoneToe(group);
 }
 await pauseWork();
 trace('part-ap-tea-mouth');
 const teaMouth=wildRidgeLocalQuery().get('wrAp05Mouth');
 if(teaMouth==='1'||teaMouth==='2'){
  await (await import('./wr-ap05-tea-mouth')).roundTeaGorgeMouth(group,slice);
  if(teaMouth==='2')(await import('./wr-ap05-tea-gorge-apron-baked')).installTeaGorgeApron(group);
 }
 if(wildRidgeLocalQuery().get('wrAp05RanchFar')==='1'){
  (await import('./wr-ap05-ranch-tea-apron')).softenDistalRanchTeaSlope(group);
 }
 if(wildRidgeLocalQuery().get('wrAp05CrestTerraces')==='1'){
  (await import('./wr-ap05-crest-terraces')).mountCrestServiceTerraces(crest);
 }
 if((import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrBypassBench')==='1'){
  (await import('./wr-ap19-ford-bypass-bench')).seatFordBypassBench(scenes[2]);
 }
 if(wildRidgeLocalQuery().get('wrAp06FordContour')==='1'){
  (await import('./wr-ap06-ford-bench-contour')).contourFordBench(scenes[2]);
 }
 if(wildRidgeLocalQuery().get('wrAp05FordStone')==='1'){
  (await import('./wr-ap05-ford-stonework')).mountFordBenchStonework(scenes[2]);
 }
 const abutment=wildRidgeLocalQuery().get('wrAp05FordAbutment');
 if(abutment==='1'||abutment==='2'){
  (await import('./wr-ap05-ford-abutment-baked')).installFordReturnAbutment(scenes[2],abutment==='2');
 }
 if((import.meta.env.DEV||import.meta.env.PROD) && wildRidgeLocalQuery().get('wrAp07FordNeutral')==='1'){
  const bench=scenes[2].getObjectByName('Graded_upper_road_earthwork_-_return_bench');
  if(bench instanceof T.Mesh && bench.material instanceof T.Material)bench.material=new T.MeshBasicMaterial({color:0xb7ae99,side:bench.material.side});
 }
 if(wildRidgeLocalQuery().get('wrAp07FordBounce')==='1'){
  (await import('./wr-ap07-ford-bounce')).fitFordCreekBounce(scenes[2]);
 }
 await pauseWork();
 trace('part-ap-cedar-stone');
 if(wildRidgeLocalQuery().get('wrAp05CedarStone')==='1'){
  (await import('./wr-ap05-cedar-shale')).dressCedarBakedShale(scenes[3]);
 }
 if(wildRidgeLocalQuery().get('wrAp06TeaTall')==='1'){
  (await import('./wr-ap06-tea-distal-ridge')).mountTeaDistalRidge(group);
 }
 if(wildRidgeLocalQuery().get('wrAp07TeaWings')==='1'){
  (await import('./wr-ap07-tea-wings')).dressDistantTeaWings(group);
 }
 await pauseWork();
 trace('part-canopy-start');
 const conifers=wildRidgeLocalQuery().get('wrAp06Conifers');
 const canopyLevel=params.get('wrProductionCanopy');
 if((import.meta.env.DEV||import.meta.env.PROD)&&(canopyLevel==='1'||canopyLevel==='2'||canopyLevel==='3')){
  trace('canopy-production-import');
  const {mountWrProductionCanopy}=await import('./wr-production-canopy');
  trace('canopy-production-start');
  const canopy=await mountWrProductionCanopy({cedar:scenes[3],crest},signal,canopyLevel==='3'?'crest':undefined);
  trace('canopy-production-done');
  if(canopyLevel==='3'){
   trace('canopy-cedar-import');
   const {mountConiferReplacements}=await import('./wr-ap06-conifer-swap');
   const stock=params.get('wrFinalCedarStock')==='1'?(await import('../../content/stages/mountain/wr-final-cedar-stock.json')).default:undefined;
   trace('canopy-cedar-start');
   await mountConiferReplacements(scenes[3],crest,6,'cedar',stock);
   trace('canopy-cedar-done');
  }
  if(canopyLevel==='3'&&params.get('wrFinalCrestStock')==='1'){
   trace('canopy-crest-import');
   try{const {mountWrFinalCrestStock}=await import('./wr-final-crest-stock');trace('canopy-crest-start');await mountWrFinalCrestStock(crest,signal);trace('canopy-crest-done');}catch(error){signal.throwIfAborted();console.warn('WR final crest stock retained original '+String(error));}
  }
  if(signal.aborted){canopy.dispose();signal.throwIfAborted();}
  updateCanopy=canopy.update;
  if(params.get('wrCanopyDiag')==='1') console.info('WR canopy '+JSON.stringify(canopy.stats));
 }else if(conifers==='1'||conifers==='2'||conifers==='3'||conifers==='4'||conifers==='5'){
  await (await import('./wr-ap06-conifer-swap')).mountConiferReplacements(scenes[3],crest,Number(conifers));
 }
 trace('part-canopy-done');
 if(wildRidgeLocalQuery().get('wrAp06FordBanks')==='1'){
  (await import('./wr-ap06-ford-riparian')).mountFordRiparian(scenes[2]);
 }
 if(wildRidgeLocalQuery().get('wrAp06CrestFringe')==='1'){
  await (await import('./wr-ap06-crest-fringe')).mountCrestFringe(crest);
 }
 await pauseWork();
 trace('part-r13-start');
 if((import.meta.env.DEV||import.meta.env.PROD)&&(import.meta.env.PROD||import.meta.env.VITE_WR_R13_BEATS==='1')){
  const {mountCedarEnclosure}=await import('./wr-r13-cedar-enclosure');
  console.info('WR R13 planted '+JSON.stringify(mountCedarEnclosure(group,scenes[3])));
 }
 addCedarGallery(group);
 addFinishTurnout(group);
 trace('part-r13-done');
 if(import.meta.env.DEV&&wildRidgeLocalQuery().get('wrSceneSample')==='1'){await (await import('./wr-scene-recovery-sample')).mountWrSceneSample(group);}
 if((import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrSceneSpur')==='1'){
  const spur=await loader.parseAsync(await (await payload('wr-scene-julia-cedar-spur.glb',signal)).arrayBuffer(),'');
  spur.scene.name='Right-bank cedar spur | Julia';group.add(spur.scene);
  if(wildRidgeLocalQuery().get('wrSceneFinish')==='1') (await import('./wr-junction-composition')).mountWrJunctionComposition(group);
 }
 if((import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrForestToe')==='1'){(await import('./wr-right-slope-foot')).mountRightSlopeFoot(group);}
 if((import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrTeaValley')==='1'){(await import('./wr-tea-valley-horizon')).mountTeaValleyHorizon(group);}
 if((import.meta.env.DEV||import.meta.env.PROD)){const teaBank=wildRidgeLocalQuery().get('wrTeaBankRoll');if(teaBank==='1'||teaBank==='2'){const a=await import('./wr-tea-bank-roll');a.rollTeaBank(group);if(teaBank==='2')a.finishTeaBankRockTint(group);}}
 if((import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrFordWoodland')==='1'){
  await (await import('./wr-ap20-ford-woodland')).mountFordWoodland(group);
 }
 if((import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrFordCopse')==='1'){await (await import('./wr-ford-cedar-copses')).plantFordCedarCopses(group);}
 if((import.meta.env.DEV||import.meta.env.PROD)){const ribSite=wildRidgeLocalQuery().get('wrWeatheredRib');if(ribSite==='1'||ribSite==='2'){const ribFile=ribSite==='2'?'wr-scene-julia-weathered-rib-b.glb':'wr-scene-julia-weathered-rib.glb';const rib=await loader.parseAsync(await (await payload(ribFile,signal)).arrayBuffer(),'');group.add(rib.scene);}}
 const bankForm=wildRidgeLocalQuery().get('wrBankForm'); if((import.meta.env.DEV||import.meta.env.PROD)&&(bankForm==='1'||bankForm==='2')){(await import('./wr-bank-shape-study')).mountWrReachableBankShape(group,bankForm==='2');}
 await pauseWork();
 trace('part-road-art-start');
 const wrRoadArt=params.get('wrRoadSurface');
 if((import.meta.env.DEV||import.meta.env.PROD)&&(wrRoadArt==='1'||wrRoadArt==='2'||wrRoadArt==='3')){
  const road=await import('./wr-road-surface');
  const authored=wrRoadArt!=='1'?await road.loadWrRoadSurfaceMaps(root,signal):undefined;
  road.mountWrRoadSurface({tea:scenes[1],ford:scenes[2],cedar:scenes[3],crest:scenes[4],joints:scenes[5]},authored,wrRoadArt==='3');
 }
 trace('part-road-art-done');
 await pauseWork();
 trace('upper-ford-start');
 const wp04Upper=params.get('wrWP04Upper');
 if((import.meta.env.DEV||import.meta.env.PROD)&&(wp04Upper==='1'||wp04Upper==='2')){
  const {mountUpperFordBanks}=await import('./wr-wp04-upper-ford');
  await mountUpperFordBanks(group,scenes[2],signal,wp04Upper==='2');
 }
 await pauseWork();
 trace('part-wp04-main-start');
 const wp04=params.get('wrWP04');
 if((import.meta.env.DEV||import.meta.env.PROD)&&(wp04==='1'||wp04==='2')){
  signal.throwIfAborted();
  const mountOriginal=async()=>(await import('./wr-wp04-ford-cedar')).mountFordCedarWP04(group);
  const result=await (async()=>{
   if(import.meta.env.VITE_WR_LOWER_FORD_BAKED==='1'&&a5&&wp04==='2'){
    try{
     const {mountBakedLowerFord}=await import('./wr-lower-ford-packet');
     const staged=allowDeferredArt&&import.meta.env.VITE_WR_LOWER_FORD_STAGED==='1';
     const result=await mountBakedLowerFord(group,signal,staged?'shelf':'all');
     if(staged){
      // Lab envelope: nearest decorative bound Z=4695.6, far plane 4100;
      // reserve 25 m for chase offset/camera motion and another 2 s at 303 km/h.
      // This conservative main-view envelope is not proof of reflections.
      const need=stationAtZ(4695-4100-25)-2*303/3.6;
      let launched=false,ready=false,missed=false;
      pumpLowerFord=z=>{
       const s=stationAtZ(z);
       if(signal.aborted){pumpLowerFord=undefined;return;}
       if(!ready&&!missed&&s>=need){missed=true;trace('lower-ford-decor-deadline-miss');}
       if(launched||s<40)return;
       launched=true;
       trace('lower-ford-decor-request');
       const beforeAttach=render&&stage&&import.meta.env.VITE_WR_LOWER_FORD_PREWARM==='1'?
        async(layer:T.Group,maps:Iterable<T.Texture>)=>{
         for(const map of maps){
          await new Promise<void>(ok=>requestAnimationFrame(()=>ok()));
          signal.throwIfAborted();
          render.renderer.initTexture(map);
         }
         trace('lower-ford-decor-textures-primed');
         await new Promise<void>(ok=>requestAnimationFrame(()=>ok()));
         signal.throwIfAborted();
         await render.renderer.compileAsync(layer,render.camera,stage);
         signal.throwIfAborted();
         trace('lower-ford-decor-programs-primed');
        }:undefined;
       void mountBakedLowerFord(group,signal,'decor',beforeAttach).then(()=>{
        if(signal.aborted)return;
        ready=true;trace('lower-ford-decor-attached');pumpLowerFord=undefined;
       }).catch(error=>{
        if(!signal.aborted){trace('lower-ford-decor-failed');console.warn('Lab lower Ford decoration incomplete',error);}
       });
      };
     }
     trace('lower-ford-baked');
     return result;
    }catch(error){
     signal.throwIfAborted();
     trace('lower-ford-bake-fallback');
     console.warn('Prepared lower Ford retained original',error);
    }
   }
   return mountOriginal();
  })();
  if(signal.aborted){result.dispose();signal.throwIfAborted();}
  if(wp04==='2'){
   const toe=(await import('./wr-wp04-native-toe')).connectWP04NativeToe(group);
   console.info('WR WP04 toe '+JSON.stringify(toe));
  }
  if(params.get('wrWP04diag')==='1'){
   const {dispose:_,...stats}=result;
   console.info('WR WP04 built '+JSON.stringify(stats));
  }
 }
 trace('part-wp05-start');
 if((import.meta.env.DEV||import.meta.env.PROD)&&params.get('wrWP05')==='1'){
  const {mountCedarCrestWP05}=await import('./wr-wp05-cedar-crest');
  const result=await mountCedarCrestWP05(group,signal);
  if(signal.aborted){result.dispose();signal.throwIfAborted();}
  const {dispose:_,...stats}=result;
  console.info('WR WP05 '+JSON.stringify(stats));
 }
 if(!twoPhase){
 trace('part-pasture-start');
 const pastureProduction=params.get('wrPastureProduction');
 if((import.meta.env.DEV||import.meta.env.PROD)&&(pastureProduction==='1'||pastureProduction==='2')){
  const {mountPasture}=await import('./wp01-pasture.mjs');
  const a4PastureRef=(import.meta.env.DEV||import.meta.env.PROD) && (a5||import.meta.env.VITE_WR_A4_ROUTE==="1")?await import("./canyon-road-baseline"):{point,stationAtZ,sample};
  await mountPasture(ranch,{point:a4PastureRef.point,stationAtZ:a4PastureRef.stationAtZ,legalHalf:(s:number,u:number)=>halfForSide(a4PastureRef.sample(s),u)},root,signal,pastureProduction==='2'?2:1,r8Art);
 }
 trace('part-pasture-done');
 if(r8Art){
  const paint=ranch.getObjectByName('Markings');
  if(!(paint instanceof T.Mesh)||!(paint.material instanceof T.ShaderMaterial)||
     !paint.material.fragmentShader.includes('float chip=n2(p.xz*7.);'))throw Error('R8 Ranch lane paint changed');
  paint.material.fragmentShader=paint.material.fragmentShader.replace('float f=pow(',`
   float bays=smoothstep(504.,543.,p.z)*(1.-smoothstep(611.,649.,p.z));
   float climb=smoothstep(173.,214.,p.z)*(1.-smoothstep(346.,400.,p.z));
   base*=1.-max(bays,climb)*smoothstep(.43,.76,n2(p.xz*.39))*(.14+.21*chip);
   float f=pow(`);
  paint.material.needsUpdate=true;
 }
 }
 await pauseWork();
 trace('part-entry-start');
 if(mountEntry){
  try{
   const entry=await mountEntry(group);
   if(signal.aborted){entry.dispose();signal.throwIfAborted();}
   console.info('WR cedar entry '+JSON.stringify(entry.stats));
  }catch(error){
   signal.throwIfAborted();console.warn('WR cedar entry retained current scene '+String(error));
  }
 }
 trace('part-understory-start');
 const understoryMode=params.get('wrCedarUnderstory');
 if((import.meta.env.DEV||import.meta.env.PROD)&&(understoryMode==='1'||understoryMode==='2')){
  try{
   const {mountWrCedarUnderstory}=await import('./wr-cedar-understory');
   const banks:{mesh:T.Mesh;slots:number[]}[]=[];
   if(understoryMode==='2')scenes[3].getObjectByName('Terrain')?.traverse(o=>{
    if(!(o instanceof T.Mesh)||!o.visible||!/^Terrain001_[23]$/.test(o.name))return;
    const slots=(Array.isArray(o.material)?o.material:[o.material]).flatMap((m,i)=>/^(?:Moss bank|Forest floor)/.test(m.name)?[i]:[]);
    if(slots.length)banks.push({mesh:o,slots});
   });
   const result=await mountWrCedarUnderstory(group,scenes[3],signal,
    understoryMode==='2'?{cp03:gates[2]?.at??NaN,banks}:undefined);
   console.info('WR cedar understory '+JSON.stringify(result.stats));
  }catch(error){
   signal.throwIfAborted();
   console.warn('WR cedar understory skipped '+String(error));
  }
 }
 trace('part-forest-mouth-start');
 if((import.meta.env.DEV||import.meta.env.PROD)&&['1','2'].includes(params.get('wrForestMouth')??'')){
  try{
   const {mountWrForestMouth}=await import('./wr-cedar-understory');
   const result=await mountWrForestMouth(group,gates[2]?.at??NaN,signal);
   console.info('WR WP06c forest mouth '+JSON.stringify(result.stats));
  }catch(error){
   signal.throwIfAborted();
   console.warn('WR WP06c retained forest mouth '+String(error));
  }
 }
 trace('part-forest-mouth-done');
 if((import.meta.env.DEV||import.meta.env.PROD)&&params.get('wrTeaRimClosure')==='1'){
  try{const {mountTeaRimContinuation}=await import('./wr-tea-rim-closure');mountTeaRimContinuation(group,signal);}
  catch(error){signal.throwIfAborted();console.warn('WR tea rim continuation retained original '+String(error));}
 }
 if((import.meta.env.DEV||import.meta.env.PROD)&&['2','3'].includes(params.get('wrTeaFordRelief')??'')){
  try{const {mountTeaHeadland}=await import('./wr-wp07-tea-ford-relief');mountTeaHeadland(group,signal,params.get('wrTeaFordRelief')==='3');}
  catch(error){signal.throwIfAborted();console.warn('WR Tea headland skipped '+String(error));}
 }
 if((import.meta.env.DEV||import.meta.env.PROD)&&params.get('wrTeaFordRelief')==='1'){
  try{
   const {mountTeaFordRelief}=await import('./wr-wp07-tea-ford-relief');
   const stats=mountTeaFordRelief(group,signal);
   console.info('WR WP07 Tea–Ford relief '+JSON.stringify(stats));
  }catch(error){
   signal.throwIfAborted();
   console.warn('WR WP07 retained current Tea–Ford bank '+String(error));
  }
 }
 trace('part-last-geom-start');
 if(r8Engineering)(await import('./wr-ford-delineators')).replaceFordDelineators(scenes[2]);
 await pauseWork();
 trace('part-h3-banks-start');
 if(h3Repair){
  let atlas=false;
  if(import.meta.env.VITE_WR_LEAF_ATLAS==='1'&&matchMedia('(pointer:coarse)').matches){
   try{atlas=await (await import('./wr-cedar-leaf-atlas')).mountCedarLeafAtlas(group,signal);}
   catch(error){signal.throwIfAborted();console.warn('WR leaf atlas fallback',error);}
  }
  updateBanks=await (await import('./wr-h3-banks')).mountH3Banks(group,atlas,twoPhase,slice);
 }
 await pauseWork();
 trace('part-cp4-slope-start');
 if(sun&&(import.meta.env.DEV||import.meta.env.PROD)&&params.get('wrH3R10')==='1'&&params.get('wrH3CP4Slope')!=='0'){
  try{
   const {mountCP4Slope}=await import('./wr-r10-cp4-slope');
   updateSlope=await mountCP4Slope(group,sun,signal,slice);
  }catch(error){signal.throwIfAborted();console.warn('WR CP4 slope skipped',error);}
 }
 await pauseWork();
 trace('part-cedar-shadow-start');
 if(sun && (import.meta.env.DEV||import.meta.env.PROD) && params.get('wrH3R10')==='1' && params.get('wrCedarRoadShadows')!=='0'){
  if(import.meta.env.VITE_WR_A4_ROUTE==='1'&&params.get('a4CedarAB')==='E'){
   const {mountA4SunwardTrial}=await import('./wr-a4-sunward-trial');
   console.info('WR Cedar sunward trial '+JSON.stringify(mountA4SunwardTrial(scenes[3],sun)));
  }
  const {mountCedarRoadShadows,stageCedarRoadShadows}=await import('./wr-cedar-road-shadows');
  const start=gates[2].at+60,end=gates[3].at+130;
  const report=(stats:ReturnType<typeof mountCedarRoadShadows>)=>{
   if(params.get('wrCanopyDiag')==='1')console.info('WR cedar road shadows '+JSON.stringify(stats));
  };
  if(allowDeferredArt&&import.meta.env.VITE_WR_STAGED_SHADOWS==='1'){
   // The first driving stretch is kept intact; this layer belongs beyond CP3.
   pumpCedarShadows=z=>{
    if(signal.aborted||stationAtZ(z)<1800)return;
    pumpCedarShadows=undefined;
    trace('staged-shadows-request');
    void stageCedarRoadShadows(group,scenes[3],sun,start,end,signal).then(({stats,maxSliceMs})=>{
     if(signal.aborted)return;
     trace('staged-shadows-mounted');
     report(stats);
     if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')console.info('WR staged shadow slice '+maxSliceMs);
    }).catch(error=>{if(!signal.aborted){trace('staged-shadows-failed');console.warn('WR staged shadow layer skipped',error);}});
   };
  }else report(mountCedarRoadShadows(group,scenes[3],sun,start,end));
 }
 if(a5&&(import.meta.env.PROD||import.meta.env.VITE_WR_A5_FORD_LEAD==='1')){
  const {mountA5FordLead}=await import('./wr-a5-ford-lead');mountA5FordLead(group);
 }
 if(!twoPhase){
 if(a5){
  const offlineRanch=(await loader.parseAsync(await (await payload(import.meta.env.VITE_WR_MOBILE_FAST==='1'?'A5-ranch-road-only.glb':'A5-ranch-deck-source-trim.glb',signal)).arrayBuffer(),'')).scene;
  for(const n of ['Pavement','Shoulders','Markings']){
   const rendered=ranch.getObjectByName(n),cut=offlineRanch.getObjectByName(n);
   if(!(rendered instanceof T.Mesh)||!(cut instanceof T.Mesh))throw Error('A5 native road gen missing '+n);
   offlineRanch.updateMatrixWorld(true);rendered.updateWorldMatrix(true,false);
   const toRanch=new T.Matrix4().makeTranslation(integration!.ranch.x,integration!.ranch.y,integration!.ranch.z);
   const g=cut.geometry.applyMatrix4(rendered.matrixWorld.clone().invert().multiply(toRanch).multiply(cut.matrixWorld));
   if(!g.hasAttribute('uv')||n==='Pavement'){const uv=new Float32Array(g.getAttribute('position').count*2);if(n==='Pavement')for(let i=0;i<uv.length/2;i++)uv[i*2]=i%2;g.setAttribute('uv',new T.BufferAttribute(uv,2));}
   if(n==='Pavement'&&h3Repair){const p=g.getAttribute('position'),weights=new Float32Array(p.count),q=new T.Vector3();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i).applyMatrix4(rendered.matrixWorld);const s=stationAtZ(q.z),row=sample(s);weights[i]=T.MathUtils.smoothstep(s,225,300)*(1-T.MathUtils.smoothstep(s,535,605))*T.MathUtils.clamp((q.x-row.x)*Math.cos(row.heading)/row.leftHalf,0,1.12);}g.setAttribute('h3Outer',new T.BufferAttribute(weights,1));}
   rendered.geometry.dispose();rendered.geometry=g;
  }
  console.info('A5_OFFLINE_DECK_BOUND');
  const cue=(await loader.parseAsync(await (await payload('A5-tunnel-guide.glb',signal)).arrayBuffer(),'')).scene;
  cue.name='A5 baked non-colliding tunnel wayfinding';group.add(cue);
  console.info('A5_GUIDANCE_READY '+cue.children.length);
  const emergency=(await loader.parseAsync(await (await payload('A5-tunnel-emergency-stations.glb',signal)).arrayBuffer(),'')).scene;
  emergency.name='A5 | Blender emergency call stations';group.add(emergency);
  if(import.meta.env.DEV&&(params.get('a5Inspect')==='1'||import.meta.env.VITE_WR_A5_FORD_LEAD==='1'))Object.assign(window,{nativeA5Scene:group});
 }
 }
 trace('part-a4-tunnel-start');
 if(import.meta.env.DEV && import.meta.env.VITE_WR_A4_ROUTE==='1') await (await import('./wr-a4-private-scene')).mountA4Prototype(group,ranch,scenes[5],signal);
 trace('part-a4-tunnel-done');
 if(import.meta.env.VITE_WR_STAGED_TEA_CAPTURE==='1'){
  const hedge=scenes[1].children.find(o=>String(o.userData.name??o.name)==='Tea estate hedges');
  if(!hedge)throw Error('Tea source hedge missing');
  const data:unknown[]=[];
  hedge.updateWorldMatrix(true,true);
  hedge.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   const g=o.geometry,p=g.getAttribute('position');
   if(!g.index)throw Error('Tea source expected indexed primitives');
   g.computeBoundingBox();
   data.push({name:o.name,indices:Array.from(g.index.array),type:g.index.array.constructor.name,vertices:p.count,matrix:o.matrixWorld.toArray(),bounds:[g.boundingBox!.min.toArray(),g.boundingBox!.max.toArray()]});
  });
  Object.assign(window,{wrTeaHedgeCapture:data});
 }
 trace('segment-following-world-ready');
 };
 if(twoPhase){
  let updateCanopy:((s:number)=>void)|undefined,updateCP4:((t:number)=>void)|undefined;
  const boundaries=gates.slice(0,4).map(g=>g.at);

 let roadPalette:Promise<[Awaited<ReturnType<typeof import('./wr-road-surface').loadWrRoadSurfaceMaps>>, {texture:T.DataTexture;grid:T.Vector4;firstZ:number}]>|undefined;
 const preparedRoadArt=()=>roadPalette??=(async()=>{
  const r=await import('./wr-road-surface');signal.throwIfAborted();
  const [meta,bytes]=await Promise.all([payload('wr-a5-road-lookup-v1.json',signal).then(response=>response.json()),payload('wr-a5-road-lookup-v1.bin.gz',signal).then(response=>response.arrayBuffer())]);
  const raw=new Uint8Array(bytes),stream=raw[0]===31&&raw[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw);
  const floats=new Float32Array(await stream.arrayBuffer());signal.throwIfAborted();
  const grid=new T.Vector4().fromArray(meta.grid);
  if(meta.version!==1||grid.x!==512||floats.length!==grid.x*grid.y*4||meta.byteLength!==floats.byteLength||!gates.every((g,i)=>Math.abs(meta.cp[i]-g.at)<1e-7))throw Error('Wrong road palette route table');
  const maps=await r.loadWrRoadSurfaceMaps(root,signal);signal.throwIfAborted();
  const texture=new T.DataTexture(floats,grid.x,grid.y,T.RGBAFormat,T.FloatType);
  texture.name='Wild Ridge road surface | course lookup';texture.minFilter=texture.magFilter=T.NearestFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
  signal.addEventListener('abort',()=>{texture.dispose();Object.values(maps).flat().forEach(m=>m.dispose());},{once:true});
  return [maps,{texture,grid,firstZ:meta.firstZ}];
 })();
  const prepareNext=async(i:number)=>{
   if(i>=1&&i<=4)void preparedRoadArt().catch(error=>{if(!signal.aborted)console.warn('Prepared road palette unavailable',error);});

   trace('chunk-'+ids[i]+'-request');
   if(i===1){
    // Optional landscape is deliberately not awaited by road preparation.
    void (async()=>{
     trace('tea-horizon-request');
     const p=await (await payload('tea-valley-horizon-v1.json',signal)).json();
     signal.throwIfAborted();
     if(p.version!==1||p.name!=='Tea ravine | continuous distant watershed'||p.mesh?.material?.type!=='MeshLambertMaterial')throw Error('Bad Tea horizon packet');
     await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));signal.throwIfAborted();
     const geo=new T.BufferGeometryLoader().parse(p.mesh.geometry),mat=new T.MaterialLoader().parse(p.mesh.material);
     const layer=new T.Group(); layer.name=p.name;
     const mesh=new T.Mesh(geo,mat);mesh.name=p.mesh.name;layer.add(mesh);
     mesh.onAfterRender=()=>{trace('tea-horizon-first-drawn');mesh.onAfterRender=()=>{};};
     signal.addEventListener('abort',()=>{layer.removeFromParent();geo.dispose();mat.dispose();},{once:true});
     group.add(layer);
     trace('tea-horizon-mounted');
    })().catch(error=>{if(!signal.aborted){trace('tea-horizon-fallback');console.warn('Tea distant fallback retained',error);}});
   }

   let block:T.Group;
   if(i===1){
     const bytes=await (await payload('tea-estate-ap01.glb',signal)).arrayBuffer();
     const baked=(await loader.parseAsync(bytes,'')).scene;
     const candidates:T.Object3D[]=[];
     baked.traverse(node=>{if(node.userData.bakeName==='Wild Ridge tea')candidates.push(node);});
     const scene=candidates[0];
     if(!scene||candidates.length!==1)throw Error('Unexpected Tea GLB root');
     scene.traverse(node=>{const name=node.userData.bakeName;if(typeof name==='string')node.name=name;});
     if(!scene.children.some(child=>child.name==='AP01 Tea | contour estate and dry-stone switchback'))throw Error('Tea estate missing from baked scene');
     scene.removeFromParent();
     block=new T.Group(); block.position.copy(scene.position); block.quaternion.copy(scene.quaternion); block.scale.copy(scene.scale); for(const node of [...scene.children])block.add(node);
     trace('chunk-tea-baked-ap01');
   } else block=await loadMesh(ids[i]);
   trace('chunk-'+ids[i]+'-decode-done');
   if(signal.aborted){block.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of [o.material].flat())m.dispose();}});signal.throwIfAborted();}
   if(i===4)installBridge(block);
   if(i===2){
    void (async()=>{
      const bytes=await (await payload('tea-gorge-apron-ap05.glb',signal)).arrayBuffer();
      signal.throwIfAborted();
      const pack=(await loader.parseAsync(bytes,'')).scene;
      const dispose=()=>{pack.removeFromParent();pack.traverse(n=>{if(n instanceof T.Mesh){n.geometry.dispose();for(const m of [n.material].flat())m.dispose();}});};
      if(signal.aborted){dispose();return;}
      signal.addEventListener('abort',dispose,{once:true});
      group.add(pack);trace('tea-horizon-apron-mounted');
    })().catch(error=>{if(!signal.aborted){trace('tea-horizon-apron-fallback');console.warn('Tea gorge far apron unavailable',error);}});
   }

   scenes[i]=block;mountNative(block,i);
   if(i===2)mountFordEdgeLamps(block,signal);
   if(i===3)mountCedarLaneRock(group,group);
   if(i===3)void(async()=>{
    trace('chunk-cedar-floor-request');
    const bytes=await (await payload('cedar-floor-native-v1.bin.gz',signal)).arrayBuffer();
    const raw=new Uint8Array(bytes),stream=raw[0]===31&&raw[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw);
    const decoded=await stream.arrayBuffer();signal.throwIfAborted();
    const offset=new DataView(decoded).getUint32(0,true);
    if(offset<5||offset>16384||offset%4!==0||offset>decoded.byteLength)throw Error('Cedar terrain material header');
    const p=JSON.parse(new TextDecoder().decode(new Uint8Array(decoded,4,offset-4)));
    if(p.version!==1||p.meshes.length!==5||p.tile.width!==128||p.tile.height!==128||p.payloadLength!==decoded.byteLength-offset)throw Error('Cedar terrain material manifest');
    trace('chunk-cedar-floor-decode-done');
    const tex=new T.DataTexture(new Uint8Array(decoded,offset+p.tile.offset,128*128*4),128,128,T.RGBAFormat);
    tex.name='Wild Ridge | needle duff and moss surface';tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true;
    const staged=p.meshes.map((m:{name:string;vertices:number;uv:number;rgb:number;color:number[];roughness:number})=>{
     const o=block.getObjectByName('Terrain')?.getObjectByName(m.name);
     if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||o.geometry.attributes.position.count!==m.vertices)throw Error('Cedar terrain vertex stream '+m.name);
     return {o,m};
    });
    const materials:T.Material[]=[];
    signal.addEventListener('abort',()=>{tex.dispose();for(const m of materials)m.dispose();},{once:true});
    await new Promise<void>(done=>requestAnimationFrame(()=>done()));signal.throwIfAborted();
    for(const {o,m} of staged){
      const source=o.material as T.MeshStandardMaterial;
      o.geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(decoded,offset+m.uv,m.vertices*2),2));
      o.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(decoded,offset+m.rgb,m.vertices*3),3));
      const material=source.clone();material.map=tex;material.vertexColors=true;material.color.fromArray(m.color);material.roughness=m.roughness;o.material=material;materials.push(material);
    }
    trace('chunk-cedar-floor-attached');
   })().catch(error=>{if(!signal.aborted){trace('cedar-floor-failed');console.warn('Prepared Cedar floor unavailable',error);}});

   if(i>=1&&i<=4)void (async()=>{
    const [r,[maps,lookup]]=await Promise.all([import('./wr-road-surface'),preparedRoadArt()]);signal.throwIfAborted();
    await new Promise<void>(done=>requestAnimationFrame(()=>done()));signal.throwIfAborted();
    const id=ids[i] as 'tea'|'ford'|'cedar'|'crest';
    r.mountWrRoadSurface({[id]:block,...i===1?{joints:scenes[5]}:{}},maps,true,lookup);
    trace('surface-'+id+'-mounted');
   })().catch(error=>{if(!signal.aborted){trace('road-surface-failed');console.warn('Prepared regional road art',error);}});

   if(i===3){
    void (async()=>{

     const read=async(f:string)=>{
      const res=await payload(f,signal),raw=new Uint8Array(await res.arrayBuffer());
      const packed=raw[0]===31&&raw[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw);
      return packed.json();
     };
     const [stock,extra]=await Promise.all([read('cedar-stock-instances-v1.json.gz'),read('cedar-enclosure-v1.json.gz')]);signal.throwIfAborted();
     for(const p of [stock,extra])if(p.version!==1||p.route?.join(',')!==block.position.toArray().join(',')||p.source!==stock.source)throw Error('Invalid Cedar package');
     if(stock.layers?.length!==2||extra.layers?.length!==10)throw Error('Cedar canopy inventory differs');
     const roots:T.InstancedMesh[]=[],maps=new Map<string,T.Texture>(),meshTemplates=new Map<string,T.BufferGeometry>();
     const dispose=()=>{
      for(const mesh of roots){mesh.removeFromParent();mesh.dispose();(mesh.material as T.Material).dispose();}
      for(const g of meshTemplates.values())g.dispose();
      for(const map of maps.values())map.dispose();
     };
     try{
      for(const [i,l] of [...stock.layers,...extra.layers].entries()){
       const name=l.material.map;
       if(!['Bark_NormalTree.png','pine_color.png',''].includes(name)||!Number.isInteger(l.count)||l.count<1||l.count>512||l.values.length!==16*l.count||l.colors.length!==3*l.count)throw Error('Invalid Cedar canopy layer');
       let tex=maps.get(name);
       if(name&&!tex){tex=await new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/'+name);maps.set(name,tex);signal.throwIfAborted();tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;}
       const mat=new T.MeshLambertMaterial({map:tex??null,color:l.material.color,side:l.material.side,alphaTest:l.material.alphaTest});
       const key=JSON.stringify(l.template);let g=meshTemplates.get(key);
       if(!g){g=new T.BufferGeometryLoader().parse(l.template);meshTemplates.set(key,g);}
       const mesh=new T.InstancedMesh(g,mat,l.count);mesh.name=l.name;
       mesh.instanceMatrix.array.set(l.values);mesh.instanceMatrix.needsUpdate=true;
       mesh.instanceColor=new T.InstancedBufferAttribute(Float32Array.from(l.colors),3);
       if(i>=2){mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;mesh.matrix.fromArray(l.transform);}
       mesh.computeBoundingSphere();roots.push(mesh);
       await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));signal.throwIfAborted();
      }
      block.add(...roots);signal.addEventListener('abort',dispose,{once:true});
      trace('canopy-cedar-stock-mounted');trace('canopy-cedar-enclosure-mounted');
     }catch(error){dispose();throw error;}
    })().catch(error=>{if(!signal.aborted){trace('canopy-cedar-stock-failed');console.warn('Prepared Cedar canopy',error);}});
   }

   if(i===3)void(async()=>{
    const raw=new Uint8Array(await(await payload('cedar-shadow-original-a5-01.json.gz',signal)).arrayBuffer());signal.throwIfAborted();
    const response=raw[0]===31&&raw[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw);
    const p=await response.json();signal.throwIfAborted();
    if(p.version!==1||p.name!=='Cedar road | dawn-aligned tree shadow'||p.material.type!=='ShaderMaterial')throw Error('Invalid prepared Cedar shadow asset');
    const geo=new T.BufferGeometryLoader().parse(p.geometry),mat=new T.MaterialLoader().parse(p.material);
    if(geo.getIndex()?.count!==3*p.stats.triangles){geo.dispose();mat.dispose();throw Error('Prepared Cedar shadow index does not match its manifest');}
    const mesh=new T.Mesh(geo,mat);mesh.name=p.name;mesh.raycast=()=>{};
    signal.addEventListener('abort',()=>{mesh.removeFromParent();geo.dispose();mat.dispose();},{once:true});
    group.add(mesh);trace('canopy-cedar-road-shadows-mounted');
   })().catch(error=>{if(!signal.aborted){trace('canopy-cedar-road-shadows-failed');console.warn('Prepared Cedar road shadows',error);}});

   if(i===3)void (async()=>{
     const bytes=new Uint8Array(await (await payload('cedar-gallery-a5-01.json.gz',signal)).arrayBuffer());
     const stream=bytes[0]===31&&bytes[1]===139?new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(bytes);
     const p=await stream.json();signal.throwIfAborted();
     if(p.version!==1)throw Error('Bad Cedar shelter packet');
     const g=new T.ObjectLoader().parse(p.object);
     if(g.name!=='Cedar rockfall gallery')throw Error('Bad Cedar shelter root');
     group.add(g);trace('canopy-cedar-gallery-mounted');
   })().catch(error=>{if(!signal.aborted){trace('canopy-cedar-gallery-failed');console.warn('Prepared Cedar gallery',error);}});
   if(i===4){
    void import('./wr-production-canopy').then(async({mountWrProductionCanopy})=>{
      signal.throwIfAborted();
      const canopy=await mountWrProductionCanopy({cedar:scenes[3],crest:block},signal,'crest');
      signal.throwIfAborted();updateCanopy=canopy.update;
      trace('canopy-crest-mounted');
      const asset=await import('./wr-crest-regional-assets');signal.throwIfAborted();
      updateCP4=await asset.mountRegionalCrest(group,block,signal);signal.throwIfAborted();
      trace('canopy-crest-regional-restored');
    }).catch(error=>{if(!signal.aborted){trace('canopy-crest-failed');console.warn('Prepared Crest canopy',error);}});
   }

   trace('chunk-'+ids[i]+'-attached');
   let arm=false;
   block.traverse(n=>{if(arm||!(n instanceof T.Mesh)||!n.visible||n.name!=='Pavement')return;arm=true;const prev=n.onAfterRender; n.onAfterRender=function(...args){prev.apply(this,args);n.onAfterRender=prev;trace('chunk-'+ids[i]+'-first-draw');};});
   trace('chunk-'+ids[i]+'-native-ready');return block;
  };
  presentation.set(group,(t,z)=>{ranchUpdate(t,z-rz);ranchBanks?.(stationAtZ(z),t,false);updateCanopy?.(stationAtZ(z));updateCP4?.(t);const frame=getBridgeUniforms();secs.value=frame.seconds;load.value=frame.load-cz;});
  group.userData.followingRoad={boundaries,prepareNext};
  trace('segment-opening-world-ready');
 }else await buildFollowing();
 trace('world-return');
 return group;
}
