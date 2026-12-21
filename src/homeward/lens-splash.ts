import * as T from 'three';
import {capacity,lensWater} from './lens-water';

const vertex=/* glsl */`
 uniform vec2 screen;
 attribute vec4 bead,flow;
 varying vec4 shape;
 varying vec4 water;
 varying float visibility;
 void main(){
  float radius=bead.z*min(screen.y,screen.x*.66);
  vec2 dir=flow.xy;
  float stroke=flow.z;
  vec2 local=position.xy*1.86;
  local.y-=stroke*(.5-.5*position.y);
  vec2 delta=dir*local.y+vec2(dir.y,-dir.x)*local.x;
  gl_Position=vec4(2.*(bead.xy+delta*radius/screen)-1.,0.,1.);
  shape=vec4(delta,local);
  water=vec4(radius,bead.w,stroke,flow.w);
  // Keep the vanishing point and lane markers clear even under braking.
  visibility=max(smoothstep(.112,.17,abs(bead.x-.5)),smoothstep(.68,.74,bead.y));
  visibility*=smoothstep(.25,.36,bead.y);
 }`;
const fragment=/* glsl */`
 uniform sampler2D view;
 uniform vec2 region,origin;
 varying vec4 shape;
 varying vec4 water;
 varying float visibility;
 float sq(float x){return x*x;}
 void main(){
  float radius=water.x,age=water.y,stroke=water.z,phase=water.w*6.28;
  vec2 q=shape.xy;
  float hit=exp(-age*14.);
  float wobble=sin(49.*age)*hit;
  float wet=smoothstep(.05,2.8,stroke);
  // The contact line spreads on impact, recoils, then stretches into the wake.
  q+=.12*vec2(sin(3.2*q.y+phase),sin(3.6*q.x-phase));
  q.x+=.16*sin(phase)*q.y;
  q.y+=.17*q.x*q.x*cos(phase);
  q*=vec2(1.+.13*cos(phase),1.-.09*cos(phase));
  q/=vec2(1.+.38*hit+.19*wobble,.97+.09*sin(phase)-.19*wobble);
  float d=length(q);
  if(hit>.02)d+=hit*.075*sin(9.*atan(q.y,q.x)+phase);
  d+=.048*sin(5.*q.x-phase)*cos(5.*q.y+phase);
  d-=.45*wet*smoothstep(.0,1.35,-shape.w);
  float behind=max(0.,-shape.w);
  float u=behind/max(.01,stroke);
  float trail=0.,ridge=0.;
  if(stroke>.1 && u<1. && shape.w<0.){
   float path=shape.z+.105*sin(behind*1.85+phase)*smoothstep(.0,.9,behind);
   float halfWidth=.19+.43*exp(-behind*.64)+.062*cos(behind*5.+phase);
   ridge=path/halfWidth;
   trail=(1.-smoothstep(.55,1.7,abs(ridge)))*(1.-smoothstep(.42,1.,u));
   ridge=clamp(ridge,-1.,1.);
  }
  float cap=1.-smoothstep(.68,1.23,d);
  if(cap+trail<.008)discard;
  // The camera focuses beyond the glass. Bend and slightly defocus the scene
  // inside each cap. Nearby lamps produce a split, moving highlight.
  vec2 px=1./region;
  vec2 uv=(gl_FragCoord.xy-origin)*px;
  float z=sqrt(max(.0,1.-d*d));
  vec2 bend=(q*(1.08+1.28*z)+vec2(0.,.21))*radius*px;
  vec2 tap=uv-bend*cap+px*radius*.38*ridge*trail;
  vec2 blur=px*(.7+.14*radius);
  vec3 a=texture2D(view,tap).rgb;
  vec3 b=texture2D(view,tap+blur).rgb;
  vec3 c=texture2D(view,tap-blur).rgb;
  vec3 e=texture2D(view,tap+blur*vec2(-1.,1.)).rgb;
  vec3 f=texture2D(view,tap+blur*vec2(1.,-1.)).rgb;
  vec3 scene=.28*a+.18*(b+c+e+f);
  vec3 peak=max(max(b,c),max(e,f));
  float lamp=smoothstep(.69,.98,dot(peak,vec3(.44,.46,.10)));
  float rim=smoothstep(.37,.91,d)*(.78+.22*sin(3.8*q.x+phase)+.1*q.y);
  float arc=exp(-22.*sq(d-.72))*smoothstep(.19,.96,q.y+.22*cos(phase)*q.x);
  float flash=exp(-21.*sq(q.y+.6-.33*q.x*q.x)-6.*sq(q.x+.38*sin(phase)));
  float gleam=exp(-56.*(sq(q.x-.34*cos(phase))+sq(q.y-.57)));
  vec3 glass=scene*(.94-.57*rim)+vec3(.74,.89,1.)*(.045+.48*arc+.57*flash+.58*gleam);
  glass+=peak*lamp*(.16+.25*rim)+vec3(.64,.82,1.)*hit*(.18+.55*rim);
  // The thinner film left behind a moving bead is much less refractive.
  vec3 smear=scene*(.87-.29*ridge)+vec3(.72,.87,1.)*(.16+.19*ridge*ridge);
  float alpha=max(.89*cap,.67*trail)*smoothstep(.65,2.8,radius)*visibility;
  gl_FragColor=vec4(mix(smear,glass,cap),alpha);
 }`;

export function lensSplash(compact:boolean){
 const water=lensWater(compact);
 const geometry=new T.InstancedBufferGeometry();
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const data=new Float32Array(capacity*8);
 const buffer=new T.InstancedInterleavedBuffer(data,8).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('bead',new T.InterleavedBufferAttribute(buffer,4,0));
 geometry.setAttribute('flow',new T.InterleavedBufferAttribute(buffer,4,4));
 geometry.instanceCount=0;
 const screen=new T.Vector2(compact?2.2:16/9,1),region=new T.Vector2(),origin=new T.Vector2();
 const minSize=new T.Vector2(1,1);
 const view=new T.FramebufferTexture(1,1);
 view.minFilter=view.magFilter=T.LinearFilter;
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,vertexShader:vertex,fragmentShader:fragment,
  uniforms:{screen:{value:screen},region:{value:region},origin:{value:origin},view:{value:view}}
 }));
 mesh.name='Homeward · water on lens';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=1000;
 // Share a single optical source across the entire batch. No capture on dry
 // frames, no HUD in the texture and no allocations per drop or per impact.
 mesh.onBeforeRender=renderer=>{
  renderer.getDrawingBufferSize(screen);
  screen.max(minSize);
  const w=screen.x,h=Math.min(compact?720:1024,Math.ceil(screen.y*.79));
  if(w===1||h===1)return;
  if(region.x!==w||region.y!==h){
   view.dispose();
   view.image={width:w,height:h};view.needsUpdate=true;
   region.set(w,h);
  }
  origin.set(0,screen.y-h);
  renderer.copyFramebufferToTexture(view,origin);
 };
 function update(time:number,dt:number,speed:number,rain:number){
  const n=water.update(time,dt,speed,rain,screen.x/screen.y);
  geometry.instanceCount=n;mesh.visible=n>0;
  if(!n)return;
  for(let i=0;i<n;i++){
   const d=water.drops[i],j=i*8,v=Math.hypot(d.tx,d.ty);
   data[j]=d.x;data[j+1]=d.y;data[j+2]=d.r;data[j+3]=d.age;
   data[j+4]=v?d.tx/v:0;data[j+5]=v?d.ty/v:1;
   data[j+6]=Math.min(9,v/d.r);data[j+7]=d.seed;
  }
  buffer.clearUpdateRanges();buffer.addUpdateRange(0,n*8);buffer.needsUpdate=true;
 }
 function clear(){water.clear();mesh.visible=false;geometry.instanceCount=0}
 return {mesh,clear,hit:water.hit,update,inspect:water.inspect};
}
