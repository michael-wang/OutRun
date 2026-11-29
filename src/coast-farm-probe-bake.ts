import * as T from 'three';
import {FARM_PROBE_SIZE,farmProbeFrame,farmProbeZones} from './coast-farm-probes';
import {COAST_FARM_REFLECTION_LAYER} from './coast-farm-reflection-layer';
import {coastTwilight,coastTwilightAt} from './coast-dusk';

type Frame={position:T.Vector3;right:T.Vector3};
/** DEV-only offline capture. Alpha marks geometry; distant sky stays in RGB but
 * can be sampled unwarped analytically at runtime, preserving the sun direction. */
export function bakeFarmProbe(renderer:T.WebGLRenderer,scene:T.Scene,sample:(d:number)=>Frame,id:string){
 const zone=farmProbeZones.find(z=>z.id===id);
 if(!zone)throw Error('Unknown farm probe '+id);
 const size=zone.size??FARM_PROBE_SIZE;
 const target=new T.WebGLCubeRenderTarget(size,{colorSpace:T.LinearSRGBColorSpace,generateMipmaps:false,depthBuffer:true});
 const cube=new T.CubeCamera(.085,4500,target);
 cube.layers.set(COAST_FARM_REFLECTION_LAYER);cube.position.copy(farmProbeFrame(sample,zone));
 const sky=scene.getObjectByName('coast-dusk-sky') as T.Mesh<T.BufferGeometry,T.ShaderMaterial>;
 const original=sky.material,skyBake=original.clone();
 skyBake.uniforms=original.uniforms;
 skyBake.fragmentShader=skyBake.fragmentShader.replace('coastSkyLinear(normalize(ray),sun),1.0','coastSkyLinear(normalize(ray),sun),0.0');
 const background=scene.background,shadow=renderer.shadowMap.autoUpdate,twilight=coastTwilight.value;
 const clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha();
 const foliage:T.Object3D[]=[];
 scene.traverse(o=>{
  if(o.userData.coastShadowGroup==='vegetation'&&!o.layers.isEnabled(COAST_FARM_REFLECTION_LAYER)){
   o.layers.enable(COAST_FARM_REFLECTION_LAYER);foliage.push(o);
  }
 });
 try{
  renderer.shadowMap.autoUpdate=false;
  renderer.setClearColor(0,0);scene.background=null;
  coastTwilight.value=coastTwilightAt(zone.station);
  sky.material=skyBake;
  cube.update(renderer,scene);
  const rgba=new Uint8Array(size*size*4),faces:string[]=[];
  for(let i=0;i<6;i++){
   renderer.readRenderTargetPixels(target,0,0,size,size,rgba,i);
   let plain='';
   for(let j=0;j<rgba.length;j+=8192)plain+=String.fromCharCode(...rgba.subarray(j,j+8192));
   faces.push(btoa(plain));
  }
  return {size,faces};
 }finally{
  sky.material=original;skyBake.dispose();scene.background=background;
  renderer.setClearColor(clear,alpha);renderer.shadowMap.autoUpdate=shadow;coastTwilight.value=twilight;
  for(const o of foliage)o.layers.disable(COAST_FARM_REFLECTION_LAYER);
  target.dispose();
 }
}

