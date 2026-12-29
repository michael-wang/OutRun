import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fleetSlot,fleetModels} from '../arcade/civilian-fleet';
import {civilianGeometry,civilianMaterial} from '../city/civilian-cars.mjs';
import {localBus} from '../homeward/day-bodies';
import {busWindows} from '../homeward/bus-cabin';
import {cabinGlass} from '../homeward/haiching';
import {destination,line,plate} from '../homeward/day-signs';
import {VEHICLE} from './fleet-dimensions';

// Same printed UV tiles as the coastal body, including its white swatch.
// Keep route 12 and both destinations. No opaque poster across the glass.
function ridgeSigns(dir:number){
 const page=document.createElement('canvas');page.width=1024;page.height=256;
 const c=page.getContext('2d')!;
 c.fillStyle='white';c.fillRect(0,0,1024,256);
 c.textAlign='center';c.textBaseline='middle';
 function tile([x,y,w,h]:number[],label:string,back:string,ink:string,size:number){
  c.fillStyle=back;c.fillRect(x,y,w,h);
  c.font='bold '+size+'px system-ui';c.fillStyle=ink;
  c.fillText(label,x+w/2,y+h/2,w-8);
 }
 tile(destination(0),dir>0?'12  向陽茶廠':'12  果園','#081b22','#ffd161',31);
 tile(line,'野 脊 客 運','#ffefc5','#0c5258',36);
 tile(plate(0),'12-12','#ffc75d','#1c323c',23);
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;
 return map;
}

export function coachBody(){
 // Rotate from Homeward's nose -Z to the ridge's nose +Z.
 const transform=(g:T.BufferGeometry)=>g.rotateY(Math.PI).scale(VEHICLE.bus.width/2.49,1,VEHICLE.bus.length/10.40);
 return {shell:transform(localBus(0)),windows:transform(busWindows())};
}
export function saloonBody(paint:number){
 const model=fleetModels[fleetSlot(paint)],parts:T.BufferGeometry[]=[];
 const shell:T.BufferGeometry=civilianGeometry(model.name,model.colour,parts);
 const windows=mergeGeometries(parts);
 for(const g of parts)g.dispose();
 for(const g of [shell,windows])g.scale(VEHICLE.car.width/model.width,1,VEHICLE.car.length/model.length);
 return {shell,windows};
}

export function cabinFleet(){
 let coach:ReturnType<typeof coachBody>|undefined;
 const routes=new Map<number,T.Texture>();
 const cars=new Map<number,ReturnType<typeof saloonBody>>();
 return (bus:boolean,colour:number,dir:number)=>{
  if(bus){
   coach??=coachBody();
   if(!routes.has(dir))routes.set(dir,ridgeSigns(dir));
  }else if(!cars.has(colour))cars.set(colour,saloonBody(colour));
  const {shell,windows}=bus?coach!:cars.get(colour)!;
  const paint:T.MeshStandardMaterial=civilianMaterial();
  paint.alphaHash=true;
  if(bus)paint.map=routes.get(dir)!;
  const alpha=bus?.34:.38;
  const tint=cabinGlass(alpha);
  const car=new T.Group();
  car.userData.fleetAppearance=bus?'bus':fleetModels[fleetSlot(colour)].name;
  car.name=bus?'野脊客運 12':'野脊線 • '+car.userData.fleetAppearance;
  car.add(new T.Mesh(shell,paint),new T.Mesh(windows,tint));
  car.visible=false;
  return {car,fade(value:number){paint.opacity=value;tint.opacity=alpha*value;}};
 };
}
