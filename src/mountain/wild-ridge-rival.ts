import {playerHalf} from '../player-footprint';
import {CanvasTexture,Sprite,SpriteMaterial,Vector3,type Object3D,type PerspectiveCamera} from 'three';
import {createCompetitionRival} from '../arcade-rival';
import {drawRivalPlaque} from '../arcade/rival-plaque';
import {MOBILE_RIVAL_PLATE_WIDTH_PX,MOBILE_RIVAL_PLATE_HEIGHT_PX,rivalPlaquePixelUnit,mobileRivalPlatePlacement,type RaceHudBounds} from '../rival-tag-layout';
import {RivalOvertakes} from '../rival-overtakes';
import {sweptVehicleContact} from '../traffic-impact';
import {wrContactLeavesFace,wrRoadContactCorrection} from './wr-road-contact';
import {targetContact} from './vehicle-contact-motion';
import {integration,bridgeChassis,FINISH,END,fordPassCenters,isFordBoulder,obstacles,point,sample,smooth,stationAtZ,worldYaw} from './canyon-road';

import {chooseMountainLine,newPassingState,type RoadOccupant} from './road-occupancy';
const margin=1.25;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const hazards=obstacles.filter(o=>o.kind!=='raceMarker');

export function wildRidgeRivalLine(s:number,lane=2.8,live=false){
 const road=sample(s);
 let x=lane+.65*Math.sin(s*.007);
 for(const o of hazards){
  if(live&&o.kind==='breakdown')continue;
  const span=o.span*.5+4,distance=o.at-s;
  if(Math.abs(distance)>span+48)continue;
  const left=o.u-o.width*.5-margin,right=o.u+o.width*.5+margin;
  const ford=isFordBoulder(o);
  if(!ford&&(x<left||x>right))continue;
  const edgeLeft=-road.leftHalf+margin,edgeRight=road.rightHalf-margin;
  const target=ford?fordPassCenters(o)[o.u<0?1:0]
   :left>=edgeLeft&&(right>edgeRight||x-left<right-x)?left:right;
  x+=(clamp(target,edgeLeft,edgeRight)-x)*smooth(1-(Math.abs(distance)-span)/48);
 }
 return clamp(x,-road.leftHalf+margin,road.rightHalf-margin);
}

type EncounterSpec={id:string;after:number;lead:number;cap:number;lane:number;initialSpeed?:number};
const encounters:readonly EncounterSpec[]=integration?[
 {id:'wild-ridge-opening',after:0,lead:33,cap:60,lane:2.15},
 {id:'wild-ridge-tea',after:stationAtZ(integration.regions[1].entryZ+140),lead:190,cap:50,lane:-2.8},
 {id:'wild-ridge-ford',after:stationAtZ(integration.regions[2].entryZ+120),lead:192,cap:49,lane:3.1},
 {id:'wild-ridge-cedar',after:stationAtZ(integration.regions[3].entryZ+260),lead:210,cap:53,lane:2.8},
 {id:'wild-ridge-crest',after:stationAtZ(integration.duel.start),lead:216,cap:59,lane:1.65,initialSpeed:225/3.6},
]:[
 {id:'wild-ridge-opening',after:0,lead:22,cap:61,lane:1.65},
 {id:'wild-ridge-cedar',after:stationAtZ(1490),lead:240,cap:49,lane:3.2},
 {id:'wild-ridge-scar',after:stationAtZ(4210),lead:240,cap:50,lane:-2.8},
 {id:'wild-ridge-fields',after:stationAtZ(7100),lead:240,cap:55,lane:2.8},
] as const;
type Racer={index:number;id:string;station:number;speed:number;x:number;previous:number;previousX:number;finishTime:number|null;impactAt:number;contactAt:number;braking:boolean;contactX:number;contactVelocity:number};
type Segment={id:string;from:number;to:number};
type RacerSave=Omit<Racer,'impactAt'|'contactAt'>&{impactAt:number|null;contactAt:number|null};
type RivalSave={elapsed:number;passes:number;nextEncounter:number;actors:RacerSave[];
 lines:[string,ReturnType<typeof newPassingState>][];armed:[string,boolean][]};
const isFiniteNumber=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
export function createWildRidgeRivalMotion(){
 let elapsed=0,passes=0,nextEncounter=0;
 const lines=new Map<string,ReturnType<typeof newPassingState>>();
 const occupants=():RoadOccupant[]=>actors.map(a=>({id:a.id,station:a.station,x:a.x,speed:a.speed,width:2.16,length:4.84,surface:'race'}));
 const actors:Racer[]=[],segments:Segment[]=[],overtakes=new RivalOvertakes();
 const spawn=(index:number,playerStation:number,playerSpeed:number,lead:number=encounters[index].lead)=>{
  const entry=encounters[index],station=playerStation+lead,x=wildRidgeRivalLine(station,entry.lane);
  actors.push({index,id:entry.id,station,speed:entry.initialSpeed??(index===0?16:clamp(playerSpeed*.79,27,entry.cap-9)),x,previous:station,previousX:x,finishTime:null,impactAt:-Infinity,contactAt:-Infinity,braking:false,contactX:0,contactVelocity:0});
  segments.push({id:entry.id,from:station,to:station});
 };
 const reset=(startStation=0)=>{
  lines.clear();elapsed=passes=0;actors.length=segments.length=0;
  let opening=0;
  // A practice grid starts one relevant opponent ahead rather than
  // spawning every skipped encounter on the first frame.
  while(opening+1<encounters.length&&encounters[opening+1].after<=startStation+65)opening++;
  if(!startStation)opening=0;
  nextEncounter=opening+1;
  const lead=startStation?Math.min(90,Math.max(12,(FINISH-startStation)*.65)):encounters[0].lead;
  spawn(opening,startStation,0,lead);
  overtakes.reset(startStation,[{entry:{id:actors[0].id},distance:actors[0].station,finishTime:null}]);
 };
 reset();
 const step=(dt:number,playerStation=0,playerSpeed=0,world?:readonly RoadOccupant[])=>{
  const advance=Math.max(0,Math.min(.2,dt)),begin=elapsed;elapsed+=advance;
  // Every road anchor stages independently beyond the render radius. Keep
  // actual timed progress even when a car is far behind the chase camera.
  while(nextEncounter<encounters.length&&playerStation>=encounters[nextEncounter].after&&playerStation<FINISH-270)
   spawn(nextEncounter++,playerStation,playerSpeed);
  for(const [slot,a] of actors.entries()){
   a.previous=a.station;a.previousX=a.x;
   const ahead=sample(a.station+28),curve=Math.max(Math.abs(sample(a.station).curve),Math.abs(ahead.curve));
   const policy=encounters[a.index];
const pace=policy.id==='wild-ridge-crest'?integration?.duel.pace:undefined;
let cap=ahead.beat==='ford'?40:policy.cap,turning=17;
if(pace?.length){
 const i=pace.findIndex(([z])=>z>=ahead.z);
 const a=pace[Math.max(0,i===-1?pace.length-1:i-1)], b=pace[i===-1?pace.length-1:i];
 const t=b===a?0:smooth((ahead.z-a[0])/(b[0]-a[0]));
 cap=a[1]+(b[1]-a[1])*t;turning=a[2]+(b[2]-a[2])*t;
}
let target=Math.min(cap,Math.sqrt(turning/Math.max(.0001,curve)));
   let choice:{x:number;limit:number}|undefined;
   if(world||lines.has(a.id)){
    let line=lines.get(a.id);if(!line){line=newPassingState();lines.set(a.id,line);}
    const home=wildRidgeRivalLine(a.station,encounters[a.index].lane,true);
    const me:RoadOccupant={id:a.id,station:a.station,x:a.x-a.contactX,speed:a.speed,width:2.16,length:4.84,surface:'race'};
    const next=chooseMountainLine(me,home,target,advance,line,world??[],true);
    target=next.speed;choice=next;
   }
   a.braking=a.speed>target+.4;a.speed+=clamp(target-a.speed,-29*advance,8*advance);
   a.station=Math.min(END,a.station+Math.min(a.speed*advance,choice?.limit??Infinity));
   const settle=Math.exp(-advance/.6),v=a.contactVelocity+a.contactX/.6;
   a.contactX=(a.contactX+v*advance)*settle;
   a.contactVelocity=(a.contactVelocity-v*advance/.6)*settle;
   const current=sample(a.station);
   a.x=clamp((choice?.x??wildRidgeRivalLine(a.station,encounters[a.index].lane))+a.contactX,-current.leftHalf+margin,current.rightHalf-margin);
   if(a.finishTime===null&&a.station>=FINISH)a.finishTime=begin+advance*(FINISH-a.previous)/Math.max(.001,a.station-a.previous);
   const slice=segments[slot];slice.from=a.previous;slice.to=a.station;
  }
  return segments;
 };
 const hitPlayer=(fromS:number,fromX:number,toS:number,toX:number,playerYawOffset=0)=>{
  let first=Infinity,hit:Racer|undefined,contact:ReturnType<typeof sweptVehicleContact>;
  const p0=point(fromS,fromX),p1=point(toS,toX);
  const playerYaw=worldYaw(sample((fromS+toS)*.5).heading+playerYawOffset);
  for(const a of actors){
   if(Math.max(fromS,toS)<a.previous-20||Math.min(fromS,toS)>a.station+20)continue;
   const v0=point(a.previous,a.previousX),v1=point(a.station,a.x);
   const touch=sweptVehicleContact(p0[0]-v0[0],p0[2]-v0[2],p1[0]-v1[0],p1[2]-v1[2],
    playerHalf.x,playerHalf.z,playerYaw,1.08,2.42,worldYaw(sample((a.previous+a.station)*.5).heading));
   if(touch&&wrContactLeavesFace(touch))continue; // already leaving the face
   if(touch&&touch.time<first){first=touch.time;hit=a;contact=touch;}
  }
  if(!hit||!contact)return null;
  // Cooldown limits audiovisual impulses, not physical separation. Preserve the
  // separating face at impact even if this sweep ends beyond the whole car.
  const fresh=elapsed-hit.impactAt>=.8&&elapsed-hit.contactAt>=.11;
  hit.contactAt=elapsed;
  if(fresh)hit.impactAt=elapsed;
  const side=(Math.sign((hit.previousX+(hit.x-hit.previousX)*first)-(fromX+(toX-fromX)*first))||1) as -1|1;
  const target=hit,nx=contact.normalX,nz=contact.normalZ;
  const {safeS,safeX}=wrRoadContactCorrection(toS,toX,p1,contact);
  const strike={kind:'car' as const,side,speed:target.speed,id:target.id,contactKind:contact.kind,playerIsTrailing:fromS<=target.previous,oncoming:false};
  const atS=fromS+(toS-fromS)*first,atX=fromX+(toX-fromX)*first;
  const p=point(atS,atX,.57),rightX=Math.cos(playerYaw),rightZ=-Math.sin(playerYaw);
  const armLength=playerHalf.x*Math.abs(nx*rightX+nz*rightZ)+playerHalf.z*Math.abs(-nx*rightZ+nz*rightX);
  const sparkPoint=[p[0]-nx*armLength,p[1],p[2]-nz*armLength] as const;
  return {strike,fresh,safeS,safeX,sparkPoint,applyTarget(force:number){
   const next=targetContact(strike,force);
   target.speed*=next.speedMultiplier;
   // Bound the deviation so the normal hazard-aware line can safely recover.
   target.contactVelocity=clamp(target.contactVelocity+next.sideVelocity,-5,5);
  }};
 };
 const snapshot=():RivalSave=>({elapsed,passes,nextEncounter,
  actors:actors.map(a=>({...a,impactAt:Number.isFinite(a.impactAt)?a.impactAt:null,contactAt:Number.isFinite(a.contactAt)?a.contactAt:null})),
  lines:Array.from(lines,([id,line])=>[id,{...line}]),armed:overtakes.snapshot()});
 function restore(value:unknown,clockTime:number){
  if(!value||typeof value!=='object')return false;
  const saved=value as RivalSave;
  const ids=new Set<string>();
  if(!isFiniteNumber(saved.elapsed)||Math.abs(saved.elapsed-clockTime)>.15||
   !Number.isInteger(saved.passes)||saved.passes<0||saved.passes>500||
   !Number.isInteger(saved.nextEncounter)||saved.nextEncounter<1||saved.nextEncounter>encounters.length||
   !Array.isArray(saved.actors)||saved.actors.length!==saved.nextEncounter||
   !saved.actors.every((a,i)=>{
    if(!a||a.index!==i||a.id!==encounters[i].id||!isFiniteNumber(a.station)||a.station<0||a.station>END||
     ![a.speed,a.x,a.previous,a.previousX,a.contactX,a.contactVelocity].every(isFiniteNumber)||
     a.speed<0||a.speed>110||typeof a.braking!=='boolean'||
     ![a.finishTime,a.impactAt,a.contactAt].every(v=>v===null||isFiniteNumber(v)))return false;
    ids.add(a.id);return true;
   })||!Array.isArray(saved.lines)||saved.lines.length>ids.size||
   !saved.lines.every(row=>Array.isArray(row)&&ids.has(row[0])&&row[1]&&isFiniteNumber(row[1].x)&&
    (row[1].target===null||isFiniteNumber(row[1].target))&&(row[1].leader===null||typeof row[1].leader==='string'))||
   !Array.isArray(saved.armed)||saved.armed.length>ids.size||
   !saved.armed.every(row=>Array.isArray(row)&&ids.has(row[0])&&typeof row[1]==='boolean'))return false;
  elapsed=saved.elapsed;passes=saved.passes;nextEncounter=saved.nextEncounter;
  actors.length=segments.length=0;lines.clear();
  for(const a of saved.actors){
   actors.push({...a,impactAt:a.impactAt??-Infinity,contactAt:a.contactAt??-Infinity});
   segments.push({id:a.id,from:a.previous,to:a.station});
  }
  for(const [id,line] of saved.lines)lines.set(id,{...line});
  overtakes.restore(saved.armed);
  return true;
 }
 return {reset,step,hitPlayer,occupants,snapshot,restore,actors:()=>actors,launch(openingSpeed:number){if(elapsed===0)actors[0].speed=openingSpeed;},passed(playerStation:number){
  const count=overtakes.update(playerStation,actors.map(a=>({entry:{id:a.id},distance:a.station,finishTime:a.finishTime}))).length;
  passes+=count;return count>0;
 },inspect:()=>({...actors.at(-1)!,passes,active:actors.length>0,seen:actors.map(a=>a.id),actors:actors.map(a=>({...a}))})};
}

export function createWildRidgeRival(scene:Object3D,mobilePlaques=false){
 const motion=createWildRidgeRivalMotion(),anchor=new Vector3();
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=344;drawRivalPlaque(canvas);
 const texture=new CanvasTexture(canvas),material=new SpriteMaterial({map:texture,transparent:true,depthWrite:false,sizeAttenuation:!mobilePlaques,fog:!mobilePlaques});
 const cars=encounters.map((_,i)=>{
  const {model}=createCompetitionRival([0,1,0,2,2][i]??0);
  const tag=new Sprite(material);tag.name='rival identifier';tag.center.set(.5,0);tag.position.y=1.78;
  model.add(tag);scene.add(model);model.visible=false;
  return {model,tag,previous:0};
 });
 return {...motion,reset(startStation=0){motion.reset(startStation);for(const v of cars){v.previous=0;v.model.visible=false;v.model.userData.motion.reset();}},
  inspect(){
   const state=motion.inspect(),{model,tag}=cars[state.index];
   return {...state,visible:model.visible,tagVisible:tag.visible,modelVariant:model.name};
  },
  present(playerStation:number,dt:number,camera:PerspectiveCamera,viewportHeight:number,hud:RaceHudBounds|null){
   const pixelUnit=mobilePlaques?rivalPlaquePixelUnit(camera.projectionMatrix.elements[5],viewportHeight):0;
   if(mobilePlaques&&hud)camera.updateMatrixWorld();
   for(const a of motion.actors()){
    const {station,x,braking,index}=a,gap=station-playerStation,road=sample(station);
    const v=cars[index],{model,tag}=v,wasVisible=model.visible;
    model.visible=gap>-20&&gap<225;tag.visible=gap>8&&gap<158;
    if(mobilePlaques)tag.scale.set(MOBILE_RIVAL_PLATE_WIDTH_PX*pixelUnit,MOBILE_RIVAL_PLATE_HEIGHT_PX*pixelUnit,1);
    else{
     const width=clamp((gap+8)*.025,.23,1.65)*3.69;
     tag.scale.set(width,width*344/512,1);
    }
    if(model.visible){
     model.position.fromArray(point(station,x,.035));model.rotation.set(-Math.atan(road.grade)+bridgeChassis(road.z)[1],worldYaw(road.heading),road.bank,'YXZ');
     if(mobilePlaques&&tag.visible){
      // The first climb puts the rival near the clock on short screens.
      anchor.copy(tag.position).applyQuaternion(model.quaternion).add(model.position).project(camera);
      const placement=mobileRivalPlatePlacement((1+anchor.x)*.5*viewportHeight*camera.aspect,(1-anchor.y)*.5*viewportHeight,hud);
      tag.center.y=placement.downPx/MOBILE_RIVAL_PLATE_HEIGHT_PX;
      tag.visible=placement.visible;
     }
     model.userData.motion.advance(wasVisible?station-v.previous:0,road.curve*45,dt);model.userData.brakeLights.set(braking);
    }
    v.previous=station;
   }
  },dispose(){for(const {model} of cars)model.userData.motion.dispose();}};
}
