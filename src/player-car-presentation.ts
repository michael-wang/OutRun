import {touring} from './touring';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gtBrakes } from './option-b-details';
import type { createRoadWheel } from './wheels';
import { markCoastShadowCaster } from './coast-shadow-layers';

/** Attach the approved exterior artwork without changing the player chassis. */
export async function preparePlayerCarPresentation(car:THREE.Group, signal:AbortSignal,stage?:'coast'|'city'|'canyon'){
 const root=document.documentElement;
 // Homeward has its own presentation and calls this without a stage for recovery.
 let recovered=false;
 if(stage&&(touring||import.meta.env.OUTRUN_PRIVATE_CAR_PREVIEW!==true)){
  try{
   const {install}=await import('./homeward/d12/race.js');
   await install(car,signal,stage);
   return;
  }catch(error){
   if(signal.aborted)return;
   if(touring)throw error; // Never drive a mismatched backup with the smaller contact envelope.
   recovered=true;
   console.warn('Swallow unavailable, loading Riviera',error);
  }
 }
 // Preserve the explicitly enabled local-only custody preview; the public build
 // retains the previous approved exterior as a recovery path.
 if(import.meta.env.OUTRUN_PRIVATE_CAR_PREVIEW===true&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)){
  const {loadOptionB}=await import('./option-b-car');
  root.dataset.playerCar=(await loadOptionB(car,signal)).state==='ready'?'option-b':'classic-fallback';
  signal.addEventListener('abort',()=>{delete root.dataset.playerCar;},{once:true});
  return;
 }
 let status='classic-fallback';
 try {
  const shell=car.getObjectByName('hero-classic-body-shell');
  if(!(shell instanceof THREE.Mesh)) throw new Error('Original chassis unavailable');
  const loader=new GLTFLoader();
  const load=async (name:string)=>{
   const response=await fetch(import.meta.env.BASE_URL+'runtime/'+name+'.glb',{signal});
   if(!response.ok)throw new Error('Unavailable: '+name);
   return (await loader.parseAsync(await response.arrayBuffer(),'')).scene;
  };
  const [asset,wheelSource]=await Promise.all([load('riviera62-rear-arch-r6'),load('riviera62-forged-wheel-r5')]);
  if(signal.aborted)return;
  const exhaust=asset.children.filter(o=>o.name.startsWith('refined-exhaust-'));
  if(exhaust.length!==2||!asset.children.some(o=>o instanceof THREE.Mesh&&o.material.name.startsWith('Rosso Riviera')))throw new Error('Incomplete exterior');
  wheelSource.updateMatrixWorld(true);
  const wheelParts=['RivieraWheelTire','RivieraWheelBarrel','RivieraWheelSpokes'].map(name=>{
   const part=wheelSource.getObjectByName(name);
   if(!(part instanceof THREE.Mesh))throw new Error('Missing wheel part: '+name);
   return part;
  });
  const wheelControllers=car.userData.optionBWheelControllers as ReturnType<typeof createRoadWheel>[];
  if(wheelControllers.length!==4)throw new Error('Incomplete rolling chassis');
  for(const wheel of wheelControllers){
   const {side}=wheel.inspect();
   const [tire,rim,spokes]=wheelParts.map(part=>{
    const g=part.geometry.clone().applyMatrix4(part.matrixWorld);
    if(side<0)g.rotateY(Math.PI);
    return g;
   });
   wheel.setVisuals({tire,rim,spokes,color:'#eab475',doubleSided:true,metalness:.56});
   const brakes=gtBrakes(side); for(const part of brakes.children)part.position.x*=.63;
   wheel.pivot.add(brakes);
  }
  for(const part of wheelParts)part.geometry.dispose();
  asset.name='riviera62-refined-preview';
  asset.rotation.y=Math.PI; // Blender +Y is glTF -Z; the game chassis faces +Z.
  asset.traverse(o=>{
   if(!(o instanceof THREE.Mesh)||Array.isArray(o.material))return;
   const original=o.material;
   if(original.name.startsWith('Rosso Riviera')&&!Array.isArray(shell.material)){shell.material.side=original.side;shell.material.needsUpdate=true;o.material=shell.material;}
   else if(original.name==='Ruby red'){ const lamp=car.userData.optionBLights.rear as THREE.MeshStandardMaterial; lamp.color.set('#d62a24'); o.material=lamp; }
   else if(original.name==='Ivory running light')o.material=car.userData.optionBLights.front;
   const glass=original.name==='Tinted windshield';
   if(glass){original.depthWrite=false;original.forceSinglePass=true;}
   o.castShadow=!glass;o.receiveShadow=!glass;
   if(!glass)markCoastShadowCaster(o,'dynamic','player');
  });
  for(const o of [...car.children]){
    if(o===shell||['original-rear-hardware','riviera-rear-trim','hero-classic-tail-lamps','original-windshield'].includes(o.name)||
        (o instanceof THREE.Mesh&&(o.material===car.userData.optionBLights.front||car.userData.optionBBodyMaterials.includes(o.material)||o.material===car.userData.optionBSeatMaterial)))o.visible=false;
  }
  car.add(asset);
  car.userData.exhaustOutlets=exhaust;
  status='riviera62-rear-arch-r6';
 }catch(error){if(!signal.aborted)console.warn('Refined Riviera preview failed, using Classic',error);}
 if(signal.aborted)return;
 root.dataset.playerCar=status;
 const warning=recovered||status==='classic-fallback'?document.createElement('output'):null;
 if(warning){
  warning.className='player-car-fallback';
  warning.setAttribute('role','status');
  warning.textContent=recovered&&status!=='classic-fallback'?'海燕 62 載入失敗，本場使用 Riviera 62。':'新版車體無法載入，本場使用舊版車體。';
  document.body.append(warning);
 }
 signal.addEventListener('abort',()=>{warning?.remove();delete root.dataset.playerCar;},{once:true});
}
