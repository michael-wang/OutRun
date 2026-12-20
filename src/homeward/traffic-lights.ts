import * as T from 'three';
import {reflectionLayer} from './shower';

// Centres of the paired running lamps in each model's local frame. +Z is
// the rear. Keep clear of indicator housings and the GT's centre brake lamp.
type Lens=readonly [x:number,y:number,z:number,width:number,height:number];
const pairs:Record<string,{tail:Lens,nose:Lens}>={
 car:{tail:[.59,.78,2.29,.54,.113],nose:[.54,.756,-2.27,.43,.119]},
 pickup:{tail:[.6,.667,2.322,.195,.131],nose:[.604,.79,-2.31,.265,.13]},
 van:{tail:[.828,1.34,2.353,.15,.205],nose:[.594,.946,-2.31,.30,.125]},
 bus:{tail:[1.034,1.09,5.22,.19,.255],nose:[.839,.842,-5.22,.30,.14]},
 gt:{tail:[.51,.719,2.394,.80,.072],nose:[.613,.43,-2.412,.38,.058]},
};

// One instanced draw for the fleet. The core follows the lens, while the
// softer edge gives subpixel lamps coverage even against a sunlit road.
// World-space planes retain normal depth testing, including in wet reflections.
export function trafficLights(capacity:number){
 const plane=new T.PlaneGeometry(1,1);
 const state=new T.InstancedBufferAttribute(new Float32Array(capacity*2*3),3);
 state.setUsage(T.DynamicDrawUsage);
 plane.setAttribute('lamp',state);
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   attribute vec3 lamp;
   varying vec3 lightState;
   varying vec2 lens;
   void main(){
    lens=uv*2.-1.;
    lightState=lamp;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 lightState;
   varying vec2 lens;
   void main(){
    vec2 p=abs(lens);
    float d=length(vec2(max(p.x-.33,0.)*1.55,p.y));
    float core=1.-smoothstep(.24,.56,d);
    float coverage=core+.57*(1.-core)*(1.-smoothstep(.22,1.,d));
    // A hot centre behind the red lens. The outer edge stays cherry red.
    vec3 red=mix(vec3(1.,.006,.002),vec3(1.,.39,.19),lightState.y*(1.-smoothstep(.07,.35,d)));
    vec3 colour=mix(red,vec3(1.,.78,.48),lightState.z);
    if(lightState.x<0.)colour=mix(vec3(.58,.8,1.),vec3(1.,1.,.95),core);
    gl_FragColor=vec4(colour,abs(lightState.x)*coverage);
    #include <colorspace_fragment>
   }`,
 });
 const mesh=new T.InstancedMesh(plane,material,capacity*2);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.layers.enable(reflectionLayer);mesh.frustumCulled=false;mesh.count=0;
 mesh.name='回帆線 · 常亮行車燈';
 const position=new T.Vector3(),size=new T.Vector3(),matrix=new T.Matrix4(),axis=new T.Vector3();
 const {smoothstep}=T.MathUtils;
 function add(kind:string,body:T.Group,eye:T.Vector3,fade=1,braking=false){
  const pair=pairs[kind];
  if(!pair||!body.visible||fade<=0)return;
  const distance=body.position.distanceTo(eye);
  if(distance>300||distance<.1)return;
  axis.set(0,0,1).applyQuaternion(body.quaternion);
  const view=axis.dot(position.subVectors(eye,body.position))/distance;
  const opacity=fade*smoothstep(Math.abs(view),.38,.88)*(1-smoothstep(distance,175,300));
  if(!opacity)return;
  const rear=view>0;
  const [x,y,z,w,h]=rear?pair.tail:pair.nose;
  const far=smoothstep(distance,12,105);
  // Gradual widening within each rear corner, never joining across the plate.
  size.set(1.38*w+far*(.98-w),2.5*h+far*.95,1);
  for(let side=-1;side<=1;side+=2){
   position.set(side*x,y,z).applyQuaternion(body.quaternion).add(body.position);
   matrix.compose(position,body.quaternion,size);
   mesh.setMatrixAt(mesh.count,matrix);
   state.setXYZ(mesh.count++,rear?opacity:-opacity, .56+.44*far,rear&&braking ? .38 : 0);
  }
 }
 function begin(){mesh.count=0;}
 function finish(){
  if(mesh.count){mesh.instanceMatrix.needsUpdate=true;state.needsUpdate=true;}
 }
 return {mesh,begin,add,finish};
}
