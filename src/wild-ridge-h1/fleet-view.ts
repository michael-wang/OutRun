import * as T from 'three';
import {createCompetitionRival} from '../arcade-rival';
import {drawRivalPlaque} from '../arcade/rival-plaque';
import {MOBILE_RIVAL_PLATE_WIDTH_PX,MOBILE_RIVAL_PLATE_HEIGHT_PX,rivalPlaquePixelUnit,mobileRivalPlatePlacement,type RaceHudBounds} from '../rival-tag-layout';
import {MobileTrafficCue} from '../mobile-traffic-cue';
import {trafficModel,restoreBike,poseBikeCrash,cyclingRigs,cueTraffic,setTrafficOpacity} from '../mountain/mountain-fleet';
import {cyclistCrashFlight} from '../mountain/wild-ridge-cyclist';
import {point,sample,width} from './route';
import {driverYaw,newDriver,roster,type Driver,type Fleet} from './traffic';

function fall(car:T.Group,a:Driver,time:number){
 const crash=a.crash!,age=time-crash.time;
 const flight=cyclistCrashFlight(age,crash.speed,crash.closing);
 const s=a.s+flight.forward,limit=width(s)-.45;
 const rider=point(s,T.MathUtils.clamp(a.x+crash.push*flight.side,-limit,limit));
 const bike=point(a.s+.95*T.MathUtils.smoothstep(age,0,.85),a.x+crash.push*.87*T.MathUtils.smoothstep(age,0,.75),
  .05+.26*Math.sin(Math.PI*T.MathUtils.smoothstep(age,0,.69)));
 const p=sample(a.s);
 poseBikeCrash(car,age,-crash.push,Math.PI-p.h,p.g,rider.toArray(),bike.toArray(),flight.height);
}

// One bounded set of actors for this authored route, reused on every restart.
// Only simulate a dispatched group. Only draw cars in the local sight window.
export function fleetView(scene:T.Scene,phone:boolean){
 const cue=phone?new MobileTrafficCue(scene):undefined;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=344;drawRivalPlaque(canvas);
 const map=new T.CanvasTexture(canvas),label=new T.SpriteMaterial({map,transparent:true,depthWrite:false,sizeAttenuation:!phone,fog:!phone});
 const anchor=new T.Vector3();
 const contact=new T.CircleGeometry(1,18);
 const list=roster.map(([,,,paint],i)=>{
  const a=newDriver(i);
  const car=a.rival?createCompetitionRival(paint).model:trafficModel(a.kind,paint);
  const tag=a.rival?new T.Sprite(label):undefined;
  if(tag){
   tag.center.set(.5,0);tag.position.y=1.77;car.add(tag);
  }
  const shade=new T.Mesh(contact,new T.MeshBasicMaterial({color:0x0d1c24,transparent:true,opacity:.54,depthWrite:false,side:T.DoubleSide}));
  shade.scale.set(a.halfX*1.1,a.halfZ*1.06,1);
  scene.add(car,shade);car.visible=shade.visible=false;
  return {car,tag,shade};
 });
 function reset(){
  for(const {car,shade,tag} of list){
   car.visible=shade.visible=false;
   if(tag)car.userData.motion.reset();else restoreBike(car);
  }
  cue?.clear();
 }
 function present(fleet:Fleet,s:number,time:number,dt:number,camera:T.PerspectiveCamera,hud:RaceHudBounds|null){
  for(const item of list)item.car.visible=item.shade.visible=false;
  cue?.begin();
  if(phone)camera.updateMatrixWorld();
  for(const a of fleet.cars){
   const gap=a.s-s,range=Math.abs(gap);
   if(range>475)continue;
   const {car,tag,shade}=list[a.id],p=sample(a.s);
   const fade=1-T.MathUtils.smoothstep(range,350,475);
   car.visible=true;point(a.s,a.x,.035,car.position);
   if(a.crash){fall(car,a,time);continue;}
   car.rotation.set(-Math.atan(p.g*a.dir),(a.dir===1?Math.PI:0)-p.h-driverYaw(a),-a.dir*Math.atan(p.bank),'YXZ');
   shade.visible=true;shade.position.copy(car.position);shade.material.opacity=.54*fade;
   shade.quaternion.copy(car.quaternion);shade.rotateX(-Math.PI/2);
   if(tag){
    car.userData.motion.advance(a.speed*dt,p.k*45,dt);
    car.userData.brakeLights.set(a.braking);
    tag.visible=gap>8&&gap<158;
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
    const rig=cyclingRigs.get(car);
    if(rig)rig.apply(a.s-roster[a.id][0],a.speed,-p.k,p.g,fade);
    else setTrafficOpacity(car,fade);
    cueTraffic(cue,car,a.kind,gap,fade);
   }
  }
  cue?.finish();
 }
 return {present,reset,dispose(){
  for(const {tag,car} of list)if(tag)car.userData.motion.dispose();
  map.dispose();label.dispose();cue?.dispose();
 }};
}
