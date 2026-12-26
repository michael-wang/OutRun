import * as T from 'three';
import {fleetLamps,fleetModels,fleetSlot} from '../arcade/civilian-fleet';
import {VEHICLE,type Kind} from '../mountain/fleet-dimensions';
import {touring} from '../touring';
import {fogBeam} from './daybreak';
import {point,rim,sample} from './route';

type Lamps={x:number;y:number;z:number};
export function sockets(kind:Kind|'rival',paint:number):Lamps{
 if(kind==='rival')return {x:.66,y:.42,z:2.42};
 if(kind==='motorcycle')return {x:0,y:1,z:.74};
 if(kind==='bicycle')return {x:0,y:.99,z:.52};
 const slot=fleetSlot(paint,kind==='bus'?'bus':undefined);
 const {x,y,z}=fleetLamps[slot][0],model=fleetModels[slot];
 return {x:x*VEHICLE[kind].width/model.width,y,z:z*VEHICLE[kind].length/model.length+.035};
}

// A single additive pass for lens glow and road spill. The two rows of
// light on a car merge down the road. No dynamic lights or shadow casters.
const reach=[0,2,5,9,14,20,27,35];
const across=[-1,-.63,-.34,0,.34,.63,1];
const lens=[-1,-.4,-.16,-.07,0,.07,.16,.4,1];
export function fogLamps(scene:T.Scene,player:T.Group,capacity:number){
 const bulb=player.userData.optionBLights.front as T.MeshStandardMaterial;
 const idle=bulb.emissiveIntensity;
 const hero=touring?{x:.58,y:.65,z:1.91}:{x:.78,y:.53,z:2.48};
 const size=capacity*(reach.length*across.length+2*lens.length**2);
 const geometry=new T.BufferGeometry();
 const pos=new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage);
 const tint=new T.BufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage);
 const indices=new T.BufferAttribute(new Uint16Array(size*6),1).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',pos);geometry.setAttribute('color',tint);geometry.setIndex(indices);
 const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  side:T.DoubleSide,fog:false,toneMapped:false});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(geometry,mat);
 mesh.name='ridge-fog-lamps';mesh.frustumCulled=false;mesh.visible=false;
 scene.add(mesh);
 const v=new T.Vector3(),toEye=new T.Vector3(),forward=new T.Vector3();
 let n=0,index=0,eyeMist=0;
 function vertex(i:number,j:number,stride:number,amount:number){
  pos.setXYZ(n,v.x,v.y,v.z);
  tint.setXYZW(n,1,.89,.65,amount);
  if(i&&j){
   const a=n-stride-1;
   indices.setXYZ(index,a,a+1,n-1);indices.setXYZ(index+3,n-1,a+1,n);
   index+=6;
  }
  n++;
 }
 function add(car:T.Group,lamp:Lamps,s:number,x:number,dir:number,yaw:number,camera:T.Camera,fade=1){
  const power=fade*fogBeam(s);
  if(!power&&!eyeMist)return;
  toEye.subVectors(camera.position,car.position);
  const distance=toEye.length();
  if(distance>=350)return;
  const facing=forward.set(0,0,1).applyQuaternion(car.quaternion).dot(toEye.normalize());
  if(facing>0){
   // A driver approaching the fog bank is seen through the same fog.
   // Keep two hot cores legible over the bright, washed-out background.
   const through=Math.max(power,eyeMist*fade);
   const strength=through*T.MathUtils.smoothstep(facing,.04,.54)*(1-T.MathUtils.smoothstep(distance,155,350));
   const scale=(lamp.x?.64:.51)+Math.min(1.55,distance*.008);
   for(const side of lamp.x?[-1,1]:[0]){
    for(let j=0;j<lens.length;j++)for(let i=0;i<lens.length;i++){
     const u=lens[i],w=lens[j],r=u*u+w*w;
     v.set(side*lamp.x+scale*u,lamp.y+scale*w,lamp.z+.085).applyQuaternion(car.quaternion).add(car.position);
     vertex(i,j,lens.length,strength*(1.68*Math.exp(-93*r)+.24*Math.exp(-7*r)));
    }
   }
  }
  if(!power||distance>90)return;
  const k=sample(s).k,cs=dir*Math.cos(yaw),sn=dir*Math.sin(yaw);
  const lampPower=power*(lamp.x?1:.65)*(1-T.MathUtils.smoothstep(distance,50,90));
  for(let j=0;j<reach.length;j++){
   const r=reach[j],z=r+lamp.z,along=z*cs/(1-k*x);
   const at=s+along,centre=x+z*sn-.5*k*along*along;
   const left=-rim(at,-1),right=rim(at,1);
   const spread=.64+.148*r,offset=lamp.x*(1+.056*r);
   const opacity=lampPower*.24*T.MathUtils.smoothstep(r,0,4)*(1-T.MathUtils.smoothstep(r,6,35));
   for(let i=0;i<across.length;i++){
    const dx=across[i]*(spread+offset),u=(Math.abs(dx)-offset)/spread;
    point(at,T.MathUtils.clamp(centre+dx,left,right),.044,v);
    vertex(i,j,across.length,opacity*Math.max(0,1-u*u)**2);
   }
  }
 }
 function finish(){
  mesh.visible=index>0;geometry.setDrawRange(0,index);
  if(index)for(const attr of [pos,tint,indices]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,attr===indices?index:n*attr.itemSize);attr.needsUpdate=true;
  }
 }
 return {
  begin(s:number,x:number,yaw:number,camera:T.Camera){
   n=index=0;eyeMist=fogBeam(s);
   bulb.emissiveIntensity=idle+3*eyeMist;
   add(player,hero,s,x,1,yaw,camera);
  },
  add,finish,
  reset(){n=index=0;bulb.emissiveIntensity=idle;finish();}
 };
}
