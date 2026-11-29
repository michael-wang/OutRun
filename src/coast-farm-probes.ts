import * as T from 'three';
import data from '../content/stages/coast/farm-probes.json';
import {COAST_FARM_PUDDLES} from './coast-farm-puddles';

type Frame={position:T.Vector3;right:T.Vector3};
export const FARM_PROBE_SIZE=data.size;
const firstReflection=COAST_FARM_PUDDLES[0][0]-COAST_FARM_PUDDLES[0][2];
// Start well before the first visible water even at maximum race speed.
export const farmProbePrefetchAt=firstReflection-1450;
export const farmProbeDepartureAt=firstReflection-480;
export const farmProbeZones:readonly {id:string;station:number;lateral:number;puddles:number[];halfBox:number[];size?:number}[]=data.zones;
const coverage=farmProbeZones.flatMap(p=>p.puddles).sort((a,b)=>a-b);
if(coverage.length!==COAST_FARM_PUDDLES.length||coverage.some((d,i)=>d!==COAST_FARM_PUDDLES[i][0]))
 throw Error('Each farm puddle must belong to exactly one baked probe');

export function farmProbeFrame(sample:(d:number)=>Frame,zone:typeof farmProbeZones[number]){
 const road=sample(zone.station);
 return road.position.clone().addScaledVector(road.right,zone.lateral).add(new T.Vector3(0,.30,0));
}
export function farmProbeBoxDirection(position:T.Vector3,ray:T.Vector3,center:T.Vector3,half:T.Vector3){
 const p=position.clone().sub(center);
 if([0,1,2].some(i=>Math.abs(p.getComponent(i))>=half.getComponent(i)))return ray.clone();
 const distances=[0,1,2].map(i=>{
  const dir=ray.getComponent(i);
  return Math.abs(dir)<1e-6?Infinity:((dir>0?1:-1)*half.getComponent(i)-p.getComponent(i))/dir;
 });
 return p.addScaledVector(ray,Math.min(...distances)).normalize();
}

const slots=farmProbeZones.map(()=>({map:{value:null as T.CubeTexture|null},origin:{value:new T.Vector3()},half:{value:new T.Vector3()},ready:{value:0}}));
export const farmProbeTime={value:0};
export function bindFarmProbeUniforms(uniforms:Record<string,T.IUniform>){
 uniforms.uFarmProbeTime=farmProbeTime;
 for(const [i,s] of slots.entries()){
  uniforms['uFarmCube'+i]=s.map;uniforms['uFarmOrigin'+i]=s.origin;
  uniforms['uFarmHalf'+i]=s.half;uniforms['uFarmReady'+i]=s.ready;
 }
}
export function decodeFarmProbe(bytes:Uint8Array,size=FARM_PROBE_SIZE){
 const faceBytes=size*size*4;
 if(bytes.byteLength!==faceBytes*6)throw Error('Invalid local cubemap byte count');
 // Raw GL face rows from the offline bake: no flip, no color-space conversion.
 const faces=Array.from({length:6},(_,i)=>new T.DataTexture(bytes.subarray(i*faceBytes,(i+1)*faceBytes),size,size,T.RGBAFormat));
 const texture=new T.CubeTexture(faces as unknown as HTMLImageElement[]);
 texture.colorSpace=T.LinearSRGBColorSpace;
 texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter;
 texture.generateMipmaps=false;texture.needsUpdate=true;
 return texture;
}
export class CoastFarmProbes{
 private loading:Promise<void>|null=null;
 private disposed=false;
 private misses=0;
 constructor(private readonly sample:(d:number)=>Frame){}
 prepare(renderer:T.WebGLRenderer,signal:AbortSignal){
  if(this.loading)return this.loading;
  this.loading=(async()=>{for(const [i,zone] of farmProbeZones.entries()){
   if(signal.aborted||this.disposed)return;
   try{
    const response=await fetch(import.meta.env.BASE_URL+'assets/coast-farm-probes/'+zone.id+'.cube',{signal});
    if(!response.ok||!response.body)throw Error('Probe not found: '+zone.id);
    const bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    // One driver upload per browser frame. Avoid a burst of decompression
    // and texture initialization when several network responses arrive together.
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    if(signal.aborted||this.disposed)return;
    const map=decodeFarmProbe(bytes,zone.size??FARM_PROBE_SIZE);
    const s=slots[i];
    s.origin.value.copy(farmProbeFrame(this.sample,zone));s.half.value.fromArray(zone.halfBox);
    s.map.value=map;renderer.initTexture(map);s.ready.value=1;
   }catch(error){if(!signal.aborted&&!this.disposed){this.misses++;console.warn('Using analytic dusk fallback:',error);}}
  }})();
  return this.loading;
 }
 inspect(){return {mode:'baked-local-cubemap',passes:0,loaded:slots.filter(s=>s.ready.value===1).length,misses:this.misses,resolution:FARM_PROBE_SIZE};}
 dispose(){
  this.disposed=true;
  for(const s of slots){s.map.value?.dispose();s.map.value=null;s.ready.value=0;}
 }
}

const regions=farmProbeZones.map(zone=>COAST_FARM_PUDDLES.filter(p=>zone.puddles.includes(p[0])));
export const farmProbeGLSL=`
uniform float uFarmProbeTime;
${slots.map((_,i)=>`uniform samplerCube uFarmCube${i};uniform vec3 uFarmOrigin${i},uFarmHalf${i};uniform float uFarmReady${i};`).join('\n')}
vec3 farmBoxRay(vec3 pos,vec3 ray,vec3 origin,vec3 halfExtent){
 vec3 p=pos-origin;
 if(any(greaterThanEqual(abs(p),halfExtent)))return ray;
 // Find the exit face of this local probe box. Guard parallel rays.
 vec3 side=2.*step(vec3(0.),ray)-1.;
 vec3 t=(halfExtent-side*p)/max(abs(ray),vec3(.0001));
 float travel=min(t.x,min(t.y,t.z));
 return normalize(p+ray*travel);
}
vec4 farmEnvironment(float station,vec3 pos,vec3 ray,bool boxProject){
 ${regions.map((rows,i)=>`if(uFarmReady${i}>.5&&(${rows.map(([d,,r])=>`abs(station-${d.toFixed(2)})<${(r*1.05).toFixed(3)}`).join('||')}))return textureCube(uFarmCube${i},boxProject?farmBoxRay(pos,ray,uFarmOrigin${i},uFarmHalf${i}):ray);`).join('\n')}
 return vec4(0.);
}
`;

