import * as T from 'three';
import {coastPuddleAt} from './coast-farm-puddles';

const CAPACITY=640;
type Hit=Readonly<{distance:number;x:number;surface:readonly number[];speed:number;side:number}>;
type Frame=Readonly<{right:T.Vector3;tangent:T.Vector3}>;
type Drop={x:number;y:number;z:number;u:number;v:number;w:number;born:number;flight:number;size:number;wetLanding:boolean;side:number;jet:boolean};
const GRAVITY=15.5; // half of acceleration in the ballistic height equation
type Wetness=(distance:number,x:number)=>number;
export function sweptPuddle(from:Pick<Hit,'distance'|'x'>,to:Pick<Hit,'distance'|'x'>,wetness:Wetness=coastPuddleAt){
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(to.distance-from.distance),Math.abs(to.x-from.x))/.54));
 let water=0,t=1;
 for(let i=1;i<=steps;i++){
  const u=i/steps,value=wetness(T.MathUtils.lerp(from.distance,to.distance,u),T.MathUtils.lerp(from.x,to.x,u));
  if(value>=water){t=u;water=value;}
 }
 return {water,t};
}

/** One deterministic pool for tyre spray; the effect never enters road contact. */
export class CoastFarmSpray{
 private readonly geometry=new T.BufferGeometry();
 private readonly positions=new Float32Array(CAPACITY*3);
 private readonly styles=new Float32Array(CAPACITY*4);
 private readonly drops:Drop[]=Array.from({length:CAPACITY},()=>({x:0,y:0,z:0,u:0,v:0,w:0,born:-100,flight:0,size:0,wetLanding:false,side:0,jet:false}));
 private readonly previous=new Map<string,Hit>();
 private readonly latest=new Map<string,number>();
 private readonly mesh:T.Points;
 private slot=0;private seed=81277;private count=0;private landed=0;private bursts=0;private liveUntil=-1;
 constructor(scene:T.Scene,private readonly sample:(distance:number)=>Frame,private readonly wetness:Wetness=coastPuddleAt,private readonly elevation?:Wetness){
  this.geometry.setAttribute('position',new T.BufferAttribute(this.positions,3).setUsage(T.DynamicDrawUsage));
  this.geometry.setAttribute('dropStyle',new T.BufferAttribute(this.styles,4).setUsage(T.DynamicDrawUsage));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,
   uniforms:{screenSize:{value:760}},
   vertexShader:`attribute vec4 dropStyle;uniform float screenSize;varying vec4 style;void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;style=dropStyle;
    gl_PointSize=clamp(screenSize*dropStyle.y/max(1.,-p.z),1.6,46.);}`,
   fragmentShader:`varying vec4 style;void main(){
    vec2 p=(gl_PointCoord-.5)*2.;
    float alpha;
    vec3 color;
    if(style.w>.5){
     float ring=length(p*vec2(1.,2.6));
     alpha=smoothstep(.61,.76,ring)*(1.-smoothstep(.82,1.,ring));
     color=vec3(.87,.86,.79);
    }else if(style.w<-.5){
     // A tapered ribbon at launch, then the same particles break into beads.
     float axis=p.x-style.z*(p.y+.25*p.y*p.y);
     float taper=mix(.11,.48,smoothstep(-.80,.72,p.y));
     float envelope=1.-smoothstep(.69,1.,abs(p.y));
     float streak=sin(p.y*28.+axis*12.);
     alpha=envelope*(1.-smoothstep(taper*.42,taper,abs(axis)))*(.94+.06*streak);
     color=mix(vec3(.48,.61,.65),vec3(1.,.96,.86),.66+.07*streak);
    }else{
     float r=length(vec2((p.x-style.z*p.y)*1.92,p.y));
     alpha=1.-smoothstep(.68,1.,r);
     float light=1.-smoothstep(.12,.55,length((p-vec2(-.07,-.28))*vec2(2.2,1.)));
     color=mix(vec3(.53,.65,.71),vec3(1.,.96,.87),.24+.76*light);
    }
    if(alpha*style.x<.04)discard;
    gl_FragColor=vec4(color,alpha*style.x);}`,
  });
  this.mesh=new T.Points(this.geometry,material);this.mesh.frustumCulled=false;this.mesh.visible=false;
  this.mesh.renderOrder=4;this.mesh.name=elevation?'wild-ridge-ford-wheel-spray':'coast-farm-wheel-spray';scene.add(this.mesh);
 }
 wheel(id:string,time:number,hit:Hit|null){
  if(!hit||hit.speed<5){this.previous.delete(id);return;}
  const was=this.previous.get(id);
  const from=was&&Math.abs(was.distance-hit.distance)<12?was:hit;
  this.previous.set(id,hit);
  if(time-(this.latest.get(id)??-100)<.066)return;
  const {water,t}=sweptPuddle(from,hit,this.wetness);
  if(water<.35)return;
  this.latest.set(id,time);this.bursts++;this.liveUntil=time+1.0;
  const local=this.sample(T.MathUtils.lerp(from.distance,hit.distance,t));
  const p=hit.surface.map((v,i)=>T.MathUtils.lerp(from.surface[i],v,t));
  if(this.elevation)p[1]=this.elevation(T.MathUtils.lerp(from.distance,hit.distance,t),T.MathUtils.lerp(from.x,hit.x,t));
  const rng=()=>{this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;};
  const strength=Math.min(1,hit.speed/47)*(.55+.45*water);
  const drops=Math.floor(11+strength*17);
  for(let i=0;i<drops;i++){
   const drop=this.drops[this.slot];this.slot=(this.slot+1)%CAPACITY;
   // A fan of heavy drops, not drifting mist: fast outward motion, a visible apex
   // and a hard landing. Keep forward momentum so the chase view sees the arc.
   // A smaller rebound crosses to the far side, even on a one-wheel hit.
   // The main sheet stays on the wet tyre side and carries larger droplets.
   const rebound=i%5===4,side=hit.side*(rebound?-1:1);
   const fan=(i*.61803398875)%1;
   const along=hit.speed*(.49+.42*rng())-.8;
   const out=(8.1+fan*10.5+rng()*3.3)*strength*side*(rebound?.84:1.);
   drop.x=p[0]+(rng()-.5)*.14;drop.y=p[1]+.062;drop.z=p[2]+(rng()-.5)*.20;
   drop.u=local.right.x*out+local.tangent.x*along;drop.w=local.right.z*out+local.tangent.z*along;
   drop.v=(3.8+fan*4.6+rng()*1.95)*(.57+.56*strength)*(rebound?.86:1.);
   drop.born=time;drop.flight=drop.v/GRAVITY;
   drop.size=i%3===0?.152+.095*rng():.059+.092*rng();
   drop.wetLanding=this.wetness(hit.distance+along*drop.flight,hit.x+out*drop.flight)>.42;
   drop.side=side;drop.jet=!rebound&&i%4===0&&strength>.46;
  }
 }
 update(time:number,pixels:number){
  if(time>=this.liveUntil){this.count=this.landed=0;this.mesh.visible=false;return;}
  let count=0,landed=0;
  for(const p of this.drops){
   const t=time-p.born;
   if(t<0||t>=p.flight+.12)continue;
   const landing=t>=p.flight;if(landing&&!p.wetLanding)continue;
   if(landing)landed++;
   const age=landing?(t-p.flight)/.12:0,along=Math.min(t,p.flight);
   const i=count*3,k=count*4;
   this.positions[i]=p.x+p.u*along;
   this.positions[i+1]=p.y+(landing?.01:p.v*t-GRAVITY*t*t);
   this.positions[i+2]=p.z+p.w*along;
   this.styles[k]=landing?.66*(1-age):.94-.18*(t/p.flight);
   const launch=p.jet&&!landing&&t<p.flight*.43;
   this.styles[k+1]=landing?p.size*(1.25+age*1.25):p.size*(launch?1.66:1);
   this.styles[k+2]=p.side*(!landing?(t<p.flight*.5?-.60:.59):0);
   this.styles[k+3]=launch?-1:Number(landing);
   count++;
  }
  this.count=count;this.landed=landed;this.mesh.visible=count>0;
  if(count===0)return;
  this.geometry.setDrawRange(0,count);this.geometry.attributes.position.needsUpdate=true;this.geometry.attributes.dropStyle.needsUpdate=true;
  (this.mesh.material as T.ShaderMaterial).uniforms.screenSize.value=pixels;
 }
 clear(){
  for(const p of this.drops)p.born=-100;
  this.previous.clear();this.latest.clear();this.mesh.visible=false;this.slot=this.count=this.bursts=this.landed=0;this.seed=81277;this.liveUntil=-1;
 }
 inspect(){return {particles:this.count,landings:this.landed,bursts:this.bursts,capacity:CAPACITY};}
}
