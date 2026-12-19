import * as T from 'three';

type Foot={surface:number[];rear:boolean;side:number;onRoad:boolean};
const capacity=768,markLife=18;
const random=(s:number)=>(Math.imul(s,1664525)+1013904223)>>>0;

// A small, seamless density field shared by all four tyres. Two moving samples
// give the edges a different rate of breakup from the centre of a curl.
function vapour(){
 const n=128,pixels=new Uint8Array(n*n);
 let seed=921;
 for(const cells of [4,8,16,32,64]){
  const values=new Float32Array(cells*cells);
  for(let i=0;i<values.length;i++)values[i]=(seed=random(seed))/4294967296;
  const get=(x:number,y:number)=>values[(x%cells)+(y%cells)*cells];
  const {lerp,smoothstep}=T.MathUtils;
  for(let i=0;i<pixels.length;i++){
   const u=i%n*cells/n,v=Math.floor(i/n)*cells/n,x=Math.floor(u),y=Math.floor(v);
   const a=smoothstep(u-x,0,1),b=smoothstep(v-y,0,1);
   const t=lerp(lerp(get(x,y),get(x+1,y),a),lerp(get(x,y+1),get(x+1,y+1),a),b);
   pixels[i]+=Math.round(t*176/Math.sqrt(cells));
  }
 }
 const texture=new T.DataTexture(pixels,n,n,T.RedFormat);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;texture.needsUpdate=true;
 return texture;
}

const input=/* glsl */`
 attribute vec3 startAt,endAt,roadUp;
 attribute vec4 slip; // time, intensity, signed drift contribution, random phase
 uniform float now;
 varying vec2 uvLocal;
 varying float alpha;
`;

const vapourVertex=input+/* glsl */`
 varying vec4 field;
 varying float foot;
 void main(){
  float age=now-slip.x;
  float drift=max(0.,abs(slip.z)-1.);
  float life=.53+.18*drift+.14*slip.w;
  if(age<0.||age>=life||slip.y<=0.){gl_Position=vec4(2.,0.,0.,1.);return;}
  float t=age/life;
  float fan=smoothstep(0.,.68,t);
  vec3 n=roadUp;
  vec3 dir=normalize(endAt-startAt),across=normalize(cross(n,dir));
  vec3 mid=.5*(startAt+endAt);
  float seed=slip.w;
  vec3 rnd=fract(vec3(11.43,34.57,69.79)*seed);
  float sweep=age*(1.-.48*t);
  mid+=dir*sweep*(2.2+3.6*rnd.x);
  mid+=across*(sign(slip.z)*(.103+sweep*(.87+1.05*drift))+
    sweep*(rnd.y-.5)*2.45);
  float width=(.34+.59*fan+.16*drift)*(.81+.46*rnd.x);
  float reach=(1.05+.56*fan)*(.83+.33*rnd.y);
  vec2 q=position.xy;
  foot=position.z;
  float roll=age*(.38+1.3*rnd.z);
  if(foot>.5){
   // Thin spreading layer conforming to the local pitch and crossfall.
   mid+=dir*q.x*reach+across*q.y*width+n*.012;
  }else{
   // Upright cross-section with its bottom on the tyre plane. The projected
   // width changes continuously from side view to looking down the track.
   vec3 eye=normalize(cameraPosition-mid);
   vec3 axis=normalize(cross(n,eye));
   float along=dot(axis,dir);
   float span=sqrt(mix(width*width,reach*reach,along*along));
   float height=(.44+.70*fan+.15*drift)*(.72+.57*rnd.z);
   mid+=axis*(span*q.x)+n*(height*(q.y*.5+.5)+roll*t*.45);
   mid+=across*roll*(q.y+1.)*(rnd.y-.5);
  }
  uvLocal=q;
  field=vec4(seed,roll,t,rnd.z);
  alpha=slip.y*(.83+.35*seed)*(1.-smoothstep(.06,.99,t))*
    smoothstep(1.1,3.8,distance(mid,cameraPosition));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(mid,1.);
 }`;
const vapourFragment=/* glsl */`
 uniform sampler2D cloud;
 varying vec2 uvLocal;
 varying float alpha,foot;
 varying vec4 field;
 void main(){
  vec2 q=uvLocal;
  vec2 uv=q*vec2(.33,.26)+field.xw;
  float grain=texture2D(cloud,uv+vec2(.09,-.25)*field.y).r*.69+
    texture2D(cloud,uv.yx*2.13+vec2(-.12,.16)*field.y).r*.31;
  float density=smoothstep(.23,.77,grain);
  float falloff=1.-smoothstep(.04,.97,dot(q,q)+(.47-density)*.48);
  float weight=falloff*alpha*(.24+.92*density);
  vec3 grey=mix(vec3(.49,.51,.55),vec3(.95,.92,.89),.56+.26*q.y+.15*density);
  if(foot>.5){
   // A thin wake over the rubber that disperses before the lifted smoke.
   grey=vec3(.59,.61,.65);
   weight*=.35*(1.-smoothstep(.04,.5,field.z));
  }else{
   weight*=.55*smoothstep(-1.,-.62,q.y);
  }
  gl_FragColor=vec4(grey,weight);
 }`;

const markVertex=input+/* glsl */`
 void main(){
  float age=now-slip.x;
  if(age<0.||age>=${markLife}.||slip.y<=0.){gl_Position=vec4(2.,0.,0.,1.);return;}
  vec3 side=normalize(cross(roadUp,endAt-startAt));
  vec3 p=mix(startAt,endAt,.5+.51*position.x)+side*position.y*.16;
  alpha=sqrt(slip.y)*.66*(1.-smoothstep(14.,${markLife}.,age));
  uvLocal=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;
const markFragment=/* glsl */`
 varying vec2 uvLocal;
 varying float alpha;
 void main(){
  float x=abs(uvLocal.y);
  float stripes=1.-.18*(1.-smoothstep(0.,.09,abs(x-.31)));
  gl_FragColor=vec4(.066,.061,.081,alpha*stripes*(1.-smoothstep(.51,1.,x)));
 }`;

// The two draws use the same distance-spaced contact segments. A growing
// segment stays attached to its tyre, even between two low frame-rate samples.
export function tireWake(scene:T.Scene){
 const now={value:0},cloud=vapour();
 const attr=(n:number)=>new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
 const startAt=attr(3),endAt=attr(3),roadUp=attr(3),slip=attr(4);
 const attributes={startAt,endAt,roadUp,slip};
 function batch(smoke:boolean){
  const geo=new T.InstancedBufferGeometry();
  const quad=[-1,-1,0,1,-1,0,1,1,0,-1,1,0];
  geo.setAttribute('position',new T.Float32BufferAttribute(smoke?
   [...quad.map((v,i)=>i%3===2?1:v),...quad]:quad,3));
  geo.setIndex(smoke?[0,1,2,0,2,3,4,5,6,4,6,7]:[0,1,2,0,2,3]);
  for(const [key,a] of Object.entries(attributes))geo.setAttribute(key,a);
  geo.instanceCount=0;
  const mat=new T.ShaderMaterial({
   uniforms:{now,cloud:{value:cloud}},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:smoke?vapourVertex:markVertex,fragmentShader:smoke?vapourFragment:markFragment
  });
  mat.forceSinglePass=true;
  const m=new T.Mesh(geo,mat);
  m.name=smoke?'tire-smoke':'tire-marks';
  m.renderOrder=smoke?3:1;m.frustumCulled=false;m.visible=false;scene.add(m);
  return m;
 }
 const smoke=batch(true),marks=batch(false);
 const wheels=Array.from({length:4},()=>({
  anchor:new T.Vector3(),tip:-1,linked:false,seed:0,spacing:0
 }));
 const point=new T.Vector3();
 let total=0,last=-Infinity;
 function clear(){
  total=0;now.value=0;last=-Infinity;
  smoke.visible=marks.visible=false;
  smoke.geometry.instanceCount=marks.geometry.instanceCount=0;
  wheels.forEach((w,i)=>{w.tip=-1;w.linked=false;w.seed=90371*(i+1)});
 }
 clear();
 function update(time:number,speed:number,lock:number,slide:number,feet:readonly Foot[],up:T.Vector3,wet:number){
  if(time<now.value)clear();
  const dt=time-now.value;now.value=time;
  let changed=false;
  for(const c of feet){
   const w=wheels[(c.rear?0:2)+(c.side>0?1:0)];
   const drift=c.rear?Math.abs(slide):0;
   const stress=Math.max(lock,drift)*T.MathUtils.smoothstep(speed,3,12);
   if(!c.onRoad||stress<.012){w.linked=false;continue}
   point.fromArray(c.surface);
   let travel=w.anchor.distanceTo(point);
   if(!w.linked||travel>12||dt>.13){
    w.anchor.copy(point);w.tip=-1;w.linked=true;continue;
   }
   const rate=Math.max(speed,1);
   while(travel>.015){
    if(w.tip<0){
     w.tip=total++%capacity;
     w.seed=random(w.seed);
     w.spacing=.71+.57*w.seed/4294967296;
     w.seed=random(w.seed);
     startAt.setXYZ(w.tip,w.anchor.x,w.anchor.y,w.anchor.z);
    }
    const i=w.tip,step=Math.min(w.spacing,travel);
    const t=step/travel;
    endAt.setXYZ(i,T.MathUtils.lerp(w.anchor.x,point.x,t),T.MathUtils.lerp(w.anchor.y,point.y,t),
     T.MathUtils.lerp(w.anchor.z,point.z,t));
    roadUp.setXYZ(i,up.x,up.y,up.z);
    // More load on the outside rear wheel. Release just enough visible
    // smoke to signal a slide before the tail reaches full yaw.
    const load=c.rear?1+.18*c.side*slide:.64;
    const amount=Math.sqrt(stress)*(.79+.21*stress)*(1-.84*wet)*load;
    slip.setXYZW(i,time-(travel-step)/rate,amount,c.side*(1+drift),w.seed/4294967296);
    changed=true;
    if(step===w.spacing){
     w.anchor.lerp(point,t);w.tip=-1;
    }
    travel-=step;
   }
  }
  if(changed){
   last=time;
   for(const a of Object.values(attributes))a.needsUpdate=true;
   smoke.geometry.instanceCount=marks.geometry.instanceCount=Math.min(total,capacity);
  }
  marks.visible=time-last<markLife;
  smoke.visible=time-last<.86;
 }
 return {update,clear};
}
