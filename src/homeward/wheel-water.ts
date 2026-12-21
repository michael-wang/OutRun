import * as T from 'three';
import {lensSplash} from './lens-splash';

const {smoothstep,lerp}=T.MathUtils;
const spacing=.32; // metres of wheel travel per sample, including between frames
type Contact={
 at:number;offset:number;surface:readonly number[];name:string;rear:boolean;
 side:number;onRoad:boolean;angle:number;
};
type Track={contact:Contact;gap:number};
type Pool=(s:number,x:number)=>number;

// World-space spray. Use the motion relative to the chase camera to orient
// each streak, including through a bend or while looking back at the car.
const vertex=/* glsl */`
 attribute vec4 launch,velocity,shape;
 uniform float clock;
 uniform vec3 sun,travelDir;
 varying float glint;
 varying vec4 info;
 varying vec2 q;
 void main(){
  float t=max(0.,clock-launch.w);
  float kind=shape.x;
  float drag=kind<.5?2.9:kind<1.5?4.1:7.4;
  float speed=exp(-drag*t);
  float travel=(1.-speed)/drag;
  vec3 center=launch.xyz+velocity.xyz*travel;
  float gravity=kind<1.5?12.:2.3;
  center.y+=velocity.y*(t-travel)-gravity*t*t;
  vec4 p=modelViewMatrix*vec4(center,1.);
  vec3 relative=velocity.xyz*speed;
  relative.y=velocity.y-2.*gravity*t;
  vec3 v=mat3(viewMatrix)*(relative-travelDir*velocity.w);
  glint=pow(max(0.,dot(normalize(p.xyz),mat3(viewMatrix)*sun)),5.);
  float z=max(.35,-p.z);
  vec2 motion=v.xy+v.z*p.xy/z;
  vec2 dir=normalize(motion+vec2(.0001));
  float age=t/shape.y;
  float seed=shape.z;
  float size=shape.w;
  vec2 scale;
  float alpha=1.-smoothstep(.39,1.,age);
  if(kind<.5){
   // Coherent at the contact, aerated along the outer lip.
   scale=vec2(.065+size*(.15+t*1.92),.18+size*(.19+t*2.27));
   alpha*=.38*size;
  }else if(kind<1.5){
   float r=(.004+.016*seed*seed)*size;
   scale=vec2(max(.00165*z,r),r+min(.092,length(motion)*.00145)*(.22+seed*.68));
   alpha*=(.6+.48*seed)*size;
  }else{
   scale=(.07+size*(.16+t*4.8))*vec2(.96,1.57);
   alpha*=.17*size*smoothstep(.0,.045,t);
  }
  q=position.xy;
  p.xy+=vec2(dir.y,-dir.x)*q.x*scale.x+dir*q.y*scale.y;
  gl_Position=projectionMatrix*p;
  info=vec4(kind,seed,age,alpha*smoothstep(.72,2.65,z));
 }`;
const fragment=/* glsl */`
 varying vec2 q;
 varying vec4 info;
 uniform sampler2D grain;
 uniform vec3 water,highlight;
 varying float glint;
 void main(){
  float seed=info.y,age=info.z;
  float alpha=info.w;
  float r=dot(q,q);
  if(r>=1. || alpha<.004)discard;
  vec3 color;
  if(info.x<.5){
   vec2 uv=vec2(q.x*(.63-.24*q.y),q.y*.18)+vec2(seed*8.,seed+age*.18);
   vec3 n=texture2D(grain,uv).rgb;
   float rim=1.-smoothstep(.14,1.,r+.37*(n.g-.42));
   float foam=.34*n.r+.78*n.g+.22*n.b;
   alpha*=rim*smoothstep(.18+age*.28,.98,foam);
   color=mix(water,highlight,clamp(.34+foam*.6-age*.32,0.,1.));
  }else if(info.x<1.5){
   alpha*=(1.-smoothstep(.0,.93,r));
   color=mix(water,highlight,.34+.63*seed);
  }else{
   vec2 uv=q*.23+vec2(seed,seed*.49+age*.11);
   vec3 n=texture2D(grain,uv).rgb;
   alpha*=(1.-r)*(1.-r)*(.32+n.b+.26*n.g);
   color=mix(water,highlight,.31+.26*n.b);
  }
  color+=vec3(.28,.13,.045)*glint;
  gl_FragColor=vec4(color,alpha);
 }`;

function noise(){
 let state=846;
 const pixels=new Uint8Array(128*128*4);
 for(let i=0;i<pixels.length;i++){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  pixels[i]=state>>>24;
 }
 // Three octaves in a single tile. No image download or per-frame painting.
 for(const [channel,step] of [[1,4],[2,16]]){
  const at=(x:number,y:number)=>pixels[4*((y&127)*128+(x&127))+channel];
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
   const a=x-x%step,b=y-y%step,u=(x-a)/step;
   pixels[4*(y*128+x)+channel]=lerp(lerp(at(a,b),at(a+step,b),u),lerp(at(a,b+step),at(a+step,b+step),u),(y-b)/step);
  }
 }
 const tex=new T.DataTexture(pixels,128,128);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}

export function wheelWater(pool:Pool,compact:boolean){
 const capacity=compact?1100:1800;
 const geometry=new T.InstancedBufferGeometry();
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 const floats=new Float32Array(capacity*12);
 const buffer=new T.InstancedInterleavedBuffer(floats,12).setUsage(T.DynamicDrawUsage);
 for(const [i,name] of ['launch','velocity','shape'].entries())
  geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,4*i));
 const travelDir=new T.Vector3(),sun=new T.Vector3(),water=new T.Color(),highlight=new T.Color(),clock={value:0};
 geometry.instanceCount=0;
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,vertexShader:vertex,fragmentShader:fragment,
  uniforms:{travelDir:{value:travelDir},sun:{value:sun},water:{value:water},highlight:{value:highlight},clock,grain:{value:noise()}}
 }));
 mesh.name='Homeward · tyre water';mesh.renderOrder=4;mesh.frustumCulled=false;
 mesh.visible=false;
 const lens=lensSplash(compact);
 const tracks=new Map<string,Track>();
 let count=0,last=-1,bursts=0,front=0,rear=0,state=607;
 function random(){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/4294967296;
 }
 function clear(){
  tracks.clear();lens.clear();count=bursts=front=rear=0;last=-1;state=607;
  mesh.visible=false;geometry.instanceCount=0;
 }
 function emit(c:Contact,was:Contact,t:number,birth:number,speed:number,film:number,normal:T.Vector3){
  const at=lerp(was.at,c.at,t),x=lerp(was.offset,c.offset,t);
  // The road shader fades the film completely under the gallery roof.
  const cover=1-smoothstep(at,12948,12972)*(1-smoothstep(at,13228,13255));
  const wet=film*cover;
  if(wet<.07||speed<=5)return;
  const strength=smoothstep(speed,5,51);
  const depth=wet*(.6*pool(at,x)+.2*(pool(at,x-.11)+pool(at,x+.11)));
  const load=strength*smoothstep(depth,.085,.88);
  // Local +X is the driver's left. Route offsets increase to the right.
  const side=-c.side;
  const yaw=was.angle+t*Math.atan2(Math.sin(c.angle-was.angle),Math.cos(c.angle-was.angle));
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  const px=lerp(was.surface[0],c.surface[0],t)+side*.088*cos;
  const py=lerp(was.surface[1],c.surface[1],t)+.016;
  const pz=lerp(was.surface[2],c.surface[2],t)+side*.088*sin;
  function launch(kind:number,along:number,out:number,rise:number,life:number,size:number){
   if(count>=capacity)return;
   const u=cos*out*side+sin*along,w=sin*out*side-cos*along;
   const i=count++*12;
   floats[i]=px;floats[i+1]=py;floats[i+2]=pz;floats[i+3]=birth;
   floats[i+4]=u;floats[i+5]=rise-(normal.x*u+normal.z*w)/normal.y;floats[i+6]=w;floats[i+7]=speed;
   floats[i+8]=kind;floats[i+9]=life;floats[i+10]=random();floats[i+11]=size;
  }
  // Thin films leave a low translucent wake, especially behind the rear axle.
  if(random()<.48+load*.46){
   launch(2,speed*(.53+random()*.20),speed*(.04+.08*random()+load*.09),
    .65+random()*(1.6+load*2.2),.26+.14*random(),strength*wet*(c.rear?.65:.38)+load*.54);
  }
  if(load<.03)return;
  bursts++;if(c.rear)rear++;else front++;
  lens.hit(birth,spacing,depth,speed,side,at);
  // The front tyre pushes a broader bow out of undisturbed water. The
  // following tyre lifts a narrower stream and breaks it into finer spray.
  const pace=Math.min(86,speed);
  const pulse=.91+.16*Math.sin(.92*at+side*4)+.09*Math.sin(at*3.7);
  const spread=pace*(c.rear?.18:.29)*(.49+.51*load);
  const lift=(c.rear?7.8:7.6)*(.35+.65*load)*pulse;
  const carry=c.rear?.53:.59;
  for(let j=0;j<2;j++){
   const fan=.18+j*.48+random()*.58;
   launch(0,speed*(carry-.13+.39*random()),spread*fan,lift*(.18+.91*random()),.116+.073*random(),load*(.55+random()*.62));
  }
  const n=Math.floor((compact?3:5)*load+random()+1);
  for(let j=0;j<n;j++){
   const fan=.15+1.23*random();
   launch(1,speed*(carry-.2+random()*.45),spread*fan,lift*(.19+random()*1.31),
    .16+random()*.13,Math.sqrt(load)*(.72+.48*random()));
  }
 }
 function update(time:number,speed:number,film:number,contacts:readonly Contact[],normal:T.Vector3,horizon:T.Color,storm:number,lit:number,light:T.Vector3,heading:number,exposure=0){
  if(last>time||last>=0&&time-last>.25)clear();
  const dt=last<0?0:time-last;
  if(film<=.002){
   if(last>=0)clear();
   return;
  }
  last=time;
  if(!dt&&tracks.size)return;
  // Compact only live instances. No new buffers, timers or meshes per hit.
  let live=0;
  for(let j=0;j<count;j++){
   const i=j*12;
   if(time-floats[i+3]>=floats[i+9])continue;
   if(live!==j)floats.copyWithin(live*12,i,i+12);
   live++;
  }
  count=live;
  lens.update(time,dt,speed>5,exposure*smoothstep(speed,12,60));
  for(const c of contacts){
   if(!c.onRoad||speed<5){tracks.delete(c.name);continue;}
   const track=tracks.get(c.name);
   if(!track){tracks.set(c.name,{contact:c,gap:spacing});continue;}
   const was=track.contact;
   const span=Math.hypot(c.surface[0]-was.surface[0],c.surface[2]-was.surface[2]);
   track.contact=c;
   if(span>14||!dt){track.gap=spacing;continue;}
   // A contact exactly on the frame boundary must not wait another frame.
   while(track.gap<=span+1e-7){
    const t=Math.min(1,track.gap/span);
    emit(c,was,t,time-dt*(1-t),speed,film,normal);
    track.gap+=spacing;
   }
   track.gap-=span;
  }
  mesh.visible=count>0;geometry.instanceCount=count;
  if(!count)return;
  clock.value=time;sun.copy(light);
  travelDir.set(Math.sin(heading),0,-Math.cos(heading));
  travelDir.y=-(normal.x*travelDir.x+normal.z*travelDir.z)/normal.y;
  water.setRGB(.36-.14*storm,.53-.17*storm,.67-.19*storm).lerp(horizon,.24);
  highlight.setRGB(.89-.23*storm+.19*lit,.93-.19*storm+.103*lit,.98-.096*storm-.026*lit);
  buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*12);buffer.needsUpdate=true;
 }
 return {mesh,lens:lens.mesh,update,clear,inspect:()=>({particles:count,front,rear,bursts,capacity,...lens.inspect()})};
}
