import {playerEdgeReach,playerProjectedHalfWidth} from '../player-footprint';
import {confirmExit,exitAction,exitPending} from '../arcade/exit-confirm';
import {bendGuides} from '../arcade/bend-guides';
import {levelChaseCamera} from '../arcade/tilt-camera';
import {mountDrivingViews} from '../arcade/driving-views';
import {arcadeChase,followArcadeFov,poseArcadeChase} from '../arcade/chase-rig';
import {ArcadeChaseFeel} from '../arcade/chase-feel';
import {touring} from '../touring';
import {createArrival,stepArrival,previousTimesFor} from '../arcade/arrival';
import {CITY_PLAZA,cityFinishPlaza} from './finish-plaza';
import {bindRaceResult,raceResultMarkup} from '../arcade/race-result';
import resultStyle from '../arcade/race-result.css?inline';
import {driftTrailIntensity,TireEffects} from '../tire-effects';
import {ImpactSparks,warmImpactSparks} from '../impact-sparks';
import {brakeSkid,rivieraBodyRoll,rivieraWheelInput} from '../arcade/motion';
import {TiltSteering} from '../tilt-steering';
import {easyAxisForDemand,createFlowMotion,stepEasyArcade,easySlideContact,EASY_HANDLING_PROFILE} from '../arcade/flow-driving';
import {barrierSpeedLoss} from '../arcade/race-rules.mjs';
import {gates,checkpointRace} from './checkpoint-race.mjs';
import {mountSpeedHud} from '../arcade/speed-hud';
import {addStationCrossing,stationCrossing} from './station-crossing.mjs';
import {CityTraffic,civilianCount,rivalStart,incidents} from './city-traffic.mjs';
import {addMarketMetro,metroFront} from './market-metro.mjs';
import {distantRoadster} from './distant-roadster.mjs';
import {roadsterCasterGeometry,installRoadsterCaster} from './vehicle-shadow.mjs';
import {fleetModels,fleetSlot} from '../arcade/civilian-fleet';
import {civilianCar} from './civilian-cars.mjs';
import {addressUse} from './neighbourhood.mjs';
import {towerFor, mallPedestals} from './metropolitan.mjs';
import {addBallpark} from './ballpark.mjs';
import {createParkTrees} from './park-trees.mjs';
import {addCityStreetKit} from './city-street-kit.mjs';
import {addCityAmbientPedestrians} from './ambient-pedestrians.mjs';
import {decisions,drawConnections,frontageEdge,junctionFurniture,openMouth,roadsideEdge,streetEdge} from './junctions.mjs';
import {PadMenuNavigation,menuFaceButtons} from '../pad-menu-navigation';
import {sampleFrontages,streetFront,avenueTrees,crossings,signals,streetSigns} from './street-samples.mjs';
import {CameraOrbit} from '../camera-orbit';
import {addCityDepth} from './depth.mjs';
import {createReviewLines} from './review-lines.mjs';
import {TripPauseDock} from '../trip-pause-dock';
import pauseStyle from '../trip-pause-dock.css?inline';
import segmentStyle from '../stage-segment-hud.css?inline';
import {PauseAudio} from '../arcade/pause-audio';
import {readStageMusicLevel,saveStageMusicLevel} from '../stage-music-setting';
import {readStageSfxLevel,saveStageSfxLevel} from '../stage-sfx-setting';
import {raceKeyControl,readSwapped,saveSwapped} from '../input';
import {readCityDrivingInput} from './driver-input';
import {playStats} from '../play-stats';
import {CAR_COLORS,CAR_PAINT_PRESETS,isCarColor,readCarColor,saveCarColor} from '../car-appearance';
import {addCityInteriors} from './blocks.mjs';
import {composeDistricts,districtAt} from './districts.mjs';
import {finishCityAsphalt,paintAge} from './road-surface.mjs';
import {localKinds,finishWeight,quarterMaterial} from './quarter.mjs';
import {arcadeStudy,addStreetStudy,addPlaces} from './streets.mjs';
import {layout,finishes,backdrop} from './city-data.mjs';
import {arcadeAxis,createSteerBar,stepSteerBar,touchTravel as travelForWheel,relativeTouchAxis} from './steer-bar.mjs';
import {length as L,bend,grade,edge,drivableEdge,civicShoulderWidth,civicApronContact,district,districts,turns,closures,zones,laneWidth,trafficX} from './route.mjs';
import * as T from 'three';
import {createArcadePlayerCar} from '../car';
import {preparePlayerCarPresentation} from '../player-car-presentation';
import {RivalOvertakes} from '../rival-overtakes';
import {createCompetitionRival,rivalBodyFade} from '../arcade-rival';
import {MobileTrafficCue,civilianCueHeight,showsMobileTrafficCue} from '../mobile-traffic-cue';
import {sceneDisposal} from '../dispose-scene';
import {loadingFinished,loadingStep} from '../loading';
import {createPowertrain,advancePowertrain} from '../powertrain';
import {ExhaustEffects,isHighRevUpshift} from '../exhaust-effects';
import {cityRaceAudio} from './race-audio.mjs';
import {EMERGENCY_AUDIBLE_METERS,emergencyRelativePose} from '../arcade/emergency-voice';
import {takeMenuHandoff,PAD_FULLSCREEN_BUTTON,photoButtonIndex} from '../pad-menu-navigation';
import {takeStageAudio} from '../stage-audio';
import {prepareTireRoll} from '../arcade/prepare-tire-roll';
import stageMarkup from './stage.html?raw';
import {steeringFace,pedalIcon} from '../driving-control-faces';
import dialLayout from '../arcade/driver-dial.css?inline';
import actionStyle from '../arcade/race-hud-actions.css?inline';
import {drawRivalPlaque} from '../arcade/rival-plaque';
import {MOBILE_RIVAL_PLATE_WIDTH_PX,MOBILE_RIVAL_PLATE_HEIGHT_PX,rivalPlaquePixelUnit,rivalPlateOpacity} from '../rival-tag-layout';
import {raceHudFullscreenIcon,raceHudPauseIcon} from '../arcade/race-hud-actions';
import controlInk from '../driving-control-ink.css?inline';
import touchPedalCss from '../touch-pedals.css?inline';
import {bindTouchPedals,paintPedalDemand} from '../touch-pedals';
import {paintTouchSteer,steeringPressOrigin} from '../touch-steer-feedback';
import styles from './stage.css?inline';
import {immersive,landscapeControl} from '../immersive';
import readyStyle from '../arcade/race-ready.css?inline';
import {mountThrottleStart} from '../arcade/race-ready';
import {freezeControls,racePhasePresentation} from '../arcade/race-phase';
import {clearRaceCheckpoint,saveStageRaceCheckpoint} from '../race-recovery';
import {mountRacePhoto} from '../race-photo';
import {GAME_VERSION} from '../build-info';
import checkpointStyle from '../arcade/checkpoint-hud.css?inline';
import {mountCheckpointHud,stepPresentedCheckpoint} from '../arcade/checkpoint-hud';
// CC0 asphalt surface: https://polyhaven.com/a/asphalt_04
import asphalt from './asphalt_04.jpg';

const markup=stageMarkup.replace('<!--steering-face-->',steeringFace).replaceAll('<!--pedal-face-->',pedalIcon);

export async function enterCity(onExit,recovery,station) {
 let segment=import.meta.env.DEV&&station!==undefined;
 function forgetRace(){if(!segment)clearRaceCheckpoint();}
 const host=document.createElement('section');host.id='city-stage';host.setAttribute('aria-label','城際快線');
 const ui=host.attachShadow({mode:'open'});ui.innerHTML='<style>'+styles+controlInk+dialLayout+checkpointStyle+touchPedalCss+pauseStyle+segmentStyle+actionStyle+readyStyle+resultStyle+'</style>'+raceResultMarkup+markup.replace('<!--fullscreen-icon-->',raceHudFullscreenIcon).replace('<!--pause-icon-->',raceHudPauseIcon);document.body.append(host);
 const rotateReady=ui.getElementById('city-ready-rotate');rotateReady.append(landscapeControl());
 let readyToDrive=false;host.dataset.racePhase='loading';
 const portraitReady=matchMedia('(pointer:coarse) and (orientation:portrait)');
 const events=new AbortController(),scope={signal:events.signal};
 let raf=0,closed=false,resolveFirstRender;const teardown=[];
 const firstRender=new Promise(resolve=>{resolveFirstRender=resolve;});
 function close(){if(closed)return;closed=true;resolveFirstRender();cancelAnimationFrame(raf);events.abort();host.remove();for(const dispose of teardown.reverse())dispose();}
 function leave(){confirmExit(()=>{forgetRace();close();onExit();});}
 try{
 const primedAudio=takeStageAudio();if(primedAudio)teardown.push(()=>void primedAudio.close().catch(()=>{}));
 const tiresReady=prepareTireRoll(primedAudio,events.signal);
// Use the accepted default from the local City Expressway trial. Stage selection
// owns navigation, so coastal preview parameters cannot change this race.
const labQuery=new URLSearchParams();
const variant=['A','B','control'].includes(labQuery.get('run'))?labQuery.get('run'):'A';
const modules=['camera','flow','drift','traffic','sound'];
const activeModules=new Set(variant==='control'?(labQuery.get('probe')||'').split(',').filter(k=>modules.includes(k)):modules);
const enabled=k=>activeModules.has(k);
const technical=variant==='B', trialKey=[variant,...activeModules].join('-');
const densityMarks=[],transfers=[];
const orbit=new CameraOrbit(), orbitLook=new T.Vector3();
const chaseFeel=new ArcadeChaseFeel(),chaseAnchor=new T.Vector3(),chaseRight=new T.Vector3();
const reducedChaseMotion=matchMedia('(prefers-reduced-motion: reduce)');
let orbitNeedsNeutral=true;
let cameraFov=62,transferAge=1,nearMix=0;
let passImpactId;const passActors=[];

const handset=matchMedia('(pointer:coarse)').matches;
await loadingStep(12,'正在準備顯示','建立城際快線的畫面。');
const renderer=new T.WebGLRenderer({antialias:true});renderer.domElement.tabIndex=-1;renderer.setPixelRatio(Math.min(devicePixelRatio,handset?1.35:1.6));ui.prepend(renderer.domElement);teardown.push(()=>{renderer.dispose();renderer.forceContextLoss();});
const scene=new T.Scene();if(handset)scene.matrixAutoUpdate=false;
const camera=new T.PerspectiveCamera(62,1,.3,4000);
teardown.push(()=>sceneDisposal(scene)());
// Art-directed late afternoon: a fixed west-side key and cool skylight.
const sunOffset=new T.Vector3(-141,77,83);
scene.fog=new T.FogExp2(0xcbd8dd,.00122);
const sky=new T.Mesh(new T.SphereGeometry(3600,64,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{sunDirection:{value:sunOffset.clone().normalize()}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:"uniform vec3 sunDirection; varying vec3 v;\nfloat hash(vec2 p){return fract(sin(dot(p,vec2(123.45,46.71)))*43758.54);}\nfloat n(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}\nvoid main(){vec3 ray=normalize(v);float t=ray.y;vec3 c=mix(vec3(.90,.86,.76),vec3(.32,.58,.79),smoothstep(-.03,.62,t));\nvec2 uv=ray.xz/max(.10,t+.11)*vec2(1.1,3.4);float cloud=n(uv)*.47+n(uv*2.04)*.30+n(uv*4.1)*.15+n(uv*8.1)*.08;\nc=mix(c,vec3(.98,.94,.86),.57*smoothstep(.44,.74,cloud)*smoothstep(-.01,.18,t));float g=max(dot(ray,sunDirection),0.);c+=vec3(.23,.14,.068)*pow(g,14.)+vec3(.60,.45,.25)*smoothstep(.9992,.9999,g);gl_FragColor=vec4(c,1.);}"}));if(handset)sky.renderOrder=100;scene.add(sky);
scene.add(new T.HemisphereLight(0xd2e8ff,0x8b806f,1.18));const sun=new T.DirectionalLight(0xffd29e,2.52);sun.position.copy(sunOffset);scene.add(sun);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-85,right:85,top:85,bottom:-85,near:1,far:390});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.08;sun.shadow.bias=-.00018;scene.add(sun.target);
const clamp=T.MathUtils.clamp,sm=T.MathUtils.smoothstep,step=2;const points=[];let X=0,Z=0,H=.12;
for(let d=-160;d<L+380;d+=step){points.push([X,Z,H]);H+=step*bend(d);X+=Math.sin(H)*step;Z+=Math.cos(H)*step;}
function pose(d){const f=clamp((d+160)/step,0,points.length-1.001),i=Math.floor(f);return points[i].map((v,k)=>T.MathUtils.lerp(v,points[i+1][k],f-i));}
function pos(d,x,y){return physicalPos(d,x*1.59,y);}
function physicalPos(d,x,y){let [a,b,h]=pose(d);return [a+x*Math.cos(h),y,b-x*Math.sin(h)];}
const cityCameraRoad=(s,x,out)=>out.fromArray(physicalPos(s,x,grade(s)));
const mats={};function material(name,c,flat=false){return mats[name]??=new T.MeshStandardMaterial({color:c,roughness:.96,flatShading:flat,side:T.DoubleSide});}
function geometry(vertices,colors=null){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));if(colors)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;}
const roadUV=[];
const grid=new Map();function tri(k,col,a,b,c){let g=grid.get(k);if(!g){g=[[],[]];grid.set(k,g);}g[0].push(...a,...b,...c);let color=new T.Color(col);for(let i=0;i<3;i++)g[1].push(color.r,color.g,color.b);}
function quad(k,c,a,b,v,w){tri(k,c,a,v,b);tri(k,c,b,v,w);}
for(let d=-120;d<L+232;d+=4){
 function strip(x0,x1,y,color,key,paintExposure){
 const far=d+4;const p=(at,x)=>physicalPos(at,x,grade(at)+y);
 const a=x0(d),b=x1(d),c=x0(far),e=x1(far);
 quad(key,color,p(d,a),p(far,c),p(d,b),p(far,e));
 if(key==='road'){
   // Positive Z marks asphalt; paint stores its weathering as a negative value.
   const start=paintExposure===undefined?1:paintExposure==='apron'?2:-paintAge(d)*paintExposure;
   const end=paintExposure===undefined?1:paintExposure==='apron'?2:-paintAge(far)*paintExposure;
   roadUV.push(a,d,start,-1,b,d,start,1,c,far,end,-1,c,far,end,-1,b,d,start,1,e,far,end,1);
 }
 }
 const landWidth=z=>Math.min(150-134*smoothBank(z),150-129*sm(z,5515,5630)*(1-sm(z,5890,6065)));function smoothBank(z){return sm(z,4330,4440)*(1-sm(z,5590,5710));}
 strip(z=>-landWidth(z),z=>landWidth(z),-.17,0x8d9494,'base');
 if(d>=L+CITY_PLAZA.roadEnd)continue;
 strip(z=>-edge(z,-1),z=>edge(z,1),0,0x565857,'road');
 if(civicShoulderWidth(d,-1)>0||civicShoulderWidth(d+4,-1)>0){
  // Textured, flush apron; the existing yellow line remains the lane edge.
  strip(z=>-drivableEdge(z,-1),z=>-edge(z,-1),0,0x76776f,'road','apron');
 }
 if(d>=L+CITY_PLAZA.pavementAt)continue;
 for(const sign of [-1,1]){
 const side=z=>sign*(edge(z,sign)-.22);
 if(!openMouth(d+2,sign)||d%12===0)strip(z=>side(z)-.062,z=>side(z)+.062,.033,0xe4dba8,'road',.75);
 if(d%16===0)for(const x of (sign>0?[0,laneWidth,2*laneWidth]:[-laneWidth,-2*laneWidth])){
 if(Math.abs(x)+.65<Math.min(edge(d,sign),edge(d+4,sign)))strip(()=>x-.076,()=>x+.076,.035,0xe6e3d7,'road',1);}
 }
}
// Two pavement arrows show which adjacent lane continues before each closure.
for(const [a,b,side,delta] of zones){const drop=delta<0?a:b-100,outer=side*laneWidth*(delta<0?1.5:2.5);
 for(const lead of [135,62]){
 const at=drop-lead,w=-side;const pts=[[0,-3.2],[.32,-3.2],[.32,-.85],[1.28,1.26],[1.70,.95],[1.42,3.20],[.19,1.88],[.64,1.67],[-.16,-.75],[-.16,-3.2]];
 const shape=pts.map(([x,z])=>new T.Vector2(x*w,z));
 for(const f of T.ShapeUtils.triangulateShape(shape,[])){const p=f.map(i=>{const q=shape[i];return physicalPos(at+q.y,outer+q.x,grade(at+q.y)+.048);});
 tri('road',0xe4d7b4,...p);for(const i of f)roadUV.push(outer+shape[i].x,at+shape[i].y,-paintAge(at+shape[i].y)*.48,0);}
 }}
drawConnections({quad,tri,roadUV,physicalPos});
await loadingStep(25,'正在鋪設道路','載入柏油材質與道路標線。');
const tileMaps={road:await new T.TextureLoader().loadAsync(asphalt)};
tileMaps.road.wrapS=tileMaps.road.wrapT=T.RepeatWrapping;tileMaps.road.colorSpace=T.SRGBColorSpace;tileMaps.road.anisotropy=8;
for(const [kind,[vertices,colors]] of grid){
 const surface=material(kind,0xffffff,true);surface.vertexColors=true;
 const coords=kind==='road'?roadUV:null;
 if(coords)finishCityAsphalt(surface,tileMaps.road,zones,laneWidth);
 function addStrip(v,c,uv){
  const geo=geometry(v,c);
  if(uv)geo.setAttribute('roadCoord',new T.Float32BufferAttribute(uv,4));
  const strip=new T.Mesh(geo,surface);strip.receiveShadow=true;scene.add(strip);
 }
 if(!handset||vertices.length<36000){addStrip(vertices,colors,coords);continue;}
 // Bound large ribbons spatially so frustum culling also works at hairpins.
 // Each triangle keeps its winding, vertex paint and original road coordinates.
 const cells=new Map();
 for(let i=0;i<vertices.length;i+=9){
  const x=Math.floor((vertices[i]+vertices[i+3]+vertices[i+6])/(3*420));
  const z=Math.floor((vertices[i+2]+vertices[i+5]+vertices[i+8])/(3*420));
  const key=x+','+z;let cell=cells.get(key);
  if(!cell){cell={v:[],c:[],uv:coords?[]:null};cells.set(key,cell);}
  for(let j=i;j<i+9;j++){cell.v.push(vertices[j]);cell.c.push(colors[j]);}
  if(coords)for(let j=i/3*4,end=j+12;j<end;j++)cell.uv.push(coords[j]);
 }
 for(const cell of cells.values())addStrip(cell.v,cell.c,cell.uv);
}

// All geometry is in the same road frame as collision. Keep the centreline clear.
const cube=new T.BoxGeometry(1,1,1), cityChunks=[], batches=new Map(), unit=new T.Object3D();
const palette={plinth:0x626b71,curb:0xc1c6bf,walk:0x9fa6a3,post:0x535f64,trim:0xc6c8be,
 canopy:0x85938f,metal:0x41505a,guide:0xe4ae55,roadPaint:0xe6e4d5,water:0x64848b,green:0x768877};

// Plain cuboids share their shader and use per-instance paint. Keep dedicated
// window/quarter shaders and keep non-casters out of the sun pass.
function boxBatchKind(kind){
 if(!handset||kind.startsWith('quarter-')||['arcade','tower','loft','sampleLoft','shopGlaze'].includes(kind))return kind;
 return ['walk','water','curb'].includes(kind)?'plain-ground':'plain-solid';
}
function box(d,x,base,w,h,len,kind,tint=palette[kind],pitch=0,roll=0){
 const amount=finishWeight(d);if(amount>0&&localKinds.has(kind))kind='quarter-'+kind;
 kind=boxBatchKind(kind);const key=Math.floor(d/160)+'/'+kind;
 if(!batches.has(key))batches.set(key,{at:d,kind,items:[]});
 unit.position.fromArray(physicalPos(d,x,base+h/2));unit.rotation.set(pitch,pose(d)[2],roll,"YXZ");unit.scale.set(w,h,len);unit.updateMatrix();
 batches.get(key).items.push([unit.matrix.clone(),new T.Color(tint),amount]);
}
function link(a,b,w,h,kind,d,tint,levelAcross=false){
 const amount=finishWeight(d);if(amount>0&&localKinds.has(kind))kind='quarter-'+kind;
 kind=boxBatchKind(kind);const key=Math.floor(d/160)+'/'+kind;if(!batches.has(key))batches.set(key,{at:d,kind,items:[]});
 const v=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(v);unit.position.copy(v.lerp(end,.5));if(levelAcross){
  // A wide roof panel keeps its transverse eave level even when this road
  // points back towards -Z. A shortest-arc rotation can roll that axis.
  unit.rotation.set(-Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),Math.atan2(dir.x,dir.z),0,'YXZ');
 }else unit.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.clone().normalize());unit.scale.set(w,h,dir.length());unit.updateMatrix();batches.get(key).items.push([unit.matrix.clone(),new T.Color(tint),amount]);
}
const block=(parent,w,h,d,color,x,y,z)=>{const m=new T.Mesh(cube,material('m'+color,color));m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;};
function railside(group,d,x){group.position.fromArray(pos(d,x,grade(d)));group.rotation.y=pose(d)[2];scene.add(group);}
let seed=78217;function next(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const fronts=[0xa8afaf,0xb4b0aa,0x9da7a8,0xb7bbb6,0x96a3a8];
const shade=()=>fronts[Math.floor(next()*fronts.length)];
const faces=new Map();
function facade(kind){
 if(faces.has(kind))return faces.get(kind);
 if(kind.startsWith('quarter-')){const part=kind.slice(8),m=quarterMaterial(facade(part),part);faces.set(kind,m);return m;}
 const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.9});
 if(['arcade','tower','loft','sampleLoft'].includes(kind)){
 mat.onBeforeCompile=sh=>{
 sh.vertexShader='varying vec2 elevationUV;varying float verticalFace;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 metres=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); elevationUV=vec2(abs(normal.z)>.5?metres.x:metres.z,metres.y+length(instanceMatrix[1].xyz)*.5);verticalFace=1.-abs(normal.y);');
 sh.fragmentShader='varying vec2 elevationUV;varying float verticalFace;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(verticalFace>.5){vec2 f=fract(elevationUV/vec2(${(kind==='loft'||kind==='sampleLoft')?'4.3,4.7':kind==='tower'?'3.1,3.8':'3.6,3.4'}));vec2 a=fwidth(elevationUV)*.16;
 float windowBand=smoothstep(.12,.15+a.x,f.x)*(1.-smoothstep(.87-a.x,.91,f.x))*smoothstep(.23,.26+a.y,f.y)*(1.-smoothstep(.85-a.y,.88,f.y));
 diffuseColor.rgb*=mix(vec3(1.),vec3(.40,.51,.56),windowBand*${kind==='tower'?'.98':'.87'});diffuseColor.rgb*=.90+.10*smoothstep(.02,.07+a.y,f.y);}`);
  if(kind==='sampleLoft')sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(verticalFace>.5){
   vec2 uv=elevationUV;vec2 grid=abs(fract(uv/vec2(.30,.16))-.5);
   vec2 aa=max(fwidth(uv/vec2(.30,.16)),.001);
   float mortar=max(smoothstep(.45-aa.x*.3,.49,grid.x),smoothstep(.43-aa.y*.3,.49,grid.y));
   float close=1.-smoothstep(.10,.49,max(aa.x,aa.y));
   diffuseColor.rgb*=.87+.13*smoothstep(0.,2.3,uv.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.73,close*mortar*.70);
 }`); };mat.customProgramCacheKey=()=>kind;}
 if(kind==='shopGlaze'){mat.roughness=.35;mat.metalness=.18;}
 faces.set(kind,mat);return mat;
}
for(let d=-20;d<L+CITY_PLAZA.roadEnd;d+=4){
 for(const side of [-1,1]){const dockFork=side<0&&d>=5450&&d<5490;
 const w=dockFork?Math.max(...[d-2.1,d,d+2.1].map(at=>roadsideEdge(at,side)))+.22:roadsideEdge(d,side),y=grade(d);
 box(d,side*(w+.14),y-.04,.29,.34,4.10,'curb');box(d,side*(w+2.15),y-.08,4.15,.32,4.17,'walk');
 if(w<8.65)box(d,side*(w+.27),y+.22,.45,.49,4.06,'plinth');
 if(w<8.65&&d%12===0)box(d,side*(w+.27),y+.70,.48,.10,1.35,'guide');
 }}
// A repeating urban unit is a block with two ends, buildings, a setback and an intersection.
function reserved(d,side,pad=0){return [[1050,1420,0],[4300,5740,0],[305,375,-1],[2725,2810,1],[6820,6900,-1],[9050,9120,1],[10420,10500,-1],[1110,2180,0],[3610,3950,1],[5660,6580,0],[7480,8540,0],[10650,11180,-1]].some(([a,b,s])=>(!s||side===s)&&d>=a-pad&&d<=b+pad);}

// Only scenery uses the market shuttle. The eight race merges use junctions.mjs.
// Low riverfront and two portal pylons create a contrasting long sightline.
// A river runs across the bridge in a fixed world frame; banks do not turn with the deck.
const nearEnd=physicalPos(4380,0,0),farEnd=physicalPos(5650,0,0);
const riverAngle=Math.atan2(farEnd[0]-nearEnd[0],farEnd[2]-nearEnd[2]);
const alongX=Math.sin(riverAngle),alongZ=Math.cos(riverAngle);
const span=Math.hypot(farEnd[0]-nearEnd[0],farEnd[2]-nearEnd[2]);
function riverside(u,v,y){return [nearEnd[0]+alongX*v+alongZ*u,y,nearEnd[2]+alongZ*v-alongX*u];}
function bank(u,far){return (far?span:0)+Math.sin(u/310)*49+Math.sin(u/125+1)*15+(far?10:-10);}
function riversheet(vertices,color){const geo=geometry(vertices);const m=new T.Mesh(geo,material('river-'+color,color));m.receiveShadow=true;scene.add(m);}
const sheets=[[],[],[],[],[],[],[]];const surface=(set,a,b,c,e)=>set.push(...a,...b,...c,...c,...b,...e);
for(let u=-2000;u<2000;u+=20){const v=u+20;
 surface(sheets[0],riverside(u,bank(u,false),1),riverside(v,bank(v,false),1),riverside(u,bank(u,true),1),riverside(v,bank(v,true),1));
 for(const far of [false,true]){
 const side=far?1:-1,height=far?5.5:4.3,p=(w,offset,y)=>riverside(w,bank(w,far)+side*offset,y);
 surface(sheets[1],p(u,0,.95),p(v,0,.95),p(u,7,height),p(v,7,height));
 surface(sheets[2],p(u,7,height),p(v,7,height),p(u,16,height+.04),p(v,16,height+.04));
 surface(sheets[3],p(u,16,height),p(v,16,height),p(u,490,height),p(v,490,height));
 }
}
riversheet(sheets[0],0x397e91);
addBallpark({scene,cityChunks,riverside,span});
const riffles=[];
for(let n=0;n<1800;n++){
 const u=Math.sin(n*197.19)*1050,v=span*(.5+.49*Math.sin(n*51.93));
 const len=3.2+5*(.5+.5*Math.cos(n*41.1)),w=.13+.22*(.5+.5*Math.sin(n*81.5));
 surface(riffles,riverside(u-len,v,1.035),riverside(u,v+w,1.035),riverside(u,v-w,1.035),riverside(u+len,v,1.035));
}
riversheet(riffles,0x87abb0);riversheet(sheets[1],0x9e9c86);riversheet(sheets[2],0xd0c6ad);riversheet(sheets[3],0x819185);
// The far bank is visible from several approaches. Keep its entire silhouette
// in world coordinates and batch the quay blocks and crane trusses together.
const quayParts=[],quayUnit=new T.Object3D();
function quayPart(col){quayUnit.updateMatrix();quayParts.push([quayUnit.matrix.clone(),new T.Color(col)]);}
function waterfrontBlock(u,v,y,w,h,len,col){
 quayUnit.position.fromArray(riverside(u,v,y+h/2));quayUnit.rotation.set(0,riverAngle,0);
 quayUnit.scale.set(w,h,len);quayPart(col);
}
function craneBeam(a,b,w,col){
 const end=new T.Vector3(...b),start=new T.Vector3(...a),dir=end.clone().sub(start);
 quayUnit.position.copy(start.lerp(end,.5));quayUnit.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir.clone().normalize());
 quayUnit.scale.set(w,w,dir.length());quayPart(col);
}
// Quays, a pair of lifting frames, and a terminal roof mark the far bank above the waterline.
for(const u of [235,380,-270]){
 const v=bank(u,true)+25,y=5.5;
 waterfrontBlock(u,v,y,47,3.0,14,0x948c7c);
 for(const w of [-12,12]){waterfrontBlock(u+w,v,y+3,2.4,19,2.4,0x9c856c);waterfrontBlock(u+w,v-8,y+20,2.2,2.2,19,0x9c856c);}
 // Trolley rail and lifting boom above the existing landward crane legs.
 const steel=0x6f807a,ochre=0xaf8457,rail=(U,V,Y)=>riverside(u+U,v+V,Y+y);
 for(const dx of [-12,12]){
  craneBeam(rail(dx,0,22),rail(dx,-20,31),.78,ochre);
  craneBeam(rail(dx,-20,31),rail(dx,-33,24),.55,steel);
  craneBeam(rail(dx,-33,24),rail(dx,-8,21),.70,ochre);
 }
 craneBeam(rail(-12,-20,31),rail(12,-20,31),.70,ochre);
 for(const dx of [-2.7,2.7])craneBeam(rail(dx,-20,30.8),rail(dx,-20,19),.19,steel);
 waterfrontBlock(u,v-20,y+18.4,6.4,1.0,2.1,ochre);
 waterfrontBlock(u,v,y+23,29,2.4,3,0xa9967d);
 waterfrontBlock(u+37,bank(u+37,true)+49,y,40,7,19,0x8e9b95);
}
// Only navigation aids and working craft occupy the channel.
const hullVertices=[],hullColors=[];
function bargeHull(u,v){
 const ink=new T.Color();const sections=[[-16,1.1],[-11,3.45],[10.8,3.45],[15.7,.62]];
 function plank(a,b,c,d,col){ink.setHex(col);for(const [x,z,h] of [a,b,c,c,b,d]){hullVertices.push(...riverside(u+x,v+z,h));hullColors.push(ink.r,ink.g,ink.b);}}
 for(let i=0;i<3;i++){const [a,w]=sections[i],[b,W]=sections[i+1];
  for(const k of [-1,1])plank([a,k*w*.79,.88],[b,k*W*.79,.88],[a,k*w,2.65],[b,k*W,2.65],0x4e6669);
  plank([a,-w,2.64],[b,-W,2.64],[a,w,2.64],[b,W,2.64],0x927d65);
 }
 for(const [x,w] of [sections[0],sections[3]])plank([x,-w*.79,.88],[x,w*.79,.88],[x,-w,2.65],[x,w,2.65],0x4e6669);
}
for(const [u,v] of [[-220,span*.55],[245,span*.65],[325,span*.25]]){
 bargeHull(u,v);waterfrontBlock(u-6,v,5.65,5.65,1.05,4.25,0x516e73);waterfrontBlock(u-6,v,2.55,6,3.2,4.8,0xccccc1);
 for(let j=0;j<3;j++)waterfrontBlock(u+2+j*5,v,2.55,4.5,1.75,4.5,0x828b83);
}
const hullMesh=new T.Mesh(geometry(hullVertices,hullColors),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
hullMesh.name='working-barges';scene.add(hullMesh);
const quayMesh=new T.InstancedMesh(cube,new T.MeshLambertMaterial({color:0xffffff}),quayParts.length);
quayParts.forEach(([mat,tint],i)=>{quayMesh.setMatrixAt(i,mat);quayMesh.setColorAt(i,tint);});
quayMesh.name='city-working-waterfront';quayMesh.computeBoundingSphere();scene.add(quayMesh);
for(let at=4390;at<5680;at+=12){const y=grade(at);
 for(const s of [-1,1]){const curb=s<0&&at>=5444&&at<5490?Math.max(...[at-6.2,at,at+6.2].map(d=>streetEdge(d,s)))+.22:streetEdge(at,s);box(at,s*(curb+.65),y,.23,.52,12.2,'curb');box(at,s*(curb+.72),y+.87,.15,.16,12.25,'metal');box(at,s*(curb+.72),y+.42,.14,.48,.18,'post');}
 if((at-4390)%96===0)box(at,0,.8,4,Math.max(.5,y-1),5,'plinth');
}

for(const at of [4790,5200]){
 for(const side of [-1,1]){
 const x=side*(edge(at,side)+4),top=grade(at)+38;
 box(at,x,grade(at)-6,2.9,44,4,'trim');
 for(const delta of [-69,-46,-23,23,46,69])link(physicalPos(at,x,top-2),physicalPos(at+delta,side*(edge(at+delta,side)+1.55),grade(at+delta)+1.2),.20,.20,'metal',at,0x627076);
 }box(at,(edge(at,1)-edge(at,-1))/2,grade(at)+33,edge(at,1)+edge(at,-1)+10,.95,3.5,'trim');
}
// Station train shed and cross-street footbridges give direction before the final chicanes.
for(let d=6540;d<6670;d+=22){const y=grade(d);for(const side of [-1,1])box(d,side*(edge(d,side)+1.5),y,.5,8.5,.7,'metal');
 box(d,0,y+8.36,23,.48,.72,'metal');box(d,-8.7,y+8.77,7.2,.36,22.4,'canopy');}
for(const at of []){const y=grade(at);box(at,0,y+8.4,36,2.2,4.5,'canopy');box(at,0,y+9.8,36,.55,4.6,'trim');}
// Station square opens on the outside of the last sweep. The stepped clock tower
// gives the player a single distant finish target above the lower street frontage.
for(const side of [-1,1])for(let at=6690;at<7135;at+=32){
 const y=grade(at);box(at,side*14,y+.12,.38,7.4,.38,'metal');box(at,side*13.1,y+7.32,2.2,.18,.28,'guide');
}
const towerAt=7036,towerY=grade(towerAt);
box(towerAt,-24,towerY,10,44,11,'loft',0x9ca59e);box(towerAt,-24,towerY+43.7,7.3,8,8,'trim');
box(towerAt,-24,towerY+51.6,3.8,4,4.3,'metal');box(towerAt,-24,towerY+55.5,.36,7,.36,'metal');
const dial=document.createElement('canvas');dial.width=dial.height=192;const ink=dial.getContext('2d');
ink.fillStyle='#c6c8b8';ink.fillRect(0,0,192,192);ink.translate(96,96);ink.strokeStyle='#3a4848';ink.lineWidth=5;
ink.beginPath();ink.arc(0,0,84,0,Math.PI*2);ink.stroke();
for(let i=0;i<12;i++){ink.save();ink.rotate(i*Math.PI/6);ink.fillStyle='#404c4a';ink.fillRect(-2,-77,4,11);ink.restore();}
ink.beginPath();ink.moveTo(-39,-22);ink.lineTo(0,0);ink.lineTo(37,-45);ink.stroke();
const dt=new T.CanvasTexture(dial);dt.colorSpace=T.SRGBColorSpace;const face=new T.Mesh(new T.PlaneGeometry(6.45,6.45),new T.MeshBasicMaterial({map:dt,side:T.DoubleSide}));
face.position.fromArray(physicalPos(towerAt-4.12,-24,towerY+47.6));face.rotation.y=pose(towerAt)[2]+Math.PI;scene.add(face);
// Keep the four districts legible as silhouettes even without finished materials.
const olive=0x86958b,steel=0x566c71;
const shapes=new Map(),sharedShapeStyles=new WeakMap();
function shape(geom,mat,d,x,y,w,h,len,angle=0){
 let tint=null;
 if(handset){
  let style=sharedShapeStyles.get(mat);
  if(!style){
   const plain=Object.values(mats).includes(mat)&&mat.isMeshStandardMaterial&&!mat.vertexColors&&!mat.map&&mat.roughness===.96&&!mat.transparent;
   style=plain?{color:mat.color,material:material(mat.flatShading?'mobile-shape-flat':'mobile-shape-smooth',0xffffff,mat.flatShading)}:{color:null,material:mat};
   sharedShapeStyles.set(mat,style);
  }
  tint=style.color;mat=style.material;
 }
 const key=geom.uuid+mat.uuid+'-'+Math.floor(d/220);if(!shapes.has(key))shapes.set(key,{geom,mat,at:d,items:[],tones:[]});
 unit.position.fromArray(physicalPos(d,x,y));unit.rotation.set(0,pose(d)[2]+angle,0);unit.scale.set(w,h,len);unit.updateMatrix();const group=shapes.get(key);group.items.push(unit.matrix.clone());if(tint)group.tones.push(tint);
}
const round=new T.CylinderGeometry(.5,.5,1,18), propShell=new T.IcosahedronGeometry(1,1);
const parkTrees=createParkTrees(scene,cityChunks,physicalPos);
function tree(d,x,h,crownScale=1){parkTrees.plant(d,x,grade(d)+.16,h,crownScale);}
function label(d,x,y,w,h,text,bg='#495b61',fg='#f0e9d5'){
 const c=document.createElement('canvas');c.width=640;c.height=150;const a=c.getContext('2d');a.fillStyle=bg;a.fillRect(0,0,640,150);
 a.fillStyle=fg;a.textAlign='center';a.textBaseline='middle';a.font='bold 75px system-ui';a.fillText(text,320,72,601);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));o.rotation.y=pose(d)[2]+Math.PI;o.position.fromArray(physicalPos(d,x,y));scene.add(o);cityChunks.push({at:d,mesh:o});
}
for(const {from,to,side,spacing,height,offset,crown} of avenueTrees){
 for(let d=from;d<to;d+=spacing+next()*7){const off=streetEdge(d,side)+offset+next()*1.7;const treeHeight=height+next()*3;
   // The opening shopping street has recessed shop fronts and a narrow planting strip.
   const arcade=from===110&&d<310;
   tree(d,side*(arcade?streetEdge(d,side)+1.9:off),arcade?treeHeight*.87:treeHeight,arcade?.78:crown);}
}
for(const {at,side,offset,height,arm,style} of signals){
 const x=side*(edge(at,side)+offset),y=grade(at),sx=x-side*arm;
 box(at,x,y,.19,height,.19,'post');box(at,x-side*arm*.5,y+height-.14,arm,.15,.18,'metal');
 const horizontal=style==='horizontal';
 box(at,sx,y+height-.86,horizontal?1.5:.52,horizontal?.56:1.34,.39,'metal',0x374444);
 for(let i=0;i<3;i++)box(at-.21,sx+(horizontal?(i-1)*.42:0),y+height-.76+(horizontal?.08:i*.39),.25,.23,.065,'trim',i===0?0x71c9a0:0x43514c);
}
for(const {at,side,offset,height,width,text,color} of streetSigns){
 const x=side*(edge(at,side)+offset),y=grade(at);
 box(at,x,y,.16,height,.16,'post');label(at-.13,x,y+height-.25,width,.83,text,color);
}
// Transit pull-outs live behind the kerb, with a bench, shelter glazing, stop flag and route disc.
for(const [at,side] of [[340,-1],[1172,1],[2770,1],[3700,1],[5765,1],[6860,-1]]){
 const y=grade(at),x=side*(streetEdge(at,side)+3.1);
 box(at,x,y+.18,3.9,.18,14,'curb');box(at,x,y+3.10,4.55,.28,14.6,'canopy',0x64838a);
 for(const z of [-5.8,0,5.8])box(at+z,x+side*1.3,y+.3,.16,2.8,.24,'metal');
 box(at,x+side*1.55,y+.85,.18,1.72,10.8,'trim',0xa4b5b5);
 box(at,x,y+.74,1,.23,6.8,'metal');for(const z of [-2.7,2.7])box(at+z,x,y+.22,.26,.55,.33,'metal');
 box(at-7.8,x-side*1.0,y+.2,.21,4.45,.24,'metal');
 label(at-7.95,x-side*1.0,y+4.14,2.7,1.30,'BUS','#42686e');
 label(at-7.96,x-side*1.0,y+2.62,1.75,1.54,'02','#68797d');

}
// The civic lawn opens on both sides. A low amphitheatre and oval pavilion replace the street wall.
for(let d=1200;d<2150;d+=30){for(const side of [-1,1])box(d,side*((streetEdge(d,side)+edge(d,side))*.5+22),grade(d)+.02,Math.max(8,38-streetEdge(d,side)+edge(d,side)),.18,31,'green',0x97a293);}
for(const at of [1400,1660,1910]){const y=grade(at);for(let row=0;row<5;row++)box(at,-(23+row*2.2),y+.1,2.4,.4+row*.52,45+row*2.5,'trim');}
for(const at of [1435,1840]){const y=grade(at);shape(round,material('pavilion',0xc1c7c0),at,41,y+3.5,16,7,24);shape(round,material('pavilion-rim',steel),at,41,y+7.3,24,.6,32);}
// The mall's plinth, rounded atrium, setback upper floors and projecting entrance form one landmark.
for(const [at,side] of mallPedestals){
 const y=grade(at),x=side*(edge(at,side)+29);
 box(at,x,y,27,13,82,'arcade',0xb7b6a6);box(at+8,x+side*5,y+12.8,20,9,59,'loft',0xbac2bc);
 shape(round,material('atrium',0x81999e),at-30,x-side*5,y+9,16,18,21);
 for(const elev of [4,9,14,18])shape(round,material('atrium-band',0xd1cebd),at-30,x-side*5,y+elev,16.6,.5,21.6);
 box(at-9,x-side*12,y+5.0,10,.64,40,'canopy');label(at-42.6,x,y+14.8,17,3.65,'百貨  /  DEPT.','#475b64');
 for(let z=-22;z<=30;z+=8){box(at+z,x-side*13.4,y+.35,1.2,14.4,1.08,'trim');}
 box(at+5,x+side*3,y+21.6,18,.36,47,'trim');
 for(let k=0;k<5;k++)box(at-20+k*9,side*(edge(at,side)+6.2),y+.2,2,.68,3.3,'trim');
}
// Pedestrian bridges have a visible open truss and stairs descending parallel to the sidewalk.
for(const {at,clearance,offset,depth,bays} of crossings){
 const y=grade(at),left=-edge(at,-1)-offset,right=edge(at,1)+offset,mid=(right+left)/2,w=right-left;
 box(at,mid,y+clearance,w+.6,.5,depth,'plinth');
 for(const side of [-1,1]){
 const x=side<0?left:right;
 box(at,x,y+.12,.67,clearance-.07,depth-.8,'post');
 for(let i=0;i<19;i++)box(at+2.7+i*.64,x,y+.15,2.4,(clearance-.05)*(1-i/19),.70,'trim');
 }
 for(const dz of [-depth*.46,depth*.46]){
 box(at+dz,mid,y+clearance+2.2,w,.22,.22,'metal');
 for(let i=0;i<bays;i++){
 const a=left+i*w/bays,b=a+w/bays;
 link(physicalPos(at+dz,a,y+clearance+.51+(i%2)*1.68),physicalPos(at+dz,b,y+clearance+.51+((i+1)%2)*1.68),.17,.17,'metal',at,steel);
 }}
}

// The wayfinding tower sits within the bus concourse and rises above its low roofs.
{const at=1212,x=48,y=grade(at);
 box(at,x,y,4.8,15,4.8,'plinth',0x738b89);
 box(at,x,y+15,6.5,4.4,6.5,'canopy',0x538283);
 label(at-3.32,x,y+17.2,5.8,3.5,'02','#4d7478');
 for(const z of [1187,1220,1253]){
  const cx=edge(z,1)+34;
  box(z-4.5,cx,grade(z)+6.54,16,.42,9.45,'canopy',0xb5aca0,-Math.atan2(2.7,9));
  box(z+4.5,cx,grade(z)+6.54,16,.42,9.45,'canopy',0xcac3af,Math.atan2(2.7,9));
 }}
// Bus 02 forecourt opens to a covered interchange, followed by a public lawn.
for(let at=1075;at<=1390;at+=10){const y=grade(at),w=streetEdge(at,1);
 box(at,w+23,y+.04,42,.17,10.1,'walk',0xb4afa1);
 box(at,w+12.8,y+.22,2.4,.08,10.1,'trim',0xd5c6a6);
 if((at-1075)%30===0){box(at,w+7.2,y+.3,2.2,.45,8.5,'green',0x7f907d);tree(at+2,w+7.5,6+(at%3));}
}
for(const [at,off,modules] of [[1168,39,4],[1228,43,5],[1300,51,4]]){
 const y=grade(at),xc=edge(at,1)+off;
 box(at,xc+6,y+.16,10,5.6,modules*7.5,'loft',0xa5aca0);
 for(let i=0;i<modules;i++){
  const z=at+(i-(modules-1)/2)*7.5;
  box(z,xc-3,y+.14,.34,5.0,.40,'metal');box(z,xc+3,y+.14,.34,5.8,.40,'metal');
  box(z,xc-1,y+5.60,12.12,.33,6.97,'canopy',0xb2bbb2,0,Math.atan2(1.65,12));
  box(z,xc,y+.51,2.4,.36,3.8,'trim');
 }}
label(1154,edge(1154,1)+37,grade(1154)+4.35,9,1.7,'轉乘  /  TRANSIT');


junctionFurniture({box,link,label,physicalPos});
await loadingStep(46,'正在建立城市街景','準備街廓、捷運與沿線地標。');
const metro=addMarketMetro({scene,cityChunks,physicalPos,box,link,label});
const terminalLine=addStationCrossing({scene,physicalPos,pose,link,market:metro});

// Distances and widths are in road metres. Ground ribbons follow the local grade
// and the road normal at both ends, so the path can run straight through a tight curve.
function ribbon(name,a,b,inner,outer,lift,color){
 const vv=[],weights=[];for(let z=a;z<b;z+=4){const e=Math.min(b,z+4);
  const p=(at,fn)=>physicalPos(at,fn(at),grade(at)+lift);
  const A=p(z,inner),B=p(e,inner),C=p(z,outer),D=p(e,outer);
  vv.push(...A,...B,...C,...C,...B,...D);weights.push(...[z,e,z,z,e,e].map(finishWeight));
 }
 const geom=geometry(vv),base=material('park-'+name,color),paint=weights.some(x=>x>0);
 if(paint)geom.setAttribute('stationFade',new T.Float32BufferAttribute(weights,1));
 const mesh=new T.Mesh(geom,paint?quarterMaterial(base,name==='lawn'?'lawn':'path',true):base);mesh.receiveShadow=true;scene.add(mesh);
}
function windingPath(name,a,b,center,width,lift,color){
 ribbon(name,a,b,d=>center(d)-width/2,d=>center(d)+width/2,lift,color);
}
function grove(at,side,offset,heights){
 for(let i=0;i<heights.length;i++){const z=at+i*4.8+(i%2)*2,x=side*(offset+Math.sin(i*2.2)*4.5+i%3*3);
 tree(z,x,heights[i]);}
}
function shelter(at,x,bays){
 const y=grade(at);
 for(let j=0;j<bays;j++){const z=at+(j-(bays-1)/2)*6.8;
 for(const side of [-1,1])box(z,x+side*3.55,y+.22,.28,4.1,.34,'metal');
 link(physicalPos(z,x-4.8,y+4.65),physicalPos(z,x+4.8,y+3.85),6.67,.34,'canopy',z,0xb7bab1,true);
 box(z,x+1.6,y+.53,1,.30,4.4,'trim');
 }}
function promenadeLight(at,x,h){
 const y=grade(at);box(at,x,y+.1,.19,h,.19,'post');box(at,x+.62,y+h,1.4,.22,.34,'trim');
}
function lawnGate(at,side,title){
 const x=side*(edge(at,side)+8.5),y=grade(at);
 box(at,x,y+.2,1,4.1,.85,'metal');box(at,x+side*4,y+.2,.53,4.05,.65,'metal');
 box(at,x+side*2,y+3.9,5.1,.62,1.4,'trim');label(at-.48,x+side*2,y+3.15,4.5,1.12,title,'#50615d');
}
// The departure forecourt connects the ticket windows and boarding area.
ribbon('station-forecourt',6796,6940,d=>-edge(d,-1)-5.9,()=>-48,.245,0xa99b87);
windingPath('ticket-walk',6797,6939,d=>-23.0-1.9*Math.sin((d-6797)/31),3.6,.285,0xccbd9e);
for(const at of [6810,6873])windingPath('ticket-approach',at,at+25,d=>-17-(d-at)*.60,3.5,.30,0xcbbba1);
const civicPath=d=>-23-5*Math.sin((d-1330)/72);
ribbon('lawn',1275,2070,d=>-edge(d,-1)-4.0,d=>-87,.295,0x94a392);
windingPath('civic-walk',1278,2068,civicPath,3.9,.32,0xc2bbab);
windingPath('civic-secondary',1325,1960,d=>-52-9*Math.sin((d-1450)/110),3.0,.33,0xaeb3a5);
for(const at of [1365,1455,1620,1830]){
 windingPath('civic-cross',at,at+27,d=>-edge(d,-1)-5-(d-at)*1.57,3.4,.35,0xc3bcad);
 lawnGate(at,-1,'市民公園');
}
for(const [z,x,hs] of [[1335,37,[7,11,8]],[1400,45,[9,7,13,8]],[1484,30,[6,10,8]],[1560,69,[14,10,12,8]],[1670,34,[9,7,11]],[1815,56,[9,13,8]]])grove(z,-1,x,hs);
for(let z=1325;z<1930;z+=27){const x=civicPath(z)-2.55;promenadeLight(z,x,3.45);if(z%2){box(z+3,x-1,grade(z)+.62,1,.22,3,'trim');}}
for(const [at,x] of [[1460,-36],[1690,-41],[1850,-39]]){
 shelter(at,x,3);const y=grade(at);
 for(let i=0;i<5;i++)box(at+13+i*1.15,x-4,y+.32,19,.30+i*.28,1.27,'trim');
}
for(const [at,x] of [[1496,-64],[1658,-61]]){const y=grade(at);
 box(at,x,y+.33,22,.2,45,'green',0x81958b);
 for(const off of [-10.5,10.5])box(at,x+off,y+.54,.18,.04,43,'roadPaint');
 for(const z of [-21,0,21])box(at+z,x,y+.54,21,.04,.18,'roadPaint');
 for(const z of [-18,18]){const arm=z>0?-1:1;box(at+z,x,y+.54,.24,3.6,.24,'metal');box(at+z+arm*.6,x,y+3.52,1.95,.95,.18,'trim');}
}

// Promenade starts at the landward abutment, crosses the last pier plaza and
// follows the dry levee to a boating club. Its upper planting frames the mall corner.
const quayPath=d=>roadsideEdge(d,1)+10.5+3.4*Math.sin((d-5710)/57);
ribbon('floodplain',5685,6230,d=>streetEdge(d,1)+4,d=>edge(d,1)+67,.27,0x8d9b8d);
windingPath('upper-quay',5686,6230,quayPath,5.0,.33,0xc2bcac);
windingPath('lower-quay',5710,6165,d=>edge(d,1)+38+6*Math.sin((d-5730)/75),3.5,.34,0xaab0a1);
for(const z of [5740,5845,5930,6060]){
 windingPath('quay-cross',z,z+27,d=>quayPath(d)+(d-z)*1.09,3.8,.36,0xc2bcac);
}
for(let z=5700;z<6170;z+=5){const x=quayPath(z)+3.0,y=grade(z);
 // The waterfront handrail opens where the mall slip road crosses the promenade.
 if(z>=5975&&z<=5995)continue;
 if((z-5700)%95<68){box(z,x,y+.29,.28,.50,5.08,'trim');if((z-5700)%10===0)box(z,x,y+.76,.14,.48,.16,'metal');
 link(physicalPos(z-2.5,quayPath(z-2.5)+3,grade(z-2.5)+1.16),physicalPos(z+2.5,quayPath(z+2.5)+3,grade(z+2.5)+1.16),.12,.12,'metal',z);}
}
for(let z=5713;z<6200;z+=32)promenadeLight(z,quayPath(z)-3.0,4.2);
for(const [z,off] of [[5755,37],[5815,47],[5882,29],[5930,66],[6125,39]])grove(z,1,off,[10,7,12,8]);
for(const at of [5780,5976]){shelter(at,quayPath(at)+12,4);}
lawnGate(5908,1,'河濱步道');
{const at=5952,x=45,y=grade(at);
 box(at,x,y+.25,14,4.7,26,'loft',0xaab3a8);box(at,x,y+4.85,19,.52,31,'canopy');
 label(at-13.2,x,y+3.57,10,1.5,'艇庫  /  ROWING','#526763');
 for(let j=0;j<3;j++){const z=at-14+j*5;
  for(const off of [-4.0,4])box(z+off,x-9,y+.32,.32,2.7,.38,'metal');
  for(const h of [1.1,2.15]){shape(propShell,material('dry-shell',0xbcc0ae),z,x-9,y+h,.70,.36,5.8,.02);}
 }}

// A parcel yields a shaded passage at street level, upper floors and a separate roof.
function buildParcel(p){
 const {at,side,width:w,depth,levels,storey,arcade,bays,balconies,roof,corner,index}=p;
 const street= p.offset===undefined?edge(at,side)+p.setback:p.offset;
 const y=grade(at),f=finishes[p.material],ground=storey+.65,front=street+arcade;
 const cx=(x)=>side*x,mid=front+depth*.5,upper=y+ground;
 box(at,cx(mid),y-.15,depth,ground+.15,w-.12,'plinth',f.base);
 box(at,cx(street+arcade*.48),upper-.32,arcade+1,.46,w-.06,'trim',f.trim);
 for(let i=0;i<=bays;i++){const z=at-w*.5+.29+(w-.58)*i/bays;
  box(z,cx(street+.2),y+.1,.38,ground-.28,.43,'post',f.trim);
  if(i<bays){const door=z+w/(2*bays);box(door,cx(front-.10),y+.25,.22,ground*.75,w/bays-.63,'metal',f.base);}
 }
 const tower=p.family==='tower', stepped=tower||p.family==='commerce'||corner;
 const tier=stepped?Math.max(2,Math.ceil(levels*.46)):levels;
 const face=street+.64,shift=stepped?Math.min(3.5,depth*.19):0;
 const study=at>=arcadeStudy.start&&at<=arcadeStudy.end;
 const palette=districtAt(at).wall;
 const wall=study?new T.Color(f.wall).lerp(new T.Color(palette[(index+(side>0?1:0))%palette.length]),finishWeight(at)*(p.offset===undefined?1:.35)):f.wall;
 const mass=(z,base,fac,dep,h,width)=>box(z,cx(fac+dep*.5),base,dep,h,width,tower?'tower':study?'sampleLoft':'loft',wall);
 if(study&&p.offset===undefined&&(at<2200||p.family!=='tower'&&index%3!==1))addStreetStudy(p,{box,grade,edge});
 mass(at,upper,face,depth,(tier-1)*storey,w-.16);
 if(levels>tier)mass(at+.45,upper+(tier-1)*storey,face+shift,depth-shift*.3,(levels-tier)*storey,w*(tower?.74:.88));
 for(let i=1;i<levels;i++){
  const set=i>=tier?shift:0, ww=i>=tier?w*(tower?.74:.88):w;
  if(balconies&&i%balconies===0){const h=upper+(i-1)*storey;
   box(at,cx(face+set-.53),h+.16,1.64,.25,ww-.7,'trim',f.trim);
   box(at,cx(face+set-1.24),h+.45,.17,.67,ww-.67,'plinth',f.base);
  }
 }
 const h=upper+(levels-1)*storey,x0=face+(levels>tier?shift:0),rw=levels>tier?w*.74:w;
 if(roof==='podium'){box(at,cx(face+depth*.5),h-.13,depth,.13,w-.12,'trim',f.trim);}
 else if(roof==='gable'||roof==='saw'){
  const count=roof==='saw'?2:1,part=depth/count;
  for(let j=0;j<count;j++){
   const u=x0+j*part;
   link(physicalPos(at,cx(u),h+.12),physicalPos(at,cx(u+part*.54),h+1.9),rw-.40,.35,'canopy',at,f.base,true);
   link(physicalPos(at,cx(u+part*.54),h+1.9),physicalPos(at,cx(u+part),h+.14),rw-.40,.35,'canopy',at,f.base,true);}
 }else if(roof==='steps'){
  for(let j=0;j<3;j++)box(at,cx(x0+.54),h+j*.38,1.05,.4,rw*(1-j*.20),'trim',f.trim);
 }else{box(at+rw*.06,cx(x0+depth*.56),h,depth*.50,roof==='lantern'?3.5:1.8,rw*.53,'plinth',f.base);}
 if(index%3===0&&p.offset===undefined){box(at-w*.32,cx(street+.18),y+ground+.4,.96,2.5,.38,'metal',f.base);}
}
const frontages=[];
for(const original of sampleFrontages(layout())){
 // Reserve the cross-line right of way across the two station-side parcels.
 if(Math.abs(original.at-(stationCrossing+original.side*5))<original.width*.5+10)continue;
 // Fit the entire frontage, including both corners, to the outside pavement.
 let shift=0;
 for(let d=original.at-original.width/2-2;d<=original.at+original.width/2+3;d+=2)
   shift=Math.max(shift,frontageEdge(d,original.side)-edge(original.at,original.side),original.side<0?metroFront(d)-edge(original.at,-1):0);
 if(original.at<310)shift+=1.4+(original.index%3||0)*.56;
 const crown=towerFor(original);
 const parcel={...original,use:addressUse(original),setback:original.setback+shift,...(crown?{crown,levels:3,roof:'podium'}:{})};
 frontages.push(parcel);
 if(parcel.use)continue; // complete replacement, including its ground floor
 if(parcel.style)streetFront(parcel,{box,link,grade,edge,physicalPos,label});
 else buildParcel(parcel);
}
for(const [at,side,off,kind] of [[1195,-1,48,'row'],[1300,-1,62,'commerce'],[1400,-1,82,'row'],[1270,1,100,'commerce'],[1525,1,120,'row'],[1820,1,103,'commerce'],[1560,-1,111,'commerce'],[1710,-1,120,'tower'],[1855,-1,115,'row'],[5860,1,104,'commerce'],[5950,1,118,'row'],[6090,1,149,'commerce']])buildParcel(backdrop(at,side,off,kind));


// Raised grass terraces catch the light at chase-camera height. Open edges show where
// the lawn ends and the promenade begins even when the high-speed view compresses depth.
function planter(at,x,depth,length,h){
 const y=grade(at);box(at,x,y+.19,depth,h,length,'trim',0xafb2a3);
 box(at,x,y+.19+h,depth-.47,.075,length-.45,'green',0x7f927e);
}
for(const [at,x,dep,len] of [[1439,-18,4,9],[1452,-22,5,13],[1478,-25,7,15],[1510,-28,5,16],[1565,-22,6,12],[1629,-24,6,14]]){
 planter(at,x,dep,len,.56);grove(at-1, -1,Math.abs(x),[7.1,5.7]);}
// A low bandstand opens toward the grass; its asymmetric upturned roof is visible over the lawn.
{const at=1470,x=-32,y=grade(at);box(at,x,y+.25,16,1.28,20,'walk');
 for(const off of [-7,7]){box(at+off,x-5,y+1.5,.4,8.5,.45,'metal');box(at+off,x+5,y+1.5,.4,4.5,.45,'metal');}
 for(let j=0;j<4;j++){const z=at-7.5+j*5;
 box(z,x-.5,y+8.20,17.75,.60,5.15,'canopy',0x969c8a,0,-Math.atan2(5,17));}
 for(let i=0;i<4;i++)box(at+i*1.1-13,x+4,y+.27,9,.26+i*.22,1.12,'trim');
}
// Reading terrace on the opposite edge of the civic lawn, kept low and open to the avenue.
{const at=1487,x=42,y=grade(at);
 for(let i=0;i<5;i++)box(at,x-10+i*1.3,y+.26,1.45,.45+i*.45,28-i,'trim');
 box(at,x+5,y+1.7,12.5,4.0,23,'loft');box(at,x+3,y+5.6,19,.56,26,'canopy');}
for(const [at,side,xx] of [[5905,-1,25],[5960,-1,30],[6010,-1,24]]){
 const x=side*xx;
 for(let k=0;k<4;k++)box(at,x+side*k*1.15,grade(at)+.10,1.25,.32+k*.27,21-k,'trim');
 planter(at+13,x-5,6,11,.42);grove(at+11,side,xx+5,[6.4,8,5]);
}
for(const at of [5920,5928,5967]){
 const x=quayPath(at)+5.4,y=grade(at);
 for(const h of [.85,1.68]){shape(propShell,material('shell-light',0xd4d3bd),at,x,y+h,.79,.36,6.8); }
 for(const dz of [-3.1,3.1])box(at+dz,x,y+.26,2.05,1.03,.39,'post');
}

addPlaces({box,grade,physicalPos,link,label,edge,windingPath});
addCityDepth({scene,cityChunks,pose,grade,physicalPos,edge,bank,riverside,nearEnd,alongX,alongZ,parkTrees});
addCityInteriors({scene,cityChunks,pose,physicalPos,grade,edge,parkTrees});
const updateWalkers=addCityStreetKit({scene,cityChunks,pose,physicalPos,grade,edge,frontages});
const updateAmbientPedestrians=addCityAmbientPedestrians({scene,physicalPos,grade,pose});
composeDistricts({T,box,grade,edge,grove,physicalPos,pose,scene,cityChunks});
await loadingStep(65,'正在組裝街景','整理建築與街道物件，準備顯示。');
parkTrees.finish();
for(const {geom,mat,at,items,tones} of shapes.values()){const o=new T.InstancedMesh(geom,mat,items.length);items.forEach((m,i)=>{o.setMatrixAt(i,m);if(tones.length)o.setColorAt(i,tones[i]);});o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();if(handset)o.matrixAutoUpdate=false;scene.add(o);cityChunks.push({at,mesh:o});}


for(const {at,kind,items} of batches.values()){
 const decorated=kind.startsWith('quarter-'),baseKind=decorated?kind.slice(8):kind;
 const geo=decorated?cube.clone():cube;
 if(decorated)geo.setAttribute('lotFade',new T.InstancedBufferAttribute(Float32Array.from(items,item=>item[2]),1));
 const mesh=new T.InstancedMesh(geo,facade(kind),items.length);items.forEach(([matrix,col],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,col);});
 mesh.receiveShadow=true;mesh.castShadow=!['walk','water','curb','plain-ground'].includes(baseKind);mesh.computeBoundingSphere();if(handset)mesh.matrixAutoUpdate=false;scene.add(mesh);cityChunks.push({at,mesh});
}
// Detach out-of-range authored roots on mobile. Hidden children otherwise still
// receive matrix walks every frame; parents are identity and transforms stay local.
let sortedChunks,chunkStart=0,chunkEnd=0;
// Reattach distant roots for the existing scene-wide resource disposer.
teardown.push(()=>{for(const {mesh} of sortedChunks??[])if(!mesh.parent)scene.add(mesh);});
function updateHandsetChunks(start,end){
 if(!sortedChunks){
  sortedChunks=cityChunks.filter(c=>c.mesh.parent===scene).sort((a,b)=>a.at-b.at);
  for(const c of sortedChunks)c.mesh.removeFromParent();
 }
 function boundary(value,inclusive){
  let lo=0,hi=sortedChunks.length;
  while(lo<hi){const m=(lo+hi)>>>1,at=sortedChunks[m].at;
   if(at<value||(inclusive&&at===value))lo=m+1;else hi=m;
  }
  return lo;
 }
 const first=boundary(start,true),last=boundary(end,false);
 for(let i=chunkStart;i<Math.min(chunkEnd,first);i++)sortedChunks[i].mesh.removeFromParent();
 for(let i=Math.max(chunkStart,last);i<chunkEnd;i++)sortedChunks[i].mesh.removeFromParent();
 for(let i=first;i<Math.min(last,chunkStart);i++)scene.add(sortedChunks[i].mesh);
 for(let i=Math.max(first,chunkEnd);i<last;i++)scene.add(sortedChunks[i].mesh);
 chunkStart=first;chunkEnd=last;
}
const CITY_AHEAD_DRAW_RANGE=1160;
// The long view across the river exposes the far bank right at the draw
// boundary. Only touch roots passing through that band, even on a seek.
const farBank=cityChunks.filter(({at,mesh})=>at>=5600&&at<7000&&mesh.isMesh&&!Array.isArray(mesh.material))
 .sort((a,b)=>a.at-b.at);
let bankStart=0,bankEnd=0;
function bankBoundary(at){
 let lo=0,hi=farBank.length;
 while(lo<hi){const i=(lo+hi)>>>1;if(farBank[i].at<at)lo=i+1;else hi=i;}
 return lo;
}
// Prime each skyline shader once under the loading card. On phones most
// roots are detached, so borrow them only for the synchronous warm draw.
function prepareBank(launchFX){
 const seen=new Set(),samples=[],opaque=new T.Group();
 for(const chunk of farBank){
  const {mesh}=chunk,m=mesh.material;
  const key=[m.type,m.side,m.vertexColors,!!m.map,!!m.roughnessMap,!!m.alphaTest,
   !!mesh.isInstancedMesh,!!mesh.instanceColor,m.customProgramCacheKey()].join('/');
  if(seen.has(key))continue;
  seen.add(key);
  // Blending and solid depth writes compile different pipelines. Warm both
  // in the same frame, including the instanced colour attribute.
  chunk.fade?.(0);
  const sample=mesh.isInstancedMesh?new T.InstancedMesh(mesh.geometry,mesh.material,1):new T.Mesh(mesh.geometry,mesh.material);
  if(mesh.instanceColor)sample.setColorAt(0,new T.Color());
  sample.frustumCulled=false;
  opaque.add(sample);
  chunk.fade??=horizonFade(mesh,CITY_AHEAD_DRAW_RANGE);
  samples.push({chunk,detached:!mesh.parent});
  if(!launchFX.includes(mesh))launchFX.push(mesh);
 }
 launchFX.push(opaque);
 return warming=>{
  if(warming)scene.add(opaque);else opaque.removeFromParent();
  for(const {chunk,detached} of samples){
   const gap=chunk.at-d;
   chunk.fade(warming?CITY_AHEAD_DRAW_RANGE-50:gap<CITY_AHEAD_DRAW_RANGE?gap:0);
   if(detached){
    if(warming)scene.add(chunk.mesh);else chunk.mesh.removeFromParent();
   }
  }
  if(!warming)for(const m of opaque.children)if(m.isInstancedMesh)m.dispose();
 };
}
function visibleCity(d){
 const rearRange=370+790*(1-Math.cos(orbit.angle))*.5;
 const horizon=d+CITY_AHEAD_DRAW_RANGE;
 if(bankStart!==bankEnd||(horizon>=5600&&horizon<=7100)){
  const start=bankBoundary(horizon-100),end=bankBoundary(horizon);
  for(let i=bankStart;i<bankEnd;i++)if(i<start||i>=end)farBank[i].fade(0);
  for(let i=start;i<end;i++){
   const chunk=farBank[i];
   chunk.fade??=horizonFade(chunk.mesh,CITY_AHEAD_DRAW_RANGE);
   chunk.fade(chunk.at-d);
  }
  bankStart=start;bankEnd=end;
 }
 if(handset){updateHandsetChunks(d-rearRange,d+CITY_AHEAD_DRAW_RANGE);return;}
 for(const {at,mesh} of cityChunks)mesh.visible=at>d-rearRange&&at<d+CITY_AHEAD_DRAW_RANGE;
}


const envFaces=Array.from({length:6},(_,i)=>{const c=document.createElement('canvas');c.width=256;c.height=256;const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,0,256);
 if(i===2){g.addColorStop(0,'#d5e6f4');g.addColorStop(1,'#accbdc');}else if(i===3){g.addColorStop(0,'#50534d');g.addColorStop(1,'#424842');}else{g.addColorStop(0,'#99bcdc');g.addColorStop(.45,'#ece5cf');g.addColorStop(.56,'#777d63');g.addColorStop(1,'#484c4c');}
 ctx.fillStyle=g;ctx.fillRect(0,0,256,256);if(i===1){ctx.fillStyle='#fff2cc';ctx.fillRect(60,78,63,22);}return c;});
const cubeSky=new T.CubeTexture(envFaces);cubeSky.colorSpace=T.SRGBColorSpace;cubeSky.needsUpdate=true;const pm=new T.PMREMGenerator(renderer);const env=pm.fromCubemap(cubeSky);teardown.push(()=>env.dispose());scene.environment=env.texture;scene.environmentIntensity=.60;pm.dispose();cubeSky.dispose();
await loadingStep(78,'正在準備車輛','載入跑車、車流與起跑配置。');
const car=createArcadePlayerCar();teardown.push(()=>car.userData.motion.dispose());scene.add(car);
await preparePlayerCarPresentation(car,events.signal,'city');car.userData.paintController?.set(readCarColor());car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});const mobileCaster=handset?roadsterCasterGeometry(car):null;
const casterMaterial=handset?new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}):null;
if(mobileCaster)installRoadsterCaster(car,mobileCaster,casterMaterial);
const keys=new Set();
const hasRaceKey=control=>[...keys].some(code=>raceKeyControl(code)===control);
let phase='ready',d=0,speed=0,x=0,vel=0,elapsed=0;
const $=id=>ui.getElementById(id);
const raceResult=bindRaceResult(ui);
 if(matchMedia("(pointer:coarse)").matches)$('copy').textContent="建議橫握；點全螢幕後開始。左手按住再左右滑動，方向格即時反映滑移幅度；達 144 km/h 後滑到底即起甩。右手油門與煞車。";
 raceResult.menu.onclick=leave;
 raceResult.replay.onclick=()=>start(false);
teardown.push(()=>tileMaps.road.dispose());
const gearbox=createPowertrain();
const exhaustEffects=new ExhaustEffects(car.userData.exhaustOutlets);teardown.push(()=>exhaustEffects.dispose());
let ac,volume,raceSound;
const mix=new PauseAudio();
let musicLevel=readStageMusicLevel('outrun.city.musicLevel',.65),sfxLevel=readStageSfxLevel(),muted=false;
function prepareSound(){
 try{
  if(!raceSound){
   ac=primedAudio??new AudioContext();
   if(!primedAudio)teardown.push(()=>void ac.close().catch(()=>{}));
   volume=ac.createGain();volume.gain.value=.2;volume.connect(ac.destination);
   if(window.teaRecordAudio){window.teaAudio=ac.createMediaStreamDestination();volume.connect(window.teaAudio);}
   raceSound=cityRaceAudio(ac,volume,musicLevel,undefined,sfxLevel,mix);
   teardown.push(()=>raceSound.dispose());
  }
 }catch(error){console.warn('City audio could not prepare',error);}
}
function soundStart(){prepareSound();try{raceSound?.start();}catch(error){console.warn('City audio could not start',error);}}
for(const name of ['pointerdown','keydown'])window.addEventListener(name,()=>{if(ac?.state==='suspended')raceSound?.unlock();},scope);
const curveGuides=bendGuides(scene,turns.filter(([, , , , warnOnApproach])=>warnOnApproach).map(([centre,length,peak])=>({entry:centre-length/2,length,right:peak<0})),(at,side)=>{
 // physicalPos has a left-positive lateral axis.
 const offset=side?-side*(streetEdge(at,-side)+1.65):0;
 return new T.Vector3(...physicalPos(at,offset,grade(at)));
});
teardown.push(()=>curveGuides.dispose());
for(const {start,side,gain,from,title} of decisions){
 for(const advance of [142,58])laneBoard(start-advance,side,gain,from,advance,title);
}
function laneBoard(at,side,change,lanes,advance,title){
 const c=document.createElement('canvas');c.width=640;c.height=284;const g=c.getContext('2d');
 g.fillStyle='#164d48';g.fillRect(0,0,640,284);g.strokeStyle='#dce8db';g.lineWidth=6;g.strokeRect(6,6,628,272);
 const mainX=side>0?466:166,branchX=640-mainX;
 g.textAlign='center';g.fillStyle='#fff8d9';g.font='bold 52px system-ui';g.fillText('↑ 主線',mainX,75);
 g.font='bold 39px system-ui';g.fillText(lanes+' → '+(lanes+change)+' 車道',mainX,147);
 g.fillStyle='#f5cd80';g.font='bold 48px system-ui';g.fillText(title,branchX,75,285);
 const symbol=change<0?(side>0?'↖':'↗'):(side>0?'↗':'↖');
 g.font='bold 41px system-ui';g.fillText(symbol+(change<0?' 分出':' 匯入'),branchX,148);
 g.fillStyle='#f9f5da';g.font='bold 43px system-ui';g.fillText(advance+' m',mainX,239);g.font='bold 35px system-ui';g.fillText('一般道路',branchX,239);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
 const group=new T.Group(),large=advance===142,w=large?6.4:4.55,h=w*284/640;
 const offset=streetEdge(at,side)+1.45,faceAt=large?edge(at,side)-1.50:offset+.8;
 const height=large?7.30:4.45,arm=side*(faceAt-offset);
 const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));panel.rotation.y=Math.PI;panel.position.set(arm,height,-.12);group.add(panel);
 block(group,.20,height+.10,.23,0x677876,0,height*.5,0);
 block(group,Math.abs(arm)+.25,.20,.25,0x677876,arm*.5,height,.14);
 railside(group,at,side*offset/1.59);
}
const railSpans=[{side:-1},{side:1}];
const railOffset=(span,at)=>(drivableEdge(at,span.side)+.12)/1.59;
let nextRailSpark=0;
let coupling=0,slip=0,driftDir=0,driftAge=0,driftStartSpeed=0,driftPeak=0,driftOver=false,driftEnds=[],hits=[],contact=null,rearmAt=0,impact=0,feedbackUntil=0;

function endSlide(result){
 if(driftDir)driftEnds.push({d,peak:driftPeak,result,entry:driftStartSpeed,exit:speed});
 driftDir=0;driftAge=0;if(result==='contact'){coupling=0;easySlideContact(flowMotion,Math.max(.2,impact));}
}
function driveFeedback(text,now){if(handset)return;$('feedback').textContent=text;feedbackUntil=now+900;}
function hitSound(force,kind){raceSound?.impact(force,kind);}
function strikeRail(span,at,h,now,sparkTime){
 const side=span.side;
 const reach=playerEdgeReach(slip+headingError);
 const limit=1.59*railOffset(span,at)-reach-.07;
 if(side*x<limit){if(contact===span&&side*x<limit-.48)contact=null;return;}
 const approach=Math.max(0,side*vel-1.59*speed*(railOffset(span,at+.2)-railOffset(span,at-.2))/.4);
 let sparkForce=0;
 if(contact!==span&&now>=rearmAt){
  const before=speed,closing=approach+.24*speed*Math.abs(Math.sin(slip));
  // Only the normal component is dissipated by the barrier. A slight scrape preserves momentum.
  const loss=barrierSpeedLoss(speed,closing);
  speed=Math.max(0,speed-loss);const force=clamp((loss-2)/15,.04,1);
  driveRecovery=.15+.68*force;impact=force;chaseFeel.kick(force,-side);hitSound(force,'barrier');driveFeedback(loss>9?'撞擊':'擦撞',now);
  hits.push({d:at,before,after:speed,normalSpeed:closing,force});rearmAt=now+650;
  sparkForce=force;endSlide('contact');slip*=.45;
 }
 if(sparkForce||(speed>8&&sparkTime>=nextRailSpark)){
  const heading=pose(at)[2];
  sparkOrigin.fromArray(physicalPos(at,side*(1.59*railOffset(span,at)-.08),grade(at)+.49));
  sparkNormal.set(Math.cos(heading),0,-Math.sin(heading));sparkTangent.set(Math.sin(heading),0,Math.cos(heading));
  trafficSparks.burst(sparkTime,sparkOrigin,sparkNormal,sparkTangent,sparkForce||.25,'stone',speed,-side*.6);
  nextRailSpark=sparkTime+.095;
 }
 contact=span;x=side*limit;
 if(headingError*side>0)headingError=-side*Math.min(.13,.12*Math.abs(headingError)+.025);
}

// Fixed-distance reference run, sampled once. Its pace never responds to the player.
function makePacer(slot){
 const {model,paints}=createCompetitionRival(slot);
 teardown.push(()=>model.userData.motion.dispose());
 const far=handset?distantRoadster(model,paints):null;
 const fade=rivalBodyFade(model,far);
 const rival=far?new T.Group():model;
 if(far){rival.add(model,far);far.visible=false;}
 if(handset)installRoadsterCaster(rival,roadsterCasterGeometry(model),casterMaterial);
 scene.add(rival);
 return {rival,model,far,fade};
}
const firstPacer=makePacer(0),leader=enabled('traffic')?makePacer(2):null;

const seedParam=new URLSearchParams(location.search).get('trafficSeed');
let trafficSeed=seedParam!==null&&/^\d{1,10}$/.test(seedParam)?Number(seedParam)>>>0:5390;
function trafficContactPose(d,x){const [a,b,h]=pose(d);return [a+x*Math.cos(h),b-x*Math.sin(h),h];}
let cityTraffic=new CityTraffic(trafficSeed,0,trafficContactPose),trafficKick=0;
const trafficSparks=new ImpactSparks(scene,true,true),sparkOrigin=new T.Vector3(),sparkNormal=new T.Vector3(),sparkTangent=new T.Vector3();
trafficSparks.clear();teardown.push(()=>trafficSparks.dispose());

// The long bridge exposes the 610 m traffic cutoff. Fade the entire car,
// including its contact patch and warning lights. Keep the opaque materials
// for nearby cars and never change the materials shared by the fleet.
const trafficHorizon=610;
function horizonFade(group,range=trafficHorizon){
 const parts=[];
 group.traverse(node=>{
  if(!node.isMesh)return;
  const solid=node.material,fade=solid.clone();
  fade.onBeforeCompile=solid.onBeforeCompile;
  fade.customProgramCacheKey=solid.customProgramCacheKey;
  fade.transparent=true;
  fade.forceSinglePass=true; // The double-sided body still uses one draw.
  parts.push({node,solid,fade});
 });
 teardown.push(()=>{for(const {node,solid,fade} of parts){node.material=solid;fade.dispose();}});
 let fading=false;
 return gap=>{
  const alpha=1-sm(gap,range-100,range);
  if(alpha===1&&!fading)return;
  fading=alpha<1;
  for(const {node,solid,fade} of parts){
   fade.opacity=solid.opacity*alpha;
   node.material=fading?fade:solid;
  }
 };
}
const fleetTemplates=new Map(),mobileTrafficCue=handset?new MobileTrafficCue(scene):null;
if(mobileTrafficCue)teardown.push(()=>mobileTrafficCue.dispose());
const pack=cityTraffic.actors.slice(0,rivalStart).map((actor,i)=>{
 const model=fleetModels[fleetSlot(i,i>=civilianCount?incidents[i-civilianCount].body:actor.type===2?'bus':actor.type===3?'ambulance':undefined)];
 const {name:kind,colour}=model;
 const key=kind+'-'+colour;if(!fleetTemplates.has(key))fleetTemplates.set(key,civilianCar(kind,colour));
 const g=fleetTemplates.get(key).clone(true);
 let lamps=null;
 {
  const amber=new T.MeshBasicMaterial({color:0xffae29,toneMapped:false});
  lamps=new T.Group();for(const sign of [-1,1]){
   const light=new T.Mesh(cube,amber);light.scale.set(.30,.16,.075);
   light.position.set(sign*.73,.88,i>=civilianCount?-2.17:-model.length*.5-.035);lamps.add(light);
  }g.add(lamps);
 }
 if(i>=civilianCount){
  if(kind==='hatch'){
   // A tilted bonnet breaks the parked silhouette; its hinge and prop stay inside the vehicle footprint.
   const bonnet=block(g,1.49,.10,1.08,colour,0,1.36,1.28);bonnet.rotation.x=-1.04;
   const prop=block(g,.045,.65,.045,0x656456,-.53,1.26,1.48);prop.rotation.x=.25;
  }else{
   block(g,1.54,.78,.76,0xc49968,0,1.46,-.9);
   const box=block(g,.93,.48,.65,0x8f7257,-.22,2.03,-.98);box.rotation.z=.12;
  }
 }
 let beacon=null;
 if(kind==='ambulance'){
  beacon=new T.Mesh(new T.BoxGeometry(.57,.13,.36),new T.MeshBasicMaterial({color:0xffaa42,toneMapped:false}));
  beacon.position.set(.29,2.58,1.36);g.add(beacon);
 }
 scene.add(g);return {g,lamps,beacon,model,fade:horizonFade(g)};
});
// Free-standing roadside warning triangles and reflective taper drums precede each stopped car.
for(const [i,stop] of incidents.entries()){
 const parkedX=cityTraffic.actors[civilianCount+i].lateral;
 for(const [n,offset] of [115,48,18].entries()){
  const at=stop.distance-offset,sign=new T.Group();
  const x=parkedX+stop.side*(n===0?.50:.22);
  block(sign,1.12,.095,.36,0x484e52,0,.06,0);
  block(sign,.13,.30,.12,0x68645e,0,.22,0);
  block(sign,1.05,.15,.10,0xff5e29,0,.36,0);
  for(const k of [-1,1])block(sign,.14,.96,.10,0xff622e,k*.255,.76,0).rotation.z=k*.54;
  if(n>0){block(sign,.39,.45,.39,0xdb6838,stop.side*.9,.26,.3);block(sign,.40,.14,.40,0xffe6b3,stop.side*.9,.31,.3);}
  sign.position.fromArray(physicalPos(at,x,grade(at)+.04));sign.rotation.y=pose(at)[2];scene.add(sign);cityChunks.push({at,mesh:sign});
 }
}
function advanceRoadUsers(h,oldD,oldX,now){
 const hull=car.userData.collisionHalf;
 const p={d,x,speed,vel,oldD,oldX,steer:flowMotion.steering,gas:flowMotion.previousGas,kick:0,heading:headingError+slip,width:hull.x*2,length:hull.z*2};
 const e=cityTraffic.step(h,p);d=p.d;x=p.x;speed=p.speed;
 if(raceSound)for(const car of cityTraffic.actors)if(car.hornAt!==undefined)raceSound.warnTraffic(cityTraffic.time,car,d,x);
 if(e){
  if(e.type==='civilian')raceSound?.warnTraffic(cityTraffic.time,cityTraffic.actors[e.b],d,x,true);
  passImpactId=e.b;
  trafficKick=p.kick;impact=e.force;chaseFeel.kick(e.force,Math.sign(p.kick)||1);driveRecovery=Math.max(driveRecovery,.15+e.force*.65);
  hitSound(e.force);driveFeedback(e.type==='incident'?'碰撞事故車':e.type==='rival'?'對手接觸':'車流接觸',now);
  const touch=e.sparkContact;
  if(touch){
   const heading=pose(touch.at)[2];
   sparkOrigin.set(touch.x,grade(touch.at)+.57,touch.z);
   sparkNormal.set(touch.normalX,0,touch.normalZ);sparkTangent.set(Math.sin(heading),0,Math.cos(heading));
   trafficSparks.burst(e.time,sparkOrigin,sparkNormal,sparkTangent,e.force,'metal',speed);
  }
  hits.push({d,before:e.before,after:speed,normalSpeed:e.before-speed,traffic:e.b,kind:e.kind,force:e.force});
  endSlide('contact');
 }
}
const pacers=[firstPacer,leader];
const namePlate=document.createElement('canvas');namePlate.width=512;namePlate.height=344;drawRivalPlaque(namePlate);
const nameMap=new T.CanvasTexture(namePlate);nameMap.colorSpace=T.SRGBColorSpace;
for(const v of pacers){
 if(!v)continue;
 v.tag=new T.Sprite(new T.SpriteMaterial({map:nameMap,depthTest:true,depthWrite:false,transparent:true,toneMapped:false,fog:false,sizeAttenuation:!handset}));
 v.tag.name='rival identifier';v.tag.position.y=1.84;v.tag.center.set(.5,0);v.rival.add(v.tag);
}

function renderTraffic(){
 mobileTrafficCue?.begin();
 nearMix=0;let nearestAid=EMERGENCY_AUDIBLE_METERS,aidAhead=Infinity,aidSide=0,closing=0,listener;
 for(const [i,t] of pack.entries()){
  const c=cityTraffic.actors[i],gap=c.distance-d,side=c.lateral-x;
  t.g.visible=!c.finished&&gap>-18&&gap<trafficHorizon&&c.distance<L+40;
  if(t.g.visible){t.g.position.fromArray(physicalPos(c.distance,c.lateral,grade(c.distance)));
   t.g.rotation.set(-Math.atan(grade(c.distance+1)-grade(c.distance)),pose(c.distance)[2]+(c.stopYaw||0),0,'YXZ');
   if(mobileTrafficCue&&phase==='drive'&&showsMobileTrafficCue(gap)){
    t.g.updateMatrix();mobileTrafficCue.add(gap,t.g.matrix,t.model.width,civilianCueHeight(t.model.name),t.model.length);
   }
   t.fade(gap);
   if(t.beacon)t.beacon.material.color.setRGB(1,.29+.28*(1+Math.sin(cityTraffic.time*Math.PI*2*.85)),.12);
   if(t.lamps)t.lamps.visible=c.stationary&&(cityTraffic.time+i*.12)% .85<.43;
  }
  if(t.beacon&&!c.stationary&&!c.finished&&c.distance<L+40){
   listener??=physicalPos(d,x,0);
   const [ax,,az]=physicalPos(c.distance,c.lateral,0),yaw=pose(d)[2]+headingError+slip;
   const source=emergencyRelativePose(ax-listener[0],az-listener[2],Math.sin(yaw),Math.cos(yaw));
   const metres=Math.hypot(source.forward,source.side);
   if(metres<nearestAid){nearestAid=metres;aidAhead=source.forward;aidSide=source.side;closing=source.forward/Math.max(1,metres)*(speed-c.speed);}
  }
  if(!c.stationary)nearMix=Math.max(nearMix,Math.exp(-Math.abs(gap)/12)*Math.max(0,1-Math.abs(side)/11));
 }
 mobileTrafficCue?.finish();
 raceSound?.responseVehicle(phase==='drive'?aidAhead:Infinity,aidSide,closing);
 for(const [i,visual] of pacers.entries()){
  if(!visual)continue;
  const c=cityTraffic.actors[rivalStart+i],a=c.distance-d;
  visual.rival.visible=a>-13&&a<470;
  const driven=phase==='drive'?Math.max(0,c.distance-(visual.lastDistance??c.distance)):0;
  visual.lastDistance=c.distance;
  if(visual.rival.visible){
   visual.fade(sm(a,-13,-9)*(1-sm(a,380,470)));
   visual.tag.material.opacity=rivalPlateOpacity(a,-5,155);
   visual.tag.visible=phase==='drive'&&visual.tag.material.opacity>0;
   if(!handset){
    const tagWidth=clamp((a+8)*.025,.23,1.65)*3.69;
    visual.tag.scale.set(tagWidth,tagWidth*344/512,1);
   }
   if(visual.far){
    if(a>54)visual.far.visible=true;else if(a<47)visual.far.visible=false;
    visual.model.visible=!visual.far.visible;
   }
   if(visual.model.visible)visual.model.userData.motion.advance(driven,0,.016);
   visual.model.userData.brakeLights.set(c.targetSpeed<c.speed-.7);
   visual.rival.position.fromArray(physicalPos(c.distance,c.lateral,grade(c.distance)+.05));
   visual.rival.rotation.set(-Math.atan(grade(c.distance+1)-grade(c.distance)),pose(c.distance)[2],0,'YXZ');
  }
 }
}
// Open timing gates give the exit a target without blocking the view into the next bend.
function timingGate(at,sector){
 const group=new T.Group();for(const x of [-edge(at,-1)-1.45,edge(at,1)+1.45]){block(group,.22,5.4,.26,0x3b5557,x,2.7,0);block(group,.32,.55,.33,0xe9a236,x,1.15,0);}
 block(group,edge(at,-1)+edge(at,1)+3.1,.18,.26,0x405457,(edge(at,1)-edge(at,-1))/2,5.4,0);
 const plate=document.createElement('canvas');plate.width=640;plate.height=96;const ctx=plate.getContext('2d');
 ctx.fillStyle='#1a343c';ctx.fillRect(0,0,640,96);ctx.fillStyle='#ffca6a';ctx.fillRect(0,0,18,96);ctx.font='bold 63px system-ui';ctx.fillText(sector===gates.length?'FINISH':'CHECK   '+sector,95,70);
 const map=new T.CanvasTexture(plate);map.colorSpace=T.SRGBColorSpace;
 const p=new T.Mesh(new T.PlaneGeometry(6.0,.9),new T.MeshBasicMaterial({map}));p.rotation.y=Math.PI;p.position.set(0,5.3,-.20);group.add(p);
 group.position.fromArray(physicalPos(at,0,grade(at)));group.rotation.y=pose(at)[2];scene.add(group);
}
gates.forEach((gate,i)=>timingGate(gate.at,i+1));
// Real rear-axle contacts leave a short pair of rubber trails on the pavement.
const wheelSmoke=new TireEffects(scene);wheelSmoke.setGroundCling();let brakeLock=0,civicConcrete=0;
const flowMotion=createFlowMotion();
 const rearContacts=[-1,1].map(side=>({name:'rear-wheel-'+side,gap:0,onRoad:true,surface:[0,0,0],normal:[0,1,0]}));
 function updateTireFeedback(lock){
  const trail=phase==='drive'?driftTrailIntensity(slip):0;
  civicConcrete=0;
  if(lock>0||trail>0||civicShoulderWidth(d,-1)>0||civicShoulderWidth(d-2,-1)>0){
   const yaw=headingError+slip,sn=Math.sin(yaw),cs=Math.cos(yaw);
   for(let i=0;i<2;i++){
    const wheel=(i*2-1)*.81,at=d-1.24*cs-wheel*sn,offset=x-1.24*sn+wheel*cs;
    rearContacts[i].surface=physicalPos(at,offset,grade(at)+.055);
    const h=pose(at)[2],rise=grade(at+.5)-grade(at-.5),normal=rearContacts[i].normal;
    normal[0]=-Math.sin(h)*rise;normal[2]=-Math.cos(h)*rise;
    rearContacts[i].onRoad=offset>=-drivableEdge(at,-1)&&offset<=drivableEdge(at,1);
    if(phase==='drive')civicConcrete+=.5*civicApronContact(at,offset);
   }
  }
  wheelSmoke.update(elapsed+saluteTime,speed,0,rearContacts,1,lock,trail,lock);
 }
const recordKey='city-checkpoints-standing-2-'+trialKey;
const musicCues=['高架市集','港灣大橋','百貨廣場'].map(label=>districts.find(([,name])=>name===label)[0]);
const welcome=cityFinishPlaza(scene,L,at=>{
 const h=pose(at)[2];return {position:new T.Vector3(...physicalPos(at,0,grade(at))),right:new T.Vector3(Math.cos(h),0,-Math.sin(h)),tangent:new T.Vector3(Math.sin(h),0,Math.cos(h))};
},edge);
const checkpointRoot=$('raceTimer'),checkpointHud=mountCheckpointHud(checkpointRoot),checkpointCue=bonus=>raceSound?.checkpointCue(bonus);
let arrival=null,saluteTime=0,pausedFrom='drive',clockRace,timeoutEvent=null;
const speedHud=mountSpeedHud({speed:$('velocity'),gear:$('cityGear'),canvas:$('speedDial')});
let best=null;
try{const saved=JSON.parse(localStorage.getItem(recordKey));if(Array.isArray(saved)&&saved.length===gates.length&&saved.every((v,i)=>Number.isFinite(v)&&v>0&&(!i||v>saved[i-1])))best=saved;}catch{}
const archivedTime=best?.at(-1)??null;
let splits=[],steering=0,headingError=0,edgeTime=0,previousStart=false,driveRecovery=0;
const rivalOvertakes=new RivalOvertakes();
const cityRivalOvertakePositions=()=>cityTraffic.actors.slice(rivalStart).map(r=>({entry:{id:String(r.id)},distance:r.distance,finishTime:cityTraffic.finishedRivals.get(r.id)??null}));
let rivalPassCount=0;
function start(racing){
 playStats.end('restart');
 forgetRace();lastSavedElapsed=0;
 const launchSpeed=racing&&!segment&&entry>0?49:0;
 clearPhoneInput();
 arrival=null;saluteTime=0;pausedFrom='drive';timeoutEvent=null;orbit.reset();
 raceSound?.resetPassBy();chaseFeel.reset();transfers.length=0;trafficKick=0;cityTraffic=new CityTraffic(trafficSeed,entry,trafficContactPose);nearMix=0;transferAge=1;coupling=0;slip=0;driftDir=0;driftAge=0;driftEnds=[];hits=[];contact=null;rearmAt=0;impact=0;feedbackUntil=0;$('feedback').textContent='';
 wheelSmoke.clear();trafficSparks.clear();nextRailSpark=0;exhaustEffects.reset();Object.assign(flowMotion,createFlowMotion());driveRecovery=0;Object.assign(gearbox,createPowertrain());advancePowertrain(gearbox,launchSpeed,false,0);if(racing)soundStart();else raceSound?.pause();Object.assign(wheelBar,createSteerBar());driftLatch=0;d=entry;x=laneWidth*.5;vel=0;speed=launchSpeed;steering=0;headingError=0;edgeTime=0;
 rivalPassCount=0;rivalOvertakes.reset(d,cityRivalOvertakePositions());car.userData.motion.reset();
 if(volume)volume.gain.setTargetAtTime(muted?0:.20,ac.currentTime,.04);phase=racing?'drive':'ready';host.dataset.race=phase;elapsed=0;clockRace=checkpointRace(entry);splits=Array(clockRace.next).fill(0);window.teaFrames.length=0;
 checkpointHud.reset();checkpointHud.update(clockRace,elapsed,d,entry);syncRacePresentation();
 raceResult.hide();
 renderer.domElement.focus({preventScroll:true});
 const personalBest=touring||segment?Infinity:Math.min(archivedTime??Infinity,...previousTimesFor('city',null));
 $('best').textContent=Number.isFinite(personalBest)?'個人最佳 '+personalBest.toFixed(2)+' s':'';
}
function checkGate(from,begin,dt,rivalFrom){
 const end=begin+dt;
 const e=stepPresentedCheckpoint(checkpointHud,checkpointCue,clockRace,from,d,begin,end,cityTraffic.actors.slice(rivalStart).map((r,i)=>({id:r.id,from:rivalFrom[i],to:r.distance})));
 elapsed=end;
 if(!e)return;
 if(e.kind==='gate'){splits.push(e.time);return;}
 elapsed=e.time;
 if(e.kind==='finish'){
  forgetRace();d=L;splits.push(e.time);arrival=createArrival(speed,200);phase='arrival';
  playStats.end('finish');
  clearPhoneInput();syncRacePresentation();return;
 }
 timeoutEvent={...e,from,to:d,begin,end};
 d=e.at;speed=0;clearPhoneInput();showCityResult(false);
}
function showCityResult(finished){
 playStats.end(finished?'finish':'timeout');
 forgetRace();phase=finished?'finish':'timeout';trafficSparks.clear();syncRacePresentation();raceSound?.pause();
 // Capture hand position at the transition, not at the first result poll.
 const resultPad=drivingPad();
 const held=Array.from(resultPad?.buttons??[],b=>!!b?.pressed||b?.value>.5);
 previousButtons=held;menuNav.capture(resultPad?.axes[0]??0,resultPad?.axes[1]??0,held);
 if(resultPad)menuPadIdentity=resultPad.index+':'+resultPad.id;
 selectPanel(raceResult.replay);
 if(finished){
  raceSound?.celebrate();
  const earlier=touring||segment?[]:previousTimesFor('city',entry?null:elapsed);
  if(!touring&&!segment&&archivedTime!==null){earlier.push(archivedTime);earlier.sort((a,b)=>a-b);earlier.length=Math.min(3,earlier.length);}
  if(!touring&&!entry&&(!best||elapsed<best.at(-1)))best=splits.slice();
  raceResult.show({stage:'城際快線',finishTime:elapsed,previous:earlier});
 }else raceResult.show({stage:'城際快線',finishTime:null,remaining:gates[clockRace.next].at-d});
 raceResult.replay.focus({preventScroll:true});
}
window.teaFrames=[];
const strip=$('steering-strip'),gasFace=$('go'),brakeFace=$('phoneBrake'),controlFaces=$('touch');
let lastRaw=NaN,lastTarget=NaN;
let cueSource=matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
controlFaces.addEventListener('pointerdown',event=>{if(event.pointerType==='touch'||event.pointerType==='pen')cueSource='touch';},scope);
window.addEventListener('keydown',()=>{cueSource='keyboard';host.dataset.inputMode=cueSource;dock.setInput(cueSource);},{...scope,capture:true});
const inherited=takeMenuHandoff();
let previousButtons=inherited?.buttons??[],inputFocused=document.hasFocus(),lastOption=-Infinity,pauseAt=0;
const wheelBar=createSteerBar();
let driftLatch=0;
const reviewQuery=new URLSearchParams(location.search);
const previewAt=segment?station:import.meta.env.DEV?Number(reviewQuery.get('cityView')):0;
let entry=Number.isFinite(previewAt)?clamp(previewAt,0,L-1):0;clockRace=checkpointRace(entry);
d=entry;x=laneWidth*.5;cityTraffic=new CityTraffic(trafficSeed,entry,trafficContactPose);
let restoredRace=false,lastSavedElapsed=0;
function saveCityRace(){
 if(entry||elapsed<=0||(phase!=='drive'&&(phase!=='paused'||pausedFrom!=='drive'))||clockRace.outcome!=='racing')return;
 const player={d,x,speed,vel,steering,headingError,slip,edgeTime,trafficKick,impact,driveRecovery,
  railSide:contact?.side??0,rearmRemaining:Math.max(0,rearmAt-(phase==='paused'?pauseAt:performance.now()))};
 const clock={next:clockRace.next,deadline:clockRace.deadline,awards:clockRace.awards,won:[...clockRace.won],events:clockRace.events};
 // Throttle attempts even when storage is disabled or full.
 lastSavedElapsed=elapsed;
 saveStageRaceCheckpoint('city',elapsed,{player,clock,trafficSeed,traffic:cityTraffic.snapshot(),
   splits,flowMotion,gearbox,rivalPassCount,overtakes:rivalOvertakes.snapshot()},GAME_VERSION);
}
function restoreCityRace(saved){
 if(!saved||saved.stage!=='city'||entry)return false;
 try{
  const t=saved.elapsed,c=saved.session?.clock,p=saved.session?.player,v=saved.session;
  const finiteKeys=(row,keys)=>!!row&&keys.every(k=>Number.isFinite(row[k]));
  if(!Number.isFinite(t)||t<=0||(!touring&&t>=3600)||!finiteKeys(p,['d','x','speed','vel','steering','headingError','slip','edgeTime','trafficKick','impact','driveRecovery','railSide','rearmRemaining'])||
    p.d<0||p.d>=L||Math.abs(p.x)>24||p.speed<0||p.speed>110||![-1,0,1].includes(p.railSide)||p.rearmRemaining<0||p.rearmRemaining>650||
    !c||!Number.isInteger(c.next)||c.next<0||c.next>=gates.length||p.d>=gates[c.next].at||(c.next>0&&p.d<gates[c.next-1].at-12)||
    !Number.isFinite(c.deadline)||(!touring&&c.deadline<=t)||!Number.isInteger(c.awards)||c.awards<0||c.awards>4||
    !Array.isArray(c.events)||c.events.length!==c.next||!Array.isArray(v.splits)||v.splits.length!==c.next||
    !Array.isArray(c.won)||new Set(c.won).size!==c.won.length||c.won.length*2!==c.awards||c.won.some(id=>id!==rivalStart&&id!==rivalStart+1)||
    c.events.some((e,i)=>!e||e.kind!=='gate'||e.gate!==i+1||!Number.isFinite(e.time)||e.time<=0||e.time>t||
      e.at!==gates[i].at||e.time!==v.splits[i]||(i>0&&e.time<=v.splits[i-1])||![0,2,4].includes(e.bonus)||![1,2,3].includes(e.rank))||
    c.events.reduce((sum,e)=>sum+e.bonus,0)!==c.awards||
    !Number.isInteger(v.trafficSeed)||v.trafficSeed<0||v.trafficSeed>0xffffffff||
    !Number.isInteger(v.rivalPassCount)||v.rivalPassCount<0||
    !finiteKeys(v.flowMotion,Object.keys(createFlowMotion()))||
    !finiteKeys(v.gearbox,Object.keys(createPowertrain()).filter(k=>k!=='gearInitialized'))||
    typeof v.gearbox.gearInitialized!=='boolean'||!Number.isInteger(v.gearbox.gear)||v.gearbox.gear<1||v.gearbox.gear>6||
    !Number.isFinite(v.traffic?.world?.time)||Math.abs(v.traffic.world.time-t)>.12)throw Error('Invalid City race checkpoint');
  // Validate/restore traffic into a new director before mutating the live stage.
  const traffic=new CityTraffic(v.trafficSeed,entry,trafficContactPose);
  traffic.restore(v.traffic);
  trafficSeed=v.trafficSeed;cityTraffic=traffic;elapsed=t;lastSavedElapsed=t;
  ({d,x,speed,vel,steering,headingError,slip,edgeTime,trafficKick,impact,driveRecovery}=p);
  contact=railSpans.find(span=>span.side===p.railSide)??null;
  // Pause time is assigned after the first render; do not advance physics now.
  rearmAt=p.rearmRemaining;
  const flowDefaults=createFlowMotion(),gearDefaults=createPowertrain();
  for(const key of Object.keys(flowDefaults))flowMotion[key]=v.flowMotion[key];
  for(const key of Object.keys(gearDefaults))gearbox[key]=v.gearbox[key];
  clockRace={...checkpointRace(entry),next:c.next,deadline:c.deadline,awards:c.awards,won:new Set(c.won),events:c.events.map(e=>({...e}))};
  splits=v.splits.slice();rivalPassCount=v.rivalPassCount;
  if(Array.isArray(v.overtakes)&&v.overtakes.length<=2&&new Set(v.overtakes.map(r=>r?.[0])).size===v.overtakes.length&&
     v.overtakes.every(r=>Array.isArray(r)&&r.length===2&&[String(rivalStart),String(rivalStart+1)].includes(r[0])&&typeof r[1]==='boolean'))rivalOvertakes.restore(v.overtakes);
  else rivalOvertakes.reset(d,cityRivalOvertakePositions());
  return true;
 }catch(error){forgetRace();console.warn('Discarding invalid City race checkpoint',error);return false;}
}
restoredRace=restoreCityRace(recovery);
checkpointHud.update(clockRace,elapsed,d,entry);
let removeLines;
function showLayers(on){
 if(removeLines){removeLines();removeLines=undefined;}
 if(on){
  // Review outlines cover the whole route even when mobile rendering parks distant cells.
  const parked=(sortedChunks??[]).filter(c=>!c.mesh.parent);
  for(const {mesh} of parked)scene.add(mesh);
  try{removeLines=createReviewLines(scene);}
  finally{for(const {mesh} of parked)mesh.removeFromParent();}
 }
 if(phase==='paused')renderer.render(scene,camera);
}
if(import.meta.env.DEV){
 window.addEventListener('keydown',e=>{if(e.code==='F6'){e.preventDefault();if(!e.repeat)showLayers(!removeLines);}},scope);
 teardown.push(()=>{removeLines?.();});
 if(reviewQuery.get('layers')==='1')showLayers(true);
}
const panelButtons=[raceResult.replay,raceResult.menu],menuNav=new PadMenuNavigation();
let panelChoice=raceResult.replay;
function selectPanel(button,focus=false){
 panelChoice=button;
 for(const b of panelButtons)b.classList.toggle('city-selected',b===button);
 if(focus)button.focus({preventScroll:true});
}
function movePanel(delta){
 const available=panelButtons.filter(b=>b.getClientRects().length&&!b.disabled);
 selectPanel(available[(available.indexOf(panelChoice)+delta+available.length)%available.length],true);
}
for(const b of panelButtons)b.addEventListener('focus',()=>selectPanel(b),scope);
selectPanel(panelChoice);

const pauseOptions=$('preferences');
const swap=$('city-swap'),paint=$('city-paint');
swap.checked=readSwapped();
$('touch').classList.toggle('swapped',swap.checked);
swap.onchange=()=>{clearPhoneInput();saveSwapped(swap.checked);$('touch').classList.toggle('swapped',swap.checked);};
for(const value of CAR_COLORS){const option=document.createElement('option');option.value=value;option.textContent=CAR_PAINT_PRESETS[value].label;paint.append(option);}
paint.value=readCarColor();
if(touring)paint.closest('label').hidden=true;
paint.onchange=()=>{if(isCarColor(paint.value)){saveCarColor(paint.value);car.userData.paintController?.set(paint.value);}};
const tilt=new TiltSteering(events.signal);
const dock=new TripPauseDock(ui,{
 tilt,
 practice:{route:'city',current:()=>entry,jump:(at,full)=>{
  segment=!full;entry=at;
  closePause();start(false);
 }},
 input:()=>cueSource,
 resume:()=>resumeRace(performance.now()),
 restart:()=>{closePause();start(false);},
 exitToMenu:leave,
 swap,
 sound:()=>{muted=!muted;if(volume)volume.gain.setTargetAtTime(muted?0:.2,ac.currentTime,.025);dock.update(true,muted);if(!muted)raceSound?.unlock();},
 music:{mix,level:musicLevel,change:value=>{musicLevel=value;saveStageMusicLevel(value);raceSound?.setLevel(value);}},
 sfx:{level:sfxLevel,change:value=>{sfxLevel=value;saveStageSfxLevel(value);raceSound?.setSfxLevel(value);}},
});
host.addEventListener('pointerdown',event=>{
 if(event.pointerType==='touch'||event.pointerType==='pen'){cueSource='touch';dock.setInput(cueSource);}
},scope);
function closePause(){pauseOptions.hidden=true;dock.collapse();dock.update(false,muted);}
function backPause(now){
 if(!pauseOptions.hidden){pauseOptions.hidden=true;dock.update(true,muted);dock.controlsButton.focus();return;}
 if(dock.back())return;
 resumeRace(now);
}
$('close-settings').onclick=()=>backPause(performance.now());
function menuItems(){return pauseOptions.hidden?dock.focusable():[swap,...(touring?[]:[paint]),$('close-settings')];}
function moveMenu(delta){const items=menuItems(),at=items.indexOf(ui.activeElement);items[at<0?0:(at+delta+items.length)%items.length]?.focus({preventScroll:true});}
function confirmMenu(){const items=menuItems(),item=items.includes(ui.activeElement)?ui.activeElement:items[0];if(item?.matches('button,input[type=checkbox]'))item.click();}
function changeMenuValue(delta){
 const item=ui.activeElement;
 if(item?.matches('input[type=range]')){delta>0?item.stepUp():item.stepDown();item.dispatchEvent(new Event('input'));return true;}
 if(item===paint){paint.selectedIndex=(paint.selectedIndex+delta+paint.length)%paint.length;paint.dispatchEvent(new Event('change'));return true;}
 return false;
}
function pauseRace(now){
 if(!readyToDrive||phase!=='ready'&&phase!=='drive'&&phase!=='arrival')return;
 pausedFrom=phase;phase='paused';syncRacePresentation();
 playStats.pause();
 raceSound?.pauseMenu();pauseAt=now;orbitNeedsNeutral=true;clearPhoneInput();saveCityRace();dock.collapse();dock.update(true,muted);dock.focusResume();
}
function resumeRace(now){
 if(phase!=='paused')return;
 closePause();clearPhoneInput();phase=pausedFrom;syncRacePresentation();
 last=now;renderer.domElement.focus({preventScroll:true});
 if(phase==='ready'){raceSound?.pause();return;}
 const delay=now-pauseAt;rearmAt+=delay;feedbackUntil+=delay;
 if(restoredRace&&phase==='drive'){restoredRace=false;soundStart();}else raceSound?.resume();
 if(volume)volume.gain.setTargetAtTime(muted?0:.2,ac.currentTime,.04);
}
const heldCommands=new Set();
window.addEventListener("keydown",e=>{
 if(!readyToDrive||e.isComposing)return;
 const node=e.composedPath()[0],nativeControl=phase==='paused'&&node?.matches?.('input[type=range],select');
 if(nativeControl&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter',' '].includes(e.key))return;
 // Preserve native range/select repeat, but never send a held command into the next panel.
 if(e.repeat||heldCommands.has(e.code)){if(raceKeyControl(e.code)||['Enter','NumpadEnter','Space','Escape','KeyP'].includes(e.code))e.preventDefault();return;}
 heldCommands.add(e.code);
 if(phase==='ready'&&e.code!=='KeyP')return;
 if(e.code==='Escape'&&(phase==='finish'||phase==='timeout')){e.preventDefault();leave();return;}
 if(e.code==='KeyR'&&(phase==='drive'||phase==='arrival'||phase==='paused'&&pauseOptions.hidden)){
  e.preventDefault();pauseRace(performance.now());dock.requestRestart();return;
 }
 if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(phase==='paused')backPause(performance.now());else pauseRace(performance.now());return;}
 if(phase==='paused'){
  if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();moveMenu(e.key==='ArrowUp'?-1:1);}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();confirmMenu();return;}
  if(pauseOptions.hidden&&!nativeControl){
   if(e.code==='KeyC')dock.focusControls();
   if(e.code==='KeyM')dock.toggleSound();
  }
  return;
 }
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
 if(phase==='finish'||phase==='timeout'){
  if(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'].includes(e.key)){e.preventDefault();movePanel(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1);return;}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();panelChoice.click();return;}
 }
 if(phase==='drive'&&raceKeyControl(e.code)){e.preventDefault();keys.add(e.code);}
},scope);window.addEventListener("keyup",e=>{keys.delete(e.code);heldCommands.delete(e.code);},scope);
const photograph=mountRacePhoto({stage:'城際快線',signal:events.signal,distance:()=>d,
 render:()=>{renderer.render(scene,camera);return renderer.domElement;}});
const views=mountDrivingViews(camera,car,orbit,()=>phase==='ready'||phase==='drive'||phase==='paused',events.signal,ui);
function controls(pad,now){
 const buttons=Array.from(pad?.buttons||[],b=>!!b?.pressed||b?.value>.5),edge=i=>buttons[i]&&!previousButtons[i];
 const ax=Number.isFinite(pad?.axes[0])?pad.axes[0]:0,ay=Number.isFinite(pad?.axes[1])?pad.axes[1]:0;
 const identity=pad?pad.index+':'+pad.id:null,focused=document.hasFocus()&&!document.hidden;
 const capture=()=>menuNav.capture(ax,ay,buttons);
 if(!focused){inputFocused=false;orbitNeedsNeutral=true;return;}
 if(!pad){
  previousButtons=[];menuPadIdentity=null;
  if(cueSource==='gamepad'){
   cueSource=matchMedia('(pointer:coarse)').matches?'touch':'keyboard';
   host.dataset.inputMode=cueSource;dock.setInput(cueSource);
  }
  return;
 }
 if(!inputFocused){inputFocused=true;previousButtons=buttons;menuPadIdentity=identity;capture();return;}
 if(identity!==menuPadIdentity){previousButtons=[];menuNav.capture(0,0,[]);orbitNeedsNeutral=true;menuPadIdentity=identity;}
 const face=pad&&menuFaceButtons(pad),confirm=face&&edge(face.confirm),back=face&&edge(face.back);
 const direction=phase==='drive'||phase==='arrival'?null:menuNav.poll(ax,ay,buttons,now);
 const delta=direction==='up'||direction==='left'?-1:direction?1:0;
 if(phase==='drive'||phase==='arrival')capture();
 if(direction||buttons.some((pressed,i)=>pressed&&!previousButtons[i])){
  cueSource='gamepad';host.dataset.inputMode=cueSource;dock.setInput(cueSource);
 }
 if(pad.mapping==='standard'&&edge(photoButtonIndex(buttons.length)))void photograph();
 if(exitPending()){
  previousButtons=buttons;
  if(back)exitAction('back');
  else if(direction)exitAction(direction);
  else if(confirm)exitAction('confirm');
  return;
 }
 if(edge(PAD_FULLSCREEN_BUTTON)&&phase!=='finish'&&phase!=='timeout'){
  previousButtons=buttons;void toggleFull();return;
 }
 if(edge(9)&&now-lastOption>320){
  capture();lastOption=now;if(phase==='paused'){if(pauseOptions.hidden)resumeRace(now);}else pauseRace(now);
 }else if(phase==='paused'){
  if(delta&&!((direction==='left'||direction==='right')&&changeMenuValue(delta)))moveMenu(delta);
  if(confirm)confirmMenu();else if(back)backPause(now);
 }else if(edge(11)&&phase==='drive'){orbit.reset();}
 else if(phase==='ready'){if(back)leave();}
 else if(phase==='finish'||phase==='timeout'){
  if(delta)movePanel(delta);
  if(back)leave();else if(confirm)panelChoice.click();
 }
 previousButtons=buttons;
}
let touchAxis=0,touchWheelId=null,touchOrigin=0,touchTravel=54,phoneToastTimer;
const phoneControls=$('phoneControls'),touchWheel=$('phoneSteer'),raceActions=phoneControls.querySelector('.race-hud-actions');
const showGrid=mountThrottleStart(gasFace,{tilt,signal:events.signal,audio:()=>ac??primedAudio,launch:()=>start(true),muted:()=>muted,enabled:()=>!portraitReady.matches});
function syncRacePresentation(){
 const current=readyToDrive?(phase==='drive'?'playing':phase):'loading';
 const view=racePhasePresentation(current,pausedFrom==='drive'?'playing':pausedFrom);
 host.dataset.race=phase;host.dataset.racePhase=current;
 if(view.frozen)host.dataset.pausedFrom=pausedFrom;else delete host.dataset.pausedFrom;
 showGrid(view.ready);rotateReady.hidden=!view.ready;
 $('hud').hidden=$('info').hidden=$('timing').hidden=!view.instruments;
 checkpointRoot.hidden=!view.checkpoint;checkpointRoot.toggleAttribute('data-frozen',view.frozen);
 raceActions.hidden=!view.actions;raceActions.inert=view.frozen;phoneControls.hidden=!(view.controls||view.actions);
 freezeControls(controlFaces,view.frozen);
 controlFaces.hidden=!view.controls;controlFaces.inert=!(view.ready||view.controlsInteractive);
 phoneControls.inert=!(view.ready||view.controlsInteractive||view.actions);
}
syncRacePresentation();
let touchPedal=null;
const phonePedal=bindTouchPedals($('phonePedals'),next=>{
 touchPedal=next;
 paintPedalDemand(gasFace,next==='gas'?1:0);paintPedalDemand(brakeFace,next==='brake'?1:0);
 gasFace.classList.toggle('pressed',next==='gas');brakeFace.classList.toggle('pressed',next==='brake');
},()=>phase==='drive',events.signal,tilt,()=>touchWheelId!==null);

function clearPhoneWheel(){const id=touchWheelId;touchWheelId=null;touchAxis=0;paintTouchSteer(strip,0);if(id!==null&&touchWheel.hasPointerCapture(id))touchWheel.releasePointerCapture(id);}
function phoneAxis(e){
 touchAxis=relativeTouchAxis(e.clientX-touchOrigin,touchTravel);
 paintTouchSteer(strip,touchAxis);

}
touchWheel.onpointerdown=e=>{if(tilt.active||phase!=='drive'||touchWheelId!==null)return;e.preventDefault();touchWheelId=e.pointerId;const hit=touchWheel.getBoundingClientRect(),face=strip.getBoundingClientRect();touchOrigin=steeringPressOrigin(e.pointerType,e.clientX,face);touchTravel=travelForWheel(e.pointerType==='touch'?face.width:hit.width);touchWheel.setPointerCapture(e.pointerId);phoneAxis(e);};
touchWheel.onpointermove=e=>{if(e.pointerId===touchWheelId)phoneAxis(e);};
touchWheel.onpointerup=touchWheel.onpointercancel=touchWheel.onlostpointercapture=e=>{if(e.pointerId===touchWheelId)clearPhoneWheel();};
function clearPhoneInput(){phonePedal.clear();clearPhoneWheel();keys.clear();}
$('phonePause').onclick=()=>{pauseRace(performance.now());};
mix.watch(events.signal,()=>immersive.changingDisplay,()=>{
 heldCommands.clear();if(phase!=='ready')pauseRace(performance.now());clearPhoneInput();
});
window.addEventListener('pagehide',saveCityRace,scope);
const phoneFullRun=$('phoneFullRun'),phoneFullNote=$('phoneFullNote');
function reflectFull(){const active=!!document.fullscreenElement;phoneFullRun.setAttribute('aria-pressed',String(active));phoneFullRun.setAttribute('aria-label',active?'離開全螢幕':'全螢幕');}
function fullToast(text){phoneFullNote.textContent=text;phoneFullNote.hidden=false;clearTimeout(phoneToastTimer);phoneToastTimer=setTimeout(()=>phoneFullNote.hidden=true,4000);}
async function toggleFull(){
 const wasActive=immersive.active;
 await immersive.toggle();
 if(!wasActive&&!immersive.active&&!immersive.installed)
  fullToast(immersive.message||'Use the on-screen fullscreen button.');
}
phoneFullRun.onclick=()=>{phoneFullRun.blur();void toggleFull();};
document.addEventListener('fullscreenchange',()=>{reflectFull();resize();},scope);reflectFull();
let preferredPad=null,menuPadIdentity=inherited?.id??null;
if(inherited)menuNav.capture(inherited.x,inherited.y,inherited.buttons);
function drivingPad(){const pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false);
 const eligible=phase==='drive'?pads.filter(p=>p.mapping==='standard'):phase==='finish'||phase==='timeout'?pads.filter(menuFaceButtons):pads;
 const pushed=eligible.find(p=>[0,1,2,6,7,PAD_FULLSCREEN_BUTTON,9,11,12,13,14,15].some(i=>p.buttons[i]?.pressed||p.buttons[i]?.value>.12)||Math.abs(p.axes[0]||0)>.16||Math.abs(p.axes[1]||0)>.55||Math.abs(p.axes[2]||0)>.55||p.buttons[10]?.pressed);
 preferredPad=pushed||eligible.find(p=>p.index===preferredPad?.index)||eligible.find(p=>p.mapping==='standard')||eligible[0];return preferredPad;
}

 window.addEventListener('outrun:back-attempt',()=>{const now=performance.now();if(phase==='drive'||phase==='arrival')pauseRace(now);else if(phase==='paused')backPause(now);else leave();},scope);
 let last;function frame(now){
 passImpactId=undefined;
 // rAF timestamps belong to the browser frame and can predate stage setup.
 // Never feed a negative interval into the exponential camera smoothing.
 const firstFrame=last===undefined,frameMs=firstFrame?0:Math.max(0,now-last);
 last=firstFrame?now:Math.max(last,now);
 if(import.meta.env.DEV&&phase==='drive')window.teaFrames.push([d,frameMs]);
 const dt=Math.min(.085,frameMs/1000);
 const pad=drivingPad(),wasPaused=phase==='paused';if(readyToDrive)controls(pad,now);
 if(closed)return;
 if(phase==='paused'||wasPaused){if(!closed)raf=requestAnimationFrame(frame);return;}
 const {gas,brake,axis,padLeft,padRight}=readCityDrivingInput(touchPedal,hasRaceKey('gas'),hasRaceKey('brake'),touchWheelId===null?null:touchAxis,pad);
 const digital=(hasRaceKey('left')||padLeft?1:0)-(hasRaceKey('right')||padRight?1:0);
 const demand=phase==='drive'?tilt.drive(touchWheelId!==null||!!axis||!!digital,dt,speed,x):null;
 // City track space is left-positive. Keep the HUD in player space, like the other routes.
 const raw=-(demand===null?arcadeAxis(digital>0,digital<0,axis):easyAxisForDemand(demand));
 const target=stepSteerBar(wheelBar,phase==='drive'?raw:0);
 const shown=demand??-raw,effective=demand??-target;
 paintTouchSteer(strip,phase==='drive'?shown:0);
 if(shown!==lastRaw||effective!==lastTarget){
  strip.style.setProperty('--steer',String(shown));strip.style.setProperty('--effective-steer',String(effective));
  strip.classList.toggle('pressed',!!shown);touchWheel.setAttribute('aria-valuenow',String(Math.round(shown*100)));
  lastRaw=shown;lastTarget=effective;
 }
 paintPedalDemand(gasFace,gas);paintPedalDemand(brakeFace,brake);gasFace.classList.toggle('pressed',gas>0);brakeFace.classList.toggle('pressed',brake>0);
 if(touchWheelId===null&&touchPedal===null&&!keys.size&&pad&&(Math.abs(axis)>.16||gas>.12||brake>.12||digital))cueSource='gamepad';
 if(controlFaces.dataset.mode!==cueSource)controlFaces.dataset.mode=cueSource;
 if(host.dataset.inputMode!==cueSource)host.dataset.inputMode=cueSource;
 if(now>feedbackUntil)$('feedback').textContent=driftDir?(driftOver?'甩尾過度':'甩尾　'+Math.round(Math.abs(slip)*180/Math.PI)+'°'):'';
 impact*=Math.exp(-dt*9);
 let upshiftRpm=0;
 if(phase==='drive'){
  if(!segment)playStats.frame(now,d,cueSource,demand!==null&&tilt.status==='ready');
  const frameStartD=d,beginElapsed=elapsed,rivalFrom=cityTraffic.actors.slice(rivalStart).map(r=>r.distance);
  const steps=Math.max(1,Math.ceil(dt/.014)),h=dt/steps;
  for(let n=0;n<steps;n++){
   const oldD=d,oldX=x;
   const k=bend(d),slope=grade(d+1)-grade(d);
   // The driveable apron is asphalt up to the barrier. Only actual rail contact scrubs.
   const gravel=0;
   flowMotion.speed=speed;flowMotion.lateral=x;
   const {gear:previousGear,rpm:previousRpm}=gearbox;
   const {advance,front:grip}=stepEasyArcade(flowMotion,gearbox,raw,gas,brake,h,k,bend(d+speed*.22),slope,gravel);
   if(isHighRevUpshift(previousGear,gearbox.gear,gas>.025,brake>.025,previousRpm))upshiftRpm=Math.max(upshiftRpm,previousRpm);
   trafficKick*=Math.exp(-h*2.9);speed=flowMotion.speed;x=flowMotion.lateral+trafficKick*h;vel=flowMotion.sideSpeed+trafficKick;
   headingError=flowMotion.heading;steering=flowMotion.steering;slip=flowMotion.rotation;
   const nextDir=Math.abs(slip)>.065?Math.sign(slip):0;
   if(!nextDir&&driftDir)endSlide('caught');
   if(nextDir&&!driftDir){driftStartSpeed=speed;driftPeak=Math.abs(slip);}
   if(nextDir)driftPeak=Math.max(driftPeak,Math.abs(slip));
   driftDir=nextDir;
   const span=railSpans[x<0?0:1];strikeRail(span,d,h,now,beginElapsed+(n+1)*h);
   // Riding the concrete through an overloaded bend scrubs the outer tyres.
   if(contact===span && span.side*x>drivableEdge(d,span.side)-1.6){
    const scrub=Math.max(0,Math.abs(k)*speed*speed-grip);
    speed=Math.max(0,speed-h*(.68+.42*scrub));
   }
   x=clamp(x,-drivableEdge(d,-1),drivableEdge(d,1));
   d+=advance*h;advanceRoadUsers(h,oldD,oldX,now);if(contact===span)edgeTime+=h;
  }
  const completed=rivalOvertakes.update(d,cityRivalOvertakePositions());
  rivalPassCount+=completed.length;if(completed.length)car.userData.motion.onRivalPass();
  checkGate(frameStartD,beginElapsed,dt,rivalFrom);
  if(elapsed-lastSavedElapsed>=1)saveCityRace();
 }
 if(phase==='arrival'){
  const moved=stepArrival(arrival,dt);d=L+moved.offset;speed=moved.speed;vel=0;slip*=Math.exp(-4*dt);headingError*=Math.exp(-4*dt);steering*=Math.exp(-5*dt);
  if(moved.stopped)showCityResult(true);
 }
 if(phase==='arrival'||phase==='finish')saluteTime+=dt;
 welcome(d,elapsed+saluteTime);
 curveGuides.update(d);car.userData.motion.advance(phase==='drive'||phase==='arrival'?speed*dt:0,rivieraWheelInput(vel),dt);car.userData.brakeLights.set(phase==='arrival'||(phase==='drive'&&brake>.22));renderTraffic();updateWalkers(d,elapsed);updateAmbientPedestrians(d,elapsed);car.position.fromArray(physicalPos(d,x,grade(d)+.05));car.rotation.set(-Math.atan((grade(d+1)-grade(d))),pose(d)[2]+headingError+slip,rivieraBodyRoll(steering)+impact*.035,'YXZ');
 const chaseActive=(phase==='drive'||phase==='arrival')&&enabled('camera')&&!reducedChaseMotion.matches;
 chaseFeel.begin(d,x);
 if(chaseActive&&speed>39&&Math.abs(orbit.angle)<.025)for(const a of cityTraffic.actors)if(!a.stationary&&!a.finished)chaseFeel.consider(a.id,a.distance,a.lateral);
 const chaseMotion=chaseFeel.step(speed,phase==='drive'?wheelBar.raw:0,dt,chaseActive);
 car.userData.applyChassisMotion(chaseMotion.bodyY,chaseMotion.bodyPitch);
 if(upshiftRpm&&phase==='drive')exhaustEffects.burst(now/1000,upshiftRpm);
 exhaustEffects.update(now/1000,phase==='drive');
 views.prepare();
 if(enabled('camera')){
 const rig=arcadeChase(speed,x,headingError,slip,handset);
 cameraFov=firstFrame||(handset&&phase==='ready')?rig.fov:followArcadeFov(cameraFov,rig.fov,dt);if(Math.abs(camera.fov-cameraFov)>.012){camera.fov=cameraFov;camera.updateProjectionMatrix();}
 poseArcadeChase(rig,d,cityCameraRoad,camera.position,orbitLook,car.position,camera.fov,camera.aspect);
 views.adapt(dt,d,speed,brake,cityCameraRoad,camera.position,orbitLook,handset);
 }else{const eye=new T.Vector3(...physicalPos(d-8.65,x*.89,grade(d-8.65)+3.08+impact*.13));camera.position.copy(eye);orbitLook.fromArray(physicalPos(d+33,x*.53+headingError*10,grade(d+33)+1.55));}
 const lookAxis=pad?.axes[2]??0,canLook=phase==='drive'&&!document.hidden&&document.hasFocus();
 if(!canLook)orbitNeedsNeutral=true;else if(Math.abs(lookAxis)<=.18)orbitNeedsNeutral=false;
 orbit.advance(lookAxis,dt,canLook&&!orbitNeedsNeutral);
 orbit.apply({eye:camera.position,look:orbitLook},car.position);camera.lookAt(orbitLook);
 if(chaseActive&&Math.abs(orbit.angle)<.025){
  const theta=pose(d)[2],focus=chaseFeel.target;chaseRight.set(Math.cos(theta),0,-Math.sin(theta));
  if(focus.active)chaseAnchor.fromArray(physicalPos(focus.distance,focus.lateral,grade(focus.distance)+.77));
  chaseFeel.apply(camera,orbitLook,focus.active?chaseAnchor:null,chaseRight);
 }
 views.frame(dt,speed,chaseMotion,handset,enabled('camera'));
 levelChaseCamera(camera,car,phase==='drive'&&demand!==null?tilt.cameraRoll:0,views.protectTail);
 const aim=new T.Vector3(...pos(d+38,0,grade(d)));sun.target.position.copy(aim);sun.position.copy(aim).add(sunOffset);sky.position.copy(camera.position);visibleCity(d);metro.update(d,elapsed,entry);terminalLine.update(d,elapsed);$('beat').textContent=district(d)[1];
 speedHud.update(speed*3.6,gearbox);
 checkpointHud.update(clockRace,elapsed,d,entry);
 trafficSparks.update(elapsed+saluteTime,sparkOrigin,sparkNormal,sparkTangent,0,speed);
 if(phase==='drive')raceSound?.scene(d<musicCues[0]?0:d<musicCues[1]?1:d<musicCues[2]?2:3);
 brakeLock=phase==='arrival'?brakeSkid(speed,1):phase==='drive'?brakeSkid(speed,brake):0;
 updateTireFeedback(brakeLock);
 // The results still render the celebration, but must not re-arm the voice's idle tone.
 if(raceSound&&phase==='drive'){
  passActors.length=0;
  for(const a of cityTraffic.actors){
   if(a.stationary||a.finished||Math.abs(a.distance-d)>90)continue;
   const rival=a.id>=rivalStart,visual=rival?pacers[a.id-rivalStart]?.rival:pack[a.id]?.g;
   // City authored positive lane points toward screen left; audio is right-positive.
   if(visual?.visible)passActors.push({id:a.id,type:rival?0:a.type,distance:a.distance,lateral:-a.lateral,visible:true,rival,width:rival?2.16:pack[a.id]?.model.width});
  }
  const yaw=headingError+slip;
  raceSound.passBy(elapsed,d,-x,playerProjectedHalfWidth(yaw),passActors,passImpactId);
 }
 if(phase==='arrival')raceSound?.silencePassBy();
 if(phase==='drive'||phase==='arrival')raceSound?.update(speed,gas,gearbox.rpm,gearbox.tractionFactor,slip,phase==='drive',brakeLock,d,phase==='arrival',civicConcrete);
 car.userData.motion.render();
 if(handset){
  const pixelUnit=rivalPlaquePixelUnit(camera.projectionMatrix.elements[5],innerHeight);
  for(const visual of pacers)if(visual?.rival.visible&&visual.tag.visible){
   visual.tag.scale.set(MOBILE_RIVAL_PLATE_WIDTH_PX*pixelUnit,MOBILE_RIVAL_PLATE_HEIGHT_PX*pixelUnit,1);
  }
 }
 renderer.render(scene,camera);resolveFirstRender();if(!closed)raf=requestAnimationFrame(frame);}
await loadingStep(93,'正在準備出發','繪製第一個畫面，準備起跑。');
let renderWidth=0,renderHeight=0;
function resize(){
 const width=Math.max(1,innerWidth),height=Math.max(1,innerHeight);
 if(renderWidth===width&&renderHeight===height)return;
 renderWidth=width;renderHeight=height;
 renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();
 // setSize clears the drawing buffer; the paused loop deliberately skips drawing.
 if(phase==='paused')renderer.render(scene,camera);
}window.addEventListener("resize",resize,scope);resize();if(import.meta.env.DEV)window.cityDrive=()=>({orbit:orbit.angle,chaseFeel:{motion:{...chaseFeel.motion},target:chaseFeel.target},variant,bar:{...wheelBar},modules:[...activeModules],flowCount:densityMarks.filter(s=>s>=425&&s<=680).length,trafficSeed,bendGuides:curveGuides.inspect(),brakeLock,brakeSmoke:wheelSmoke.inspect().particles,tireEffects:wheelSmoke.inspect(),shoulder:{width:civicShoulderWidth(d,-1),concrete:civicConcrete,edge:drivableEdge(d,-1)},handlingProfile:EASY_HANDLING_PROFILE,velocityHeading:headingError,bodyHeading:headingError+slip,slideBlend:flowMotion.slideBlend,checkpoint:{next:clockRace.next,deadline:clockRace.deadline,outcome:clockRace.outcome,awards:clockRace.awards,events:[...clockRace.events],timeout:timeoutEvent},metroCross:terminalLine.centre,traffic:pack.map((t,i)=>{const c=cityTraffic.actors[i];return {id:i,body:t.g.userData.bodyType,d:c.distance,x:c.lateral,speed:c.speed,stationary:!!c.stationary,visible:t.g.visible,opacity:t.g.visible?t.g.children[0].material.opacity:0}}),rivals:cityTraffic.actors.slice(rivalStart).map((c,i)=>({id:c.id,d:c.distance,x:c.lateral,speed:c.speed,modelVariant:pacers[i]?.model.name})),roadContacts:cityTraffic.contacts.slice(),rivalPassCount,trafficSparks:trafficSparks.inspect(),mobileCueCount:mobileTrafficCue?.count??0,wheels:car.userData.motion.inspect(),occupants:car.userData.motion.occupants(),passes:[...cityTraffic.passIds],transfers:[...transfers],fov:camera.fov,nearMix,audioNodes:!!raceSound,audio:raceSound?.state(),exhaust:exhaustEffects.inspect(),gear:gearbox.gear,rpm:gearbox.rpm,traction:gearbox.tractionFactor,phase,d,speed,x,vel,elapsed,edgeTime,splits:[...splits],best,leaderDistance:cityTraffic.actors[rivalStart+1].distance,ghostDistance:cityTraffic.actors[rivalStart].distance,ghostFinish:cityTraffic.finishedRivals.get(rivalStart)??null,curvature:bend(d),steering,slip,driftDir,driftEnds:[...driftEnds],hits:[...hits],impact});if(!closed)raf=requestAnimationFrame(frame);


 // Directed shoulder verification uses the real stage, after a normal launch.
 if(import.meta.env.DEV&&import.meta.env.VITE_SHOULDER_LAB==='1'&&reviewQuery.get('shoulderFixture')==='1'&&entry===1506){
  window.cityCivicShoulderFixture=()=>{
   if(phase!=='drive'||d<1506||d>1530)return false;
   x=-9.14;speed=43;vel=0;headingError=0;slip=0;trafficKick=0;contact=null;
   flowMotion.lateral=x;flowMotion.speed=speed;flowMotion.heading=0;flowMotion.rotation=0;flowMotion.sideSpeed=0;
   return true;
  };
  teardown.push(()=>delete window.cityCivicShoulderFixture);
 }
 teardown.push(()=>{delete window.cityDrive;delete window.teaFrames;delete window.teaAudio;clearTimeout(phoneToastTimer);});
 // Prepare sound and first-use render variants before enabling the pedals.
 await tiresReady;
 if(closed)return;
 prepareSound();
 void raceSound?.preloadMusic();

 await firstRender;
 if(closed)return;
 const launchFX=[scene.getObjectByName('tire-smoke'),scene.getObjectByName('tire-marks'),mobileTrafficCue?.lines].filter(Boolean);
 car.traverse(node=>{if(node.name.startsWith('exhaust-')||node.name==='wheel-roll-blur')launchFX.push(node);});
 for(const p of pacers){if(p?.tag)launchFX.push(p.tag);if(p?.far)launchFX.push(p.far);}
 // Draw the next narrow band behind the loading card on desktop. For the
 // first distant views, compile just one example per shader variant.
 const upcoming=[];
 if(!handset){
  const horizon=entry+CITY_AHEAD_DRAW_RANGE;
  for(const {at,mesh} of cityChunks){
   if(at>=horizon&&at<=horizon+340)launchFX.push(mesh);
  }
  const tower=cityChunks.find(({mesh})=>mesh.isMesh&&mesh.material===faces.get('tower'));
  const board=scene.getObjectByName('approach-bend-guides')?.children[0];
  if(tower)upcoming.push(tower.mesh);
  if(board)upcoming.push(board);
  upcoming.push(quayMesh,metro.cars[0]);
 }
 // The parked hatch includes a plain bonnet and warning lights. Compile
 // their distant materials alongside the standard body before starting.
 const horizonSample=pack[civilianCount];
 horizonSample.g.traverse(node=>launchFX.push(node));
 const warmBank=prepareBank(launchFX);
 function withLaunchFX(run){
  const restore=launchFX.map(node=>[node,node.visible,node.frustumCulled]);
  try{
   horizonSample.fade(trafficHorizon-50);
   warmBank(true);
   for(const node of launchFX){node.visible=true;node.frustumCulled=false;}
   return run();
  }finally{
   horizonSample.fade(cityTraffic.actors[civilianCount].distance-d);
   warmBank(false);
   for(const [node,visible,cull] of restore){node.visible=visible;node.frustumCulled=cull;}
  }
 }
 await withLaunchFX(()=>Promise.all([...launchFX,...upcoming].map(node=>renderer.compileAsync(node,camera,scene))));
 if(!closed&&!handset)for(const program of renderer.info.programs??[])program.getUniforms();
 if(!closed)withLaunchFX(()=>warmImpactSparks(renderer,scene,camera,trafficSparks));

 if(!closed){
  readyToDrive=true;
  if(restoredRace){const now=performance.now();rearmAt+=now;phase='drive';pauseRace(now);}
  else syncRacePresentation();
  loadingFinished();
 }
 }catch(error){close();throw error;}
}
