import * as T from 'three';
import {point,sample,water} from './route';

// Keep spray and the surface readout on the same contact patch. Spray has
// its own short lifetime after exiting the water, but never starts on sand.
export function sprayAmount(s:number,x:number,speed:number){
 const wet=water(s,x);
 return T.MathUtils.smoothstep(wet,.12,.86)*T.MathUtils.smoothstep(speed,3,56);
}

const {sin,cos,min,max}=Math;
const V=T.Vector3;
const ageLimit=.19;
const hash=(k:number)=>.5+.5*sin(13.3*k+sin(k*8.7)*5.12);

// Fixed pool of short, ballistic fans from both axles. Emit at
// simulation time intervals, including the points between rendered frames.
// The particles keep their world position when the driver steers away.
export function wheelSpray(scene:T.Scene){
 const capacity=960;
 const grains=Array.from({length:capacity},()=>({
  origin:new V(),velocity:new V(),birth:-1,life:0,width:0,length:0,alpha:0
 }));
 const xyz=new T.BufferAttribute(new Float32Array(12*capacity),3).setUsage(T.DynamicDrawUsage);
 const color=new T.BufferAttribute(new Float32Array(16*capacity),4).setUsage(T.DynamicDrawUsage);
 const uv=[],ix=[];
 for(let i=0;i<capacity;i++){
  const j=i*4;ix.push(j,j+1,j+2,j+2,j+1,j+3);uv.push(-1,-1,1,-1,-1,1,1,1);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',xyz);g.setAttribute('color',color);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
 const m=new T.ShaderMaterial({
  depthWrite:false,transparent:true,vertexColors:true,side:T.DoubleSide,
  vertexShader:`
   varying vec4 tint;
   varying vec2 edge;
   void main(){
    tint=color;edge=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec4 tint;
   varying vec2 edge;
   void main(){
    float drop=1.-smoothstep(.12,1.,dot(edge,edge));
    gl_FragColor=vec4(tint.rgb,tint.a*drop);
    #include <colorspace_fragment>
   }`
 });
 m.forceSinglePass=true;
 const spray=new T.Mesh(g,m);spray.name='車輪濺水';spray.visible=false;spray.frustumCulled=false;
 scene.add(spray);
 const pos=new V(),up=new V(),axis=new V(),p=new V();
 let last=-1,lastS=0,lastX=0,cursor=0,until=0;
 function emit(s:number,x:number,heading:number,speed:number,time:number,amount:number,seed:number){
  const road=sample(s),h=road.h+heading;
  for(const side of [-1,1]){
   for(let i=0;i<18;i++){
    const axle=i%2?1.35:-1.46;
    point(s+axle*cos(heading)-side*1.04*sin(heading),x+axle*sin(heading)+side*1.04*cos(heading),.058,pos);
    const k=seed*107+i+side*41,wide=i<4,weight=hash(k+4);
    const a=grains[cursor++%capacity],w=(wide?.16+.12*weight:.012+.036*weight);
    const out=side*(.12+.28*hash(k))*speed,drag=speed*(.32+.4*hash(k+26));
    const lift=(wide?1.7+5*weight:1.1+11.4*hash(k-5))*amount;
    a.origin.copy(pos);
    a.velocity.set(cos(h)*out+sin(h)*drag,lift+road.g*drag+road.bank*out,sin(h)*out-cos(h)*drag);
    a.birth=time;a.life=ageLimit*(.54+.46*hash(k+8));
    a.alpha=amount*(wide?.33:.87);a.width=w;a.length=wide?.36+.24*weight:.038+.094*hash(k+63);
   }
  }
  until=time+ageLimit;
 }
 return (s:number,x:number,heading:number,speed:number,now:number)=>{
  if(now<=0||now<last||now-last>.22||Math.abs(s-lastS)>28){
   if(until>0)for(const a of grains)a.life=0;
   last=now;lastS=s;lastX=x;until=0;spray.visible=false;return;
  }
  if(s>4380&&s<4800&&now>last){
   for(let i=Math.floor(last*120)+1;i<=now*120;i++){
    const t=(i/120-last)/(now-last),at=lastS+(s-lastS)*t,side=lastX+(x-lastX)*t;
    const amount=sprayAmount(at,side,speed);
    if(amount>0)emit(at,side,heading,speed,i/120,amount,i);
   }
  }
  last=now;lastS=s;lastX=x;spray.visible=now<until;
  if(!spray.visible)return;
  const h=sample(s).h,dx=cos(h),dz=sin(h);
  let n=0;
  for(const a of grains){
   const t=now-a.birth;
   if(t<0||t>=a.life)continue;
   pos.copy(a.origin).addScaledVector(a.velocity,(1-Math.exp(-3.1*t))/3.1);
   pos.y-=4.905*t*t;
   const alpha=a.alpha*(1-T.MathUtils.smoothstep(t,.029,a.life));
   const stretch=min(1,.2+15*t);
   axis.copy(a.velocity).normalize().multiplyScalar(a.length*stretch);
   // Cross the travel direction so the fine fans flare to either side.
   const span=a.width*max(.5,stretch);
   up.set(-dx*axis.y,axis.x*dx+axis.z*dz,-dz*axis.y).normalize().multiplyScalar(span);
   for(let j=0;j<4;j++){
    p.copy(pos).addScaledVector(axis,j&1?1:-1).addScaledVector(up,j&2?1:-1);
    xyz.setXYZ(n,p.x,p.y,p.z);
    color.setXYZW(n,.76,.939,1,alpha);n++;
   }
  }
  g.setDrawRange(0,n/4*6);xyz.needsUpdate=color.needsUpdate=true;
 };
}
