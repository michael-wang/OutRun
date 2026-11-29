import * as T from 'three';
import {arcadeRivalPaints,createArcadeRival} from './arcade-rival';
import {distantRoadster} from './city/distant-roadster.mjs';
import {TireEffects,driftTrailIntensity,type TireContact} from './tire-effects';
import type {RivalRace,RaceStanding} from './rival-race';
import type {createTrack} from './track';
import {chaseTargets} from './chase';
import {mobileRivalPlatePlacement,MOBILE_RIVAL_PLATE_HEIGHT_PX,MOBILE_RIVAL_PLATE_WIDTH_PX,type RaceHudBounds} from './rival-tag-layout';

function drawBadge(canvas:HTMLCanvasElement,name:string,rank:number){
 const c=canvas.getContext('2d')!;
 c.clearRect(0,0,canvas.width,canvas.height);
 c.save();
 // A compact plaque above the horizon. Its thin leader reaches DOWN toward
 // the car roof, so the readable block no longer masks the upcoming roadway.
 c.shadowColor='rgba(0,8,17,.82)';c.shadowBlur=12;c.shadowOffsetY=5;
 c.beginPath();c.moveTo(27,21);c.lineTo(473,21);c.lineTo(500,48);
 c.lineTo(488,120);c.lineTo(24,120);c.lineTo(13,104);c.lineTo(18,41);
 c.closePath();
 const bg=c.createLinearGradient(0,22,0,132);
 bg.addColorStop(0,'#263945');bg.addColorStop(.53,'#122633');bg.addColorStop(1,'#0a1722');
 c.fillStyle=bg;c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
 c.strokeStyle='#ffbc66';c.lineWidth=5;c.stroke();
 // The numbering is one meaningful signal: the opponent's current race place.
 c.beginPath();c.moveTo(28,34);c.lineTo(138,34);c.lineTo(128,111);c.lineTo(22,111);
 c.closePath();
 const gold=c.createLinearGradient(24,33,133,113);
 gold.addColorStop(0,'#ffe1a0');gold.addColorStop(.55,'#ffbb57');gold.addColorStop(1,'#d87824');
 c.fillStyle=gold;c.fill();
 c.fillStyle='#121c25';c.textAlign='center';c.textBaseline='middle';
 c.font='italic 900 65px "Arial Black",Arial,sans-serif';
 c.fillText(String(rank).padStart(2,'0'),78,75,106);
 c.textAlign='left';c.fillStyle='#fff5e5';
 c.font='italic 900 67px "Arial Black",Arial,sans-serif';
 c.fillText('RIVAL',154,67,298);
 c.font='italic 800 32px Arial';c.fillStyle='#ffc671';c.fillText(name,158,102,304);
 // A clear outline makes the marker readable against both sunset and mountains.
 c.strokeStyle='rgba(255,215,151,.30)';c.lineWidth=2;
 c.beginPath();c.moveTo(148,108);c.lineTo(468,108);c.stroke();
 // A slender 42px screen-space leader ends just above the target's roof.
 // It is part of this same canvas and adds zero GPU draw calls.
 c.shadowBlur=0;c.strokeStyle='rgba(11,20,27,.93)';c.lineWidth=11;
 c.beginPath();c.moveTo(256,120);c.lineTo(256,302);c.stroke();
 c.strokeStyle='#ffe2a3';c.lineWidth=5;
 c.beginPath();c.moveTo(256,120);c.lineTo(256,302);c.stroke();
 c.beginPath();c.moveTo(241,294);c.lineTo(256,323);c.lineTo(271,294);c.closePath();
 c.fillStyle='#ffbc66';c.fill();c.strokeStyle='#17252e';c.lineWidth=3;c.stroke();
 c.restore();
}
function badge(name:string,rank:number){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=344;
 drawBadge(canvas,name,rank);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return {canvas,material:new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:true,
  sizeAttenuation:false,toneMapped:false,fog:false})};
}
function rivalAnchor(name:string,number:number){
  const root=new T.Group();root.rotation.order='YXZ';
  const plaque=badge(name,number);
  const label=new T.Sprite(plaque.material);label.name='rival-name-tag';
  label.position.y=1.84;label.center.set(.5,0);root.add(label);
  return {root,label,badgeCanvas:plaque.canvas,badgeRank:number};
}
export class RivalView {
  readonly group=new T.Group();
  // The four coastal duels never overlap. Move one roadster between their identity anchors.
  private readonly vehicle=createArcadeRival(arcadeRivalPaints[0]);
  private readonly display=new T.Group();
  private readonly rideBody=new T.Group();
  private readonly distant:T.Group|null;
  private lastDistance=0;
  private lastTime=0;
  private readonly cars;
  private readonly contacts:TireContact[]=[-1,1].map(side=>({name:'rear-wheel-'+side,onRoad:true,gap:0,surface:[0,0,0]}));
  private point=new T.Vector3();
  constructor(private race:RivalRace,scene:T.Scene,smoke:TireEffects,private sample:ReturnType<typeof createTrack>['sample']){
    this.distant=matchMedia('(pointer:coarse)').matches?distantRoadster(this.vehicle.model,this.vehicle.paints):null;
    // Ground the shared coupe in the same banked plane as the former coastal rivals.
    const footprint=new T.CircleGeometry(1,24);
    footprint.rotateX(-Math.PI/2);footprint.scale(1.2,1,2.48);footprint.translate(0,.025,0);
    const shade=new T.MeshBasicMaterial({color:0x120f12,transparent:true,opacity:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    this.rideBody.add(this.vehicle.model);
    this.display.add(this.rideBody,new T.Mesh(footprint,shade));
    if(this.distant){this.distant.visible=false;this.rideBody.add(this.distant);}
    this.group.add(this.display);this.display.visible=false;
    scene.add(this.group);
    this.cars=race.entries.map((entry,i)=>{
      const car=rivalAnchor(entry.name,i+1);car.root.name=entry.id;car.root.visible=false;this.group.add(car.root);
      const effects=new TireEffects(scene,'smoke',smoke);
      effects.setEmitterSeed(i+1);
      return {...car,entry,paint:arcadeRivalPaints[i%2],near:false,markerDropPx:0,markerHiddenForHud:false,effects};
    });
  }
  inspectEffects(){return this.cars.map((car,i)=>({...car.effects.inspect(),skidDemand:this.race.rivals.find(r=>r.entry===car.entry)?.slip??0,speed:this.race.rivals.find(r=>r.entry===car.entry)?.speed??0}));}
  inspectTags(){return this.cars.map((car,i)=>({
    name:car.entry.name,rank:car.badgeRank,
    textureId:(car.label.material as T.SpriteMaterial).map?.uuid,
    visible:car.root.visible&&car.label.visible,
    sizeAttenuation:(car.label.material as T.SpriteMaterial).sizeAttenuation,
    scale:car.label.scale.toArray(),canvasHeight:car.badgeCanvas.height,anchorHeight:car.label.position.y,
    markerDropPx:car.markerDropPx,markerHiddenForHud:car.markerHiddenForHud,
  }));}
  /** Rank changes are checked at the existing 125ms race-HUD cadence.
   * Only repaint textures when a car's actual place changes. */
  updateRanks(standings:readonly RaceStanding[]){
    for(let i=0;i<this.cars.length;i++){
      const car=this.cars[i],entry=car.entry;
      const rank=standings.find(row=>row.id===entry.id)?.rank;
      if(rank===undefined||rank===car.badgeRank)continue;
      drawBadge(car.badgeCanvas,entry.name,rank);
      car.badgeRank=rank;
      const texture=(car.label.material as T.SpriteMaterial).map;
      if(texture)texture.needsUpdate=true;
    }
  }
  reset(){
    this.display.visible=false;this.group.add(this.display);
    this.vehicle.model.userData.motion.reset();
    for(const car of this.cars)car.effects.clear();
  }
  dispose(){this.vehicle.model.userData.motion.dispose();for(const car of this.cars){car.effects.dispose();const mat=car.label.material as T.SpriteMaterial;mat.map?.dispose();mat.dispose();}}
  update(focus:number,time:number,countdown:boolean,observed:number,ready:(d:number)=>boolean,camera:T.PerspectiveCamera,viewportHeight:number,mobileTags=false,hudBounds:RaceHudBounds|null=null){
    const pixelUnit=2*Math.tan(T.MathUtils.degToRad(camera.fov)*.5)/Math.max(1,viewportHeight);
    const tagWidth=(mobileTags?MOBILE_RIVAL_PLATE_WIDTH_PX:128)*pixelUnit;
    const tagHeight=(mobileTags?MOBILE_RIVAL_PLATE_HEIGHT_PX:86)*pixelUnit;
    if(mobileTags)camera.updateMatrixWorld();
    this.cars.forEach(car=>{
      const i=this.race.rivals.findIndex(r=>r.entry===car.entry),r=this.race.rivals[i],root=car.root;
      if(!r){if(root.visible)car.effects.clear(time);root.visible=false;return;}
      const dist=Math.abs(r.distance-focus);
      const visible=dist<720&&ready(r.distance)&&(r.finishTime===null||this.race.time-r.finishTime<8);
      if(!visible){if(root.visible)car.effects.clear(time);root.visible=false;return;}
      root.visible=true;
      if(this.display.parent!==root){
        root.add(this.display);
        this.vehicle.setPaint(car.paint);
        this.vehicle.model.userData.motion.reset();
        this.lastDistance=r.distance;this.lastTime=time;
      }
      this.display.visible=true;
      if(this.distant){
        if(dist>54)this.distant.visible=true;else if(dist<47)this.distant.visible=false;
        this.vehicle.model.visible=!this.distant.visible;
      }
      if(this.vehicle.model.visible){
        this.vehicle.model.userData.motion.advance(Math.max(0,r.distance-this.lastDistance),r.driftYaw*.72,Math.min(.085,Math.max(0,time-this.lastTime)));
      }
      this.lastDistance=r.distance;this.lastTime=time;
      this.vehicle.model.userData.brakeLights.set(r.braking);
      const p=this.sample(r.distance);root.position.copy(p.position).addScaledVector(p.right,r.lateral);root.position.y+=.04;
      root.rotation.set(-Math.asin(p.tangent.y),-p.roadHeading-r.driftYaw-Math.atan2(r.lateralRate+r.impulse,Math.max(8,r.speed)),Math.atan(-p.right.y));
      const surface=this.surfaceRide?.(r.distance,r.lateral,r.speed);
      this.rideBody.position.y=surface?.heave??0;
      this.rideBody.rotation.x=surface?.pitch??0;
      // The Sprite material disables perspective size attenuation; off-screen tags
      // are naturally frustum-culled and road geometry may occlude them.
      car.label.visible=observed!==i&&r.distance>=focus-2&&dist<155;
      car.label.scale.set(tagWidth,tagHeight,1);
      car.label.position.y=1.84;car.label.center.set(.5,0);
      car.markerDropPx=0;car.markerHiddenForHud=false;
      if(mobileTags&&hudBounds&&car.label.visible){
        // Sprite sizeAttenuation=false keeps the badge height in screen pixels.
        const anchor=this.point.copy(root.position);anchor.y+=1.84;anchor.project(camera);
        const screenX=(anchor.x+1)*.5*viewportHeight*camera.aspect;
        const screenY=(1-anchor.y)*.5*viewportHeight;
        const placement=mobileRivalPlatePlacement(screenX,screenY,hudBounds);
        car.markerDropPx=placement.downPx;car.markerHiddenForHud=!placement.visible;
        if(!placement.visible)car.label.visible=false;
        else if(placement.downPx>0){
          // Adjust sprite center in screen space: its real 3D depth stays anchored
          // above the car, so terrain never clips a HUD-avoidance adjustment.
          car.label.center.y=placement.downPx/MOBILE_RIVAL_PLATE_HEIGHT_PX;
        }
      }
      const driftTrail=driftTrailIntensity(r.driftYaw);
      if(dist<240){
        car.near=true;
        root.updateMatrixWorld();
        this.contacts.forEach((contact,j)=>{this.point.set(j?1:-1,0,-1.45).applyMatrix4(root.matrixWorld).toArray(contact.surface!);});
        const launchBurn=countdown?.50:
          this.race.time<4&&r.speed<7&&r.gearbox.driveForce>2
           ?.45*(1-r.speed/7):0;
        car.effects.update(time,r.speed,dist<125||driftTrail>0?r.slip:0,this.contacts,1,dist<125?launchBurn:0,driftTrail);
      }else if(car.near){car.effects.clear(time);car.near=false;}
    });
  }
  surfaceRide?:(distance:number,lateral:number,speed:number)=>{heave:number;pitch:number};
  chase(index:number,camera:T.PerspectiveCamera){
    const r=this.race.rivals[index],p=this.sample(r.distance);
    const position=this.point.copy(p.position).addScaledVector(p.right,r.lateral);
    const target=chaseTargets(position,p.roadHeading,camera.aspect,p.tangent.y/Math.hypot(p.tangent.x,p.tangent.z));
    camera.position.copy(target.eye);camera.lookAt(target.look);
  }
}
