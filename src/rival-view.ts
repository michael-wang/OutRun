import * as T from 'three';
import {createCompetitionRival,rivalBodyFade} from './arcade-rival';
import {distantRoadster} from './city/distant-roadster.mjs';
import {TireEffects,driftTrailIntensity,type TireContact} from './tire-effects';
import type {RivalRace,RaceStanding} from './rival-race';
import type {createTrack} from './track';
import {chaseTargets} from './chase';
import {mobileRivalPlatePlacement,rivalPlateOpacity,MOBILE_RIVAL_PLATE_HEIGHT_PX,MOBILE_RIVAL_PLATE_WIDTH_PX,type RaceHudBounds} from './rival-tag-layout';

import {drawRivalPlaque} from './arcade/rival-plaque';

function badge(name:string,rank:number){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=344;
 drawRivalPlaque(canvas,name,rank);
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
  // The four coastal duels do not overlap. One display swaps the shared roster.
  private readonly variants=[0,1,2].map(slot=>{
    const vehicle=createCompetitionRival(slot);
    const distant=matchMedia('(pointer:coarse)').matches?distantRoadster(vehicle.model,vehicle.paints):null;
    return {vehicle,distant,fade:rivalBodyFade(vehicle.model,distant)};
  });
  private slot=0;
  private get vehicle(){return this.variants[this.slot].vehicle;}
  private get distant(){return this.variants[this.slot].distant;}
  private readonly display=new T.Group();
  private readonly rideBody=new T.Group();
  private readonly shade=new T.MeshBasicMaterial({color:0x120f12,transparent:true,opacity:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  private revealedAt=0;
  private lastDistance=0;
  private lastTime=0;
  private readonly cars;
  private readonly contacts:TireContact[]=[-1,1].map(side=>({name:'rear-wheel-'+side,onRoad:true,gap:0,surface:[0,0,0],normal:[0,1,0]}));
  private point=new T.Vector3();
  private tireNormal=new T.Vector3();
  constructor(private race:RivalRace,scene:T.Scene,smoke:TireEffects,private sample:ReturnType<typeof createTrack>['sample']){
    // Ground the shared coupe in the same banked plane as the former coastal rivals.
    const footprint=new T.CircleGeometry(1,24);
    footprint.rotateX(-Math.PI/2);footprint.scale(1.2,1,2.48);footprint.translate(0,.025,0);
    for(const {vehicle,distant} of this.variants){this.rideBody.add(vehicle.model);if(distant){distant.visible=false;this.rideBody.add(distant);}}
    this.selectVariant(0);
    this.display.add(this.rideBody,new T.Mesh(footprint,this.shade));
    this.group.add(this.display);this.display.visible=false;
    scene.add(this.group);
    this.cars=race.entries.map((entry,i)=>{
      const car=rivalAnchor(entry.name,i+1);car.root.name=entry.id;car.root.visible=false;this.group.add(car.root);
      const effects=new TireEffects(scene,'smoke',smoke);
      effects.setEmitterSeed(i+1);
      return {...car,entry,slot:i%this.variants.length,near:false,markerDropPx:0,markerHiddenForHud:false,effects};
    });
  }
  private selectVariant(slot:number){
    this.slot=slot;
    this.variants.forEach(({vehicle,distant},i)=>{vehicle.model.visible=slot===i;if(distant)distant.visible=false;});
  }
  inspectEffects(){return this.cars.map((car,i)=>({...car.effects.inspect(),skidDemand:this.race.rivals.find(r=>r.entry===car.entry)?.slip??0,speed:this.race.rivals.find(r=>r.entry===car.entry)?.speed??0}));}
  inspectTags(){return this.cars.map((car,i)=>({
    name:car.entry.name,rank:car.badgeRank,modelVariant:this.variants[car.slot].vehicle.model.name,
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
      drawRivalPlaque(car.badgeCanvas,entry.name,rank);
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
  dispose(){for(const {vehicle} of this.variants)vehicle.model.userData.motion.dispose();for(const car of this.cars){car.effects.dispose();const mat=car.label.material as T.SpriteMaterial;mat.map?.dispose();mat.dispose();}}
  update(focus:number,time:number,countdown:boolean,observed:number,ready:(d:number)=>boolean,camera:T.PerspectiveCamera,viewportHeight:number,mobileTags=false,hudBounds:RaceHudBounds|null=null){
    const pixelUnit=2*Math.tan(T.MathUtils.degToRad(camera.fov)*.5)/Math.max(1,viewportHeight);
    const tagWidth=(mobileTags?MOBILE_RIVAL_PLATE_WIDTH_PX:128)*pixelUnit;
    const tagHeight=(mobileTags?MOBILE_RIVAL_PLATE_HEIGHT_PX:86)*pixelUnit;
    if(mobileTags)camera.updateMatrixWorld();
    this.cars.forEach(car=>{
      const i=this.race.rivals.findIndex(r=>r.entry===car.entry),r=this.race.rivals[i],root=car.root;
      if(!r){if(root.visible)car.effects.clear(time);root.visible=false;return;}
      const gap=r.distance-focus,dist=Math.abs(gap);
      const finishedFor=r.finishTime===null?0:this.race.time-r.finishTime;
      const visible=dist<720&&ready(r.distance)&&finishedFor<8;
      if(!visible){if(root.visible)car.effects.clear(time);root.visible=false;return;}
      if(!root.visible||this.display.parent!==root)this.revealedAt=time;
      root.visible=true;
      if(this.display.parent!==root){
        root.add(this.display);
        this.selectVariant(car.slot);
        this.vehicle.model.userData.motion.reset();
        this.lastDistance=r.distance;this.lastTime=time;
      }
      this.display.visible=true;
      // Later duels enter at +225 m. The grid, a nearby resume and a
      // spectator's own car must be solid from the very first frame.
      const sm=T.MathUtils.smoothstep;
      const reveal=Math.max(sm(time-this.revealedAt,0,.42),1-sm(gap,155,210));
      const opacity=reveal*sm(gap,-135,-100)*(1-sm(gap,620,720))*(1-sm(finishedFor,7.5,8));
      this.variants[car.slot].fade(opacity);
      this.shade.opacity=.32*opacity;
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
      car.label.material.opacity=opacity*rivalPlateOpacity(gap,-2,155);
      car.label.visible=observed!==i&&car.label.material.opacity>0;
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
        this.tireNormal.crossVectors(p.tangent,p.right).normalize();
        this.contacts.forEach((contact,j)=>{this.point.set(j?1:-1,0,-1.45).applyMatrix4(root.matrixWorld).toArray(contact.surface!);this.tireNormal.toArray(contact.normal!);});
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
