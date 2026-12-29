import * as T from 'three';
import {falcon} from '../homeward/falcon';
import {drawRivalPlaque} from '../arcade/rival-plaque';
import {MOBILE_RIVAL_PLATE_WIDTH_PX,MOBILE_RIVAL_PLATE_HEIGHT_PX,rivalPlaquePixelUnit,rivalPlateOpacity,mobileRivalPlatePlacement,type RaceHudBounds} from '../rival-tag-layout';
import {MobileTrafficCue} from '../mobile-traffic-cue';
import {trafficModel,restoreBike,poseBikeCrash,cyclingRigs,cueTraffic,setTrafficOpacity} from './mountain-fleet';
import {cyclistCrashFlight} from '../arcade/cyclist';
import {cabinFleet} from './ridge-cabin';
import {tailMist,tailSocket} from './tail-mist';
import {skipHiddenRig} from './sight';
import {point,sample,width} from './route';
import {driverYaw,newDriver,dispatchAt,roster,type Driver,type Fleet} from './traffic';
import {fogLamps,sockets} from './fog-lamps';

function fall(car:T.Group,a:Driver,time:number){
 const crash=a.crash!,age=time-crash.time;
 const flight=cyclistCrashFlight(age,crash.speed,crash.closing);
 const s=a.s+a.dir*flight.forward,limit=width(s)-.45;
 const rider=point(s,T.MathUtils.clamp(a.x+crash.push*flight.side,-limit,limit));
 const bike=point(a.s+a.dir*.95*T.MathUtils.smoothstep(age,0,.85),a.x+crash.push*.87*T.MathUtils.smoothstep(age,0,.75),
  .05+.26*Math.sin(Math.PI*T.MathUtils.smoothstep(age,0,.69)));
 const p=sample(a.s);
 poseBikeCrash(car,age,-a.dir*crash.push,(a.dir===1?Math.PI:0)-p.h,a.dir*p.g,rider.toArray(),bike.toArray(),flight.height);
}

function ridgeFalcon(paint:number){
 const gt=falcon(),materials=new Set<T.Material>();
 gt.finish(paint%2?'red':'silver');
 gt.root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  if(!o.material.transparent)o.material.alphaHash=true;
  materials.add(o.material);
 });
 // The GT points down local -Z. Mountain traffic points down local +Z.
 gt.root.rotation.y=Math.PI;
 const car=new T.Group();car.add(gt.root);
 return {car,update(a:Driver,fade:number){
  gt.roll(a.s,a.braking);
  for(const m of materials)m.opacity=(m.transparent?.57:1)*fade;
 }};
}

// One bounded set of actors for this authored route, reused on every restart.
// Only simulate a dispatched group. Only draw cars in the local sight window.
export function fleetView(scene:T.Scene,phone:boolean,player:T.Group){
 const lamps=fogLamps(scene,player,roster.length+1);
 const cabins=cabinFleet(),tails=tailMist(scene,roster.length);
 const rears=roster.map(([,kind,,paint])=>tailSocket(kind,paint));
 const fronts=roster.map(([,kind,,paint])=>sockets(kind,paint));
 const cue=phone?new MobileTrafficCue(scene):undefined;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=344;drawRivalPlaque(canvas);
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;
 const anchor=new T.Vector3();
 const contact=new T.CircleGeometry(1,18);
 const list=roster.map(([,,,paint],i)=>{
  const a=newDriver(i);
  const gt=a.rival?ridgeFalcon(paint):undefined;
  const model=gt??(a.kind==='bus'||a.kind==='car'
   ?cabins(a.kind==='bus',paint,a.dir)
   :{car:trafficModel(a.kind,paint)});
  const {car}=model;
  if(phone)skipHiddenRig(car);
  if(gt){
   const tag=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,sizeAttenuation:!phone,fog:!phone}));
   tag.center.set(.5,0);tag.position.y=1.57;car.add(tag);
   car.visible=false;scene.add(car);
   return {car,tag,gt,shade:undefined};
  }
  const fadeCabin='fade' in model?model.fade:undefined;
  const shade=new T.Mesh(contact,new T.MeshBasicMaterial({color:0x0d1c24,transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide}));
  shade.scale.set(a.halfX*1.1,a.halfZ*1.06,1);
  scene.add(car,shade);car.visible=shade.visible=false;
  return {car,tag:undefined,shade,gt:undefined,fadeCabin};
 });
 function reset(){
  lamps.reset();tails.reset();
  for(const {car,shade} of list){
   car.visible=false;
   if(shade){shade.visible=false;restoreBike(car);}
  }
  cue?.clear();
 }
 function present(fleet:Fleet,s:number,time:number,camera:T.PerspectiveCamera,hud:RaceHudBounds|null,x=0,yaw=0){
  lamps.begin(s,x,yaw,camera);
  tails.begin(s);
  for(const {car,shade} of list){car.visible=false;if(shade)shade.visible=false;}
  cue?.begin();
  if(phone)camera.updateMatrixWorld();
  for(const a of fleet.cars){
   const gap=a.s-s,range=Math.abs(gap);
   if(range>475)continue;
   const {car,tag,shade,gt,fadeCabin}=list[a.id],p=sample(a.s);
   const fade=1-T.MathUtils.smoothstep(range,350,475);
   car.visible=true;point(a.s,a.x,.035,car.position);
   if(a.crash){fall(car,a,time);continue;}
   const heading=driverYaw(a);
   car.rotation.set(-Math.atan(p.g*a.dir),(a.dir===1?Math.PI:0)-p.h-heading,-a.dir*Math.atan(p.bank),'YXZ');
   lamps.add(car,fronts[a.id],a.s,a.x,a.dir,heading,camera,fade);
   tails.add(car,rears[a.id],a.s,camera,fade,a.braking);
   if(gt){
    gt.update(a,fade);
    tag.material.opacity=rivalPlateOpacity(gap,8,158);
    tag.visible=tag.material.opacity>0;
    if(phone&&tag.visible){
     const unit=rivalPlaquePixelUnit(camera.projectionMatrix.elements[5],innerHeight);
     tag.scale.set(MOBILE_RIVAL_PLATE_WIDTH_PX*unit,MOBILE_RIVAL_PLATE_HEIGHT_PX*unit,1);
     anchor.copy(tag.position).applyQuaternion(car.quaternion).add(car.position).project(camera);
     const pos=mobileRivalPlatePlacement((1+anchor.x)*.5*innerWidth,(1-anchor.y)*.5*innerHeight,hud);
     tag.center.y=pos.downPx/MOBILE_RIVAL_PLATE_HEIGHT_PX;tag.visible=pos.visible;
    }else{
     const w=T.MathUtils.clamp((gap+8)*.025,.23,1.65)*3.69;
     tag.scale.set(w,w*344/512,1);
    }
   }else{
    shade.visible=true;shade.position.copy(car.position);shade.material.opacity=.54*fade;
    shade.quaternion.copy(car.quaternion);shade.rotateX(-Math.PI/2);
    const rig=cyclingRigs.get(car);
    if(rig)rig.apply((a.s-dispatchAt(a.id,fleet.legacy))*a.dir,a.speed,-p.k*a.dir,p.g*a.dir,fade);
    else if(fadeCabin)fadeCabin(fade);
    else setTrafficOpacity(car,fade);
    cueTraffic(cue,car,a.kind,gap,fade);
   }
  }
  cue?.finish();
  lamps.finish();tails.finish();
 }
 return {present,reset,dispose(){
  lamps.reset();map.dispose();cue?.dispose();
  for(const {tag} of list)tag?.material.dispose();
 }};
}
