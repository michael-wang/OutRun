import * as T from 'three';
import {fleetLamps,fleetModels,fleetSlot} from '../arcade/civilian-fleet';
import {VEHICLE,type Kind} from './fleet-dimensions';
import {fogBeam} from './daybreak';

export function tailSocket(kind:Kind|'rival',paint:number){
 if(kind==='bus')return {x:1.02,y:1.1,z:-4.61};
 if(kind==='rival')return {x:.77,y:.69,z:-2.46};
 if(kind==='motorcycle')return {x:0,y:.99,z:-1.03};
 if(kind==='bicycle')return {x:0,y:.92,z:-.92};
 const slot=fleetSlot(paint),{x,y,z}=fleetLamps[slot][1],model=fleetModels[slot];
 return {x:x*VEHICLE.car.width/model.width,y,z:z*VEHICLE.car.length/model.length-.07};
}

// Absorptive red cores stay red in bright mist where additive white light
// washes out. One bounded batch, depth tested against the actual traffic.
export function tailMist(scene:T.Scene,capacity:number){
 const shape=new T.BufferGeometry(),n=capacity*2,indices:number[]=[],uv:number[]=[];
 const position=new T.BufferAttribute(new Float32Array(12*n),3).setUsage(T.DynamicDrawUsage);
 const color=new T.BufferAttribute(new Float32Array(16*n),4).setUsage(T.DynamicDrawUsage);
 for(let i=0;i<n;i++){
  const j=i*4;indices.push(j,j+1,j+2,j+2,j+1,j+3);uv.push(0,0,1,0,0,1,1,1);
 }
 shape.setAttribute('position',position);shape.setAttribute('color',color);
 shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shape.setIndex(indices);
 const data=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const r=((i%64-31.5)**2+((i>>6)-31.5)**2)/1024;
  data.set([255,8+Math.round(146*Math.exp(-120*r)),4,Math.round(255*Math.min(1,1.33*Math.exp(-31*r)+.56*Math.exp(-5*r)))],i*4);
 }
 const map=new T.DataTexture(data,64,64);map.magFilter=map.minFilter=T.LinearFilter;
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
 const mat=new T.MeshBasicMaterial({map,vertexColors:true,fog:false,toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide});
 mat.forceSinglePass=true;
 const lights=new T.Mesh(shape,mat);
 lights.name='ridge-tail-lights';lights.visible=false;lights.frustumCulled=false;lights.renderOrder=2;
 scene.add(lights);
 let used=0,mist=0;
 const eye=new T.Vector3(),axis=new T.Vector3(),v=new T.Vector3(),sm=T.MathUtils.smoothstep;
 function finish(){
  lights.visible=used>0;shape.setDrawRange(0,used/4*6);
  if(used)for(const attr of [position,color]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,used*attr.itemSize);attr.needsUpdate=true;
  }
 }
 return {
  begin(s:number){mist=fogBeam(s);used=0;},
  add(car:T.Group,lamp:ReturnType<typeof tailSocket>,s:number,camera:T.Camera,fade:number,braking:boolean){
   const power=Math.max(mist,fogBeam(s))*fade;
   if(!power)return;
   const d=eye.subVectors(camera.position,car.position).length();
   const facing=axis.set(0,0,-1).applyQuaternion(car.quaternion).dot(eye.normalize());
   const strength=power*sm(facing,.08,.65)*(1-sm(d,144,282));
   if(strength<=0)return;
   const radius=((lamp.x?.57:.37)+Math.min(d*.0105,1.64))*(braking?1.28:1);
   for(let side=lamp.x?-1:0;side<=1;side+=2)for(let i=0;i<4;i++){
    v.set(side*lamp.x+(i%2?1:-1)*radius,lamp.y+(i<2?-1:1)*radius*.59,lamp.z);
    v.applyQuaternion(car.quaternion).add(car.position);
    position.setXYZ(used,v.x,v.y,v.z);
    color.setXYZW(used++,1,braking?1:.24,1,strength);
   }
  },
  finish,reset(){used=0;finish();}
 };
}
