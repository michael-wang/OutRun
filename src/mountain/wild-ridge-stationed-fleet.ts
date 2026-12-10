import {BoxGeometry,Group,Mesh,MeshBasicMaterial,Scene} from 'three';
import type {WildRidgeIncident} from './wild-ridge-incidents';
import parking from '../../content/stages/mountain/civilian-parking.json' with {type:'json'};
import {fleetLamps,fleetModels} from '../arcade/civilian-fleet';
import {civilianCar} from '../city/civilian-cars.mjs';
import {integration,map,obstacles,point,sample,stationAtZ,wideRoad,worldYaw} from './canyon-road';

export function wildRidgeStationedRoster(){
 const bays=(integration?[]:parking).flatMap(bay=>bay.vehicles.map(car=>{
  const at=stationAtZ(bay.startZ)+car.fromStart;
  const u=bay.side*(map.edge+wideRoad(sample(at).z)+4.18);
  return {at,u,lift:-.025-.034*4.18,slot:car.slot,width:undefined,broken:false,name:bay.name,id:null};
 }));
 const incidents=obstacles.filter(o=>o.kind==='breakdown').map((o,i)=>({
  at:o.at,u:o.u,lift:0,slot:i===0?4:2,width:o.width,broken:true,name:'Breakdown '+o.z,id:o.z,
 }));
 return [...bays,...incidents];
}

export function addWildRidgeStationedFleet(scene:Scene){
 const fleet=new Group();fleet.name='Wild Ridge | canonical stationed civilians';scene.add(fleet);
 const bulb=new BoxGeometry(),amber=new MeshBasicMaterial({color:0xffaa27});
 const placements=wildRidgeStationedRoster().map(entry=>{
  const spec=fleetModels[entry.slot];
  const car=civilianCar(spec.name,spec.colour);
  car.name=(entry.broken?'Disabled ':'Parked ')+spec.name+' | '+entry.name;
  car.position.set(...point(entry.at,entry.u,entry.lift+.01));
  const p=sample(entry.at);
  car.rotation.set(-Math.atan(p.grade),worldYaw(p.heading),p.bank,'YXZ');
  if(entry.width!==undefined)car.scale.x=entry.width/spec.width;
  const hazard=new Group();
  if(entry.broken)for(const lamp of fleetLamps[entry.slot])for(const side of [-1,1]){
   const lens=new Mesh(bulb,amber);
   lens.scale.set(lamp.w*.44,lamp.h*.72,.036);
   lens.position.set(side*(lamp.x+lamp.w*.27),lamp.y,lamp.z+Math.sign(lamp.z)*.024);
   hazard.add(lens);
  }
  if(entry.broken)car.add(hazard);
  car.visible=false;fleet.add(car);
  return {...entry,car,hazard};
 });
 return (playerAt:number,elapsed:number,incidents:readonly WildRidgeIncident[]=[])=>{
  for(const entry of placements){
   const pose=entry.broken?incidents.find(i=>i.id===entry.id):undefined;
   const station=pose?.station??entry.at;
   entry.car.visible=station-playerAt<340&&station-playerAt> -45;
   if(entry.broken&&entry.car.visible){
    const road=sample(station);
    entry.car.position.set(...point(station,pose?.lateral??entry.u,entry.lift+.01));
    entry.car.rotation.set(-Math.atan(road.grade),worldYaw(road.heading+(pose?.yaw??0)),road.bank,'YXZ');
   }
   if(entry.broken)entry.hazard.visible=entry.car.visible&&elapsed%1.15<.57;
  }
 };
}
