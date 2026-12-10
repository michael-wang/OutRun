import {integration} from './canyon-road';
import { applyWildRidgeRockBedding } from './wild-ridge-ground';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export async function loadBlenderCanyon(signal:AbortSignal,stage?:import('three').Scene,allowDeferredArt=false,render?:{renderer:import('three').WebGLRenderer;camera:import('three').Camera}){
 if(integration)return (await import('./integrated-world')).loadIntegratedWorld(signal,stage,allowDeferredArt,render);
 const url=import.meta.env.BASE_URL+'runtime/wild-ridge-regions.glb';
 const response=await fetch(url,{signal});
 if(!response.ok)throw Error('Blender canyon asset: '+response.status);
 const {scene}=await new GLTFLoader().parseAsync(await response.arrayBuffer(),'');
 scene.name='Blender Wild Ridge — baked meshes';
 applyWildRidgeRockBedding(scene);
 return scene;
}
