import {DoubleSide,Float32BufferAttribute,MathUtils,Mesh,ShaderMaterial,
 UniformsLib,UniformsUtils,Vector3,type Scene} from 'three';
import {point,rim,sample,water,fordBed} from './route';
import {riverX,waterY,type Land} from './land';
import type {Daybreak} from './daybreak';
import {cloudField,hillMist} from './clouds';
import {Faces,Props,rgb,spike,stone} from './mesh';

const {sin,cos,abs,min,max}=Math;
const {smoothstep:sm,lerp,clamp}=MathUtils;

// Stations increase upstream. A bend leaves the road almost perpendicular
// to it, so measure the distance to its actual path across the floodplain.
const outlet=[
 [4284,-184],[4279,-137],[4278,-105],[4291,-74],[4295,-50],[4314,-32],[4348,-26]
];
const channel=[
 [4295,-50],[4314,-32],[4348,-26],[4386,-24],[4430,0],[4462,22],[4505,36],
 [4550,30],[4605,41],[4664,29],[4730,0],[4770,-23],[4815,-38],[4855,-35],
 [4900,-48],[4934,-67],[4955,-93],[4976,-119]
];
export function streamAxis(s:number){
 const i=channel.findIndex(([at])=>at>=s);
 if(i<=0)return channel[i===0?0:channel.length-1][1];
 const [a,u]=channel[i-1],[b,v]=channel[i];
 const [a0,u0]=channel[max(i-2,0)], [b1,v1]=channel[min(i+1,channel.length-1)];
 const t=(s-a)/(b-a);
 return lerp(u,v,t*t*(3-2*t))+(b-a)*t*(1-t)*((1-t)*(v-u0)/(b-a0)-t*(v1-u)/(b1-a));
}
function distance(s:number,x:number){
 if(s>=4348)return abs(x-streamAxis(s));
 let d=Infinity;
 for(let i=1;i<outlet.length;i++){
  const [a,b]=outlet[i-1],[u,v]=outlet[i],l=u-a,h=v-b;
  const t=clamp(((s-a)*l+(x-b)*h)/(l*l+h*h),0,1);
  d=min(d,(s-a-t*l)**2+(x-b-t*h)**2);
 }
 return Math.sqrt(d);
}
function streamRadius(s:number){
 const pool=sm(s,4405,4445)*(1-sm(s,4460,4508));
 return 13+1.6*sin(.054*s)+2.1*cos(.026*s)+7*pool+4*(1-sm(s,4320,4380));
}

// Below the two fords the deep sheet divides between exposed bars of
// shingle. Water in the gaps between stones reaches the side channel
// without submerging the tyre contact patch on the high line.
function runnels(s:number,x:number,edge:number){
 const first=s<4500;
 const fan=first?sm(s,4380,4400)*(1-sm(s,4427,4445)):sm(s,4662,4687)*(1-sm(s,4728,4746));
 if(fan===0)return 0;
 const u=x-streamAxis(s),t=s-(first?4414:4708);
 const core=u+1.06*sin(.21*t)+.41*sin(.53*t);
 const split=first?1:-1;
 const width=2.55+.54*cos(t*.24)+1.25*sm(edge,-4,2);
 const fork=abs(core-split*(6.5+1.75*cos(.24*t)));
 return fan*max(1-sm(abs(core),width-1,width+1),
  .79*(1-sm(fork,.52,2.1)),.64*(1-sm(abs(core+split*5.34),.45,1.6)));
}

// The tyre contact patch and the mesh share the same wetness on all
// driveable gravel. Only the banks beyond it descend into deeper water.
export function riverBed(land:Land,s:number,x:number){
 const v=point(s,x),q=abs(x),edge=q-rim(s,Math.sign(x)),d=distance(s,x),w=streamRadius(s);
 const ripples=sin(1.4*s+.46*x)+.66*sin(.36*s-1.24*x)+.3*sin(.68*s+1.7*x);
 const shore=d-w+.68*ripples;
 const flow=1-sm(shore,-1.6,1.4);
 const wet=lerp(water(s,x),flow,sm(edge,0,2.8))*(1-sm(s,4962,4976));
 const braid=runnels(s,x,edge);
 if(edge>0){
  const soil=land.at(v.x,v.z);
  const lower=s<4348&&x<0;
  const slide=lower?sm(q,41,127):0;
  const pad=v.y-sample(s).bank*Math.sign(x)*edge;
  // Ease out of the upstream pool over the available fall. Carving the
  // same deep trough on both sides used to send the creek uphill here.
  const cut=(1.49+.12*sin(s*.047))*sm(edge,0,16);
  const inlet=x>0?sm(s,4420,4440):sm(s,4720,4750);
  const fall=x>0?.011*(s-4456):.019*(s-4768);
  const pool=pad-lerp(cut,clamp(fall,0,cut),inlet);
  const channelY=lerp(pool,waterY(v.z)-2.85,slide);
  const crest=sm(edge,0,1.55)*(1-sm(edge,2.5,9));
  const shelf=(.86+.44*sin(.12*s+.6*x)+.18*cos(.39*s))*crest;
  const beach=sm(shore,-1.2,3.4)*sm(edge,0,4)*(.34+.11*ripples);
  const top=max(channelY,soil+.32)+shelf*(1-max(wet,flow,braid))+beach*(1-wet);
  // Bury the patch under the surrounding land and the main river at the join.
  const bank=sm(edge,11,39+6*sin(s*.055)+4*cos(s*.105))*sm(shore,3,16);
  const ends=sm(edge,0,15)*max(1-sm(s,4204,4240),sm(s,4958,4976));
  const join=lower?1-sm(v.z,1918,1934):0;
  v.y=lerp(top,soil-1.1,max(ends,bank,join));
 }
 return {v,edge,shore,wet,ripples,braid};
}

const salt=(s:number,x:number)=>.5+.5*sin(x*17.22+s*4.19+sin(x*7.7+s*.93));
// Unwrap both the spill round the outlet and the two crossings along
// a single direction of flow. Also used to place wakes around real rocks.
export function currentAt(s:number,x:number,axis=streamAxis(s)){
 const turn=1-sm(s,4293,4335);
 return [s-4530+min(0,x)*turn,lerp(x-axis,4285-s,turn)];
}
function gravel(f:Faces,flow:number[],land:Land,s:number,x:number,axis:number,shelf?:number[]){
 const {v,edge,shore,wet,ripples,braid}=riverBed(land,s,x);
 const [u,vv]=currentAt(s,x,axis);
 flow.push(u,vv,wet);
 if(shelf){
  shelf.push(edge,shore,s,braid);
  return f.vertex(v,0xffffff);
 }
 const loam=sm(edge,-1.4,1.4);
 const dry=rgb(0xbbac90).clone().lerp(rgb(0xf1d7b2),.56+.25*sin(s*.03+x*.25)+.13*ripples);
 dry.lerp(rgb(0x8b8f77),loam*(.57+.22*sin(s*.18-x*.42)));
 // Pale, porous shingle over the shallowest part of each crossing.
 const spit=(1-sm(shore,-3,3))*(1-sm(edge,0,3));
 dry.lerp(rgb(0x749694),spit*(.53+.16*ripples));
 dry.lerp(rgb(0xbec5b6),spit*(.1+.21*cos(.59*x-s*.79)));
 const rapids=max(sm(s,4810,4920),s<4360?sm(-x,44,102):0);
 const crest=sm(sin(1.06*s-.76*x+.52*sin(x*1.32))+.63*sin(.28*s+.58*x),.68,1.6);
 const foam=.02+(.14+.27*loam)*crest+.29*rapids;
 const tone=rgb(0x217d88).clone().lerp(rgb(0x55babd),.45+.2*sin(x*.51+s*.17)+.18*ripples)
  .lerp(rgb(0xecfcf6),min(.95,foam));
 dry.lerp(tone,max(sm(wet,0,.38),.8*braid));
 const shade=.86-.14*loam+.065*salt(s,x)+.028*ripples*(1-wet)+.05*sin(s*.12+x*.38);
 return f.vertex(v,dry,shade);
}

// Exposed ledges at the cedar opening break the headwater into small cascades.
function headwater(p:Props,land:Land,s:number,side:number){
 const bar=streamAxis(s),b=streamRadius(s);
 const a=salt(s,side+44),kind=salt(s,3*side-7),c=sm(s,4820,4935);
 const x=bar+side*(b*(.84+.33*kind)+a*(5+14*c));
 const w=3+c*7+kind*4,h=w*(.65+a);
 if(x< -rim(s,-1)-w){
  const {v}=riverBed(land,s,x);
  v.y-=h*.14;
  p.put(v,w,h,1.2*w,kind>.5?0x687164:0x525954,4*a,stone,kind*.8-.39);
  if(a>.54&&kind>.22){
   const t=6+9*kind+c*12;
   v.y+=h*.34+t*.24;
   p.put(v,t*.44,t*.97,t*.47,kind>.68?0x284740:0x3d5939,3*kind,spike);
   v.y-=t*.26;
   p.put(v,t*.74,t*.54,t*.91,kind>.68?0x264635:0x34553c,4*kind,stone);
  }
 }
 if(s%4===0&&s>4840&&a>.34){
  const {v}=riverBed(land,s,bar+(kind-.5)*b*1.7),r=2+a*c*7;
  p.put(v,r,r*.68,r*.94,0x646d62,5*a,stone,kind*.5);
 }
}
function bars(p:Props,land:Land,s:number){
 for(const side of [-1,1]){
  if(s>4810)headwater(p,land,s,side);
  if(side<0&&s>4240&&s<4320){
   for(let x=-143;x< -42;x+=5){
    const {v,shore}=riverBed(land,s,x);
    if(shore< -8||shore>17)continue;
    const r=(2+5*salt(s,x))*(.64+.36*cos(.23*s+.14*x))*(shore<0?.65:1);
    p.put(v,r,r*.83,r*1.34,0x757768,s,stone,.34*sin(x));
   }
  }
  for(let row=0;row<6;row++){
   const frac=salt(s+side*3,row*9.2+.11);
   const span=row===0?1.04:row*4.5+1.3;
   const shift=span*(.86+frac*.86);
   const x=side*(rim(s,side)+shift);
   const {v,shore}=riverBed(land,s,x);
   let size=.62+salt(s,row+.4*side)**2*(row>2?4.35:1.91);
   if(row===0)size=min(shift*.94,size);
   if(shore<1)size*=row===0?.8:.23;
   if(s>4413&&s<4480&&side>0)size*=.34;
   if(frac<.28||sin(s*.082+side)+sin(s*.142+row*.8)<-.6)size*=.32;
   // At the two submerged edges break the surface in small, irregular
   // clusters. Keep them outside the contact line and below the first step.
   if(row===0&&water(s,x)>.22&&sin(.96*s)+.48*cos(s*.57)>.12){
    const r=min(shift,1.23);
    p.put(v,r,.86+.25*frac,r*1.32,0x445550,3*frac,stone,.2*frac);
    continue;
   }
   p.put(v,size,size*(.55+.34*frac),size*1.42,frac>.6?0x626861:frac>.3?0x777976:0xa59f91,4*frac,stone,frac*.6-.31);
  }
 }
}

// Low clumps leave the opposite channel visible over the near terrace.
function floodplainTrees(p:Props,land:Land){
 for(let x=1640;x<=2330;x+=6)for(let z=1740;z<=2030;z+=7){
  const u=x+5*sin(.47*z+x),v=z+6*cos(.41*x+z);
  const noise=sin(.041*u+.029*v)+cos(.037*v-.02*u)+.5*sin(x*z);
  if(noise<.59||abs(u-riverX(v))<56||!land.clear(new Vector3(u,0,v),70))continue;
  const y=land.at(u,v);
  const h=min(603-y,7+5*salt(x,z));
  if(h<3)continue;
  const r=h*(.68+.24*sin(x*4-v));
  p.put(new Vector3(u,y+h*.18,v),r,h,r*1.14,noise>1.4?0x284e41:0x485d3c,x,stone);
  if(noise>1.05)p.put(new Vector3(u+1,y+h*.39,v+1),r*.77,h*1.13,r*.71,0x284941,x,spike);
 }
}

// In metres along and across the creek. Increasing phase moves the fine
// white crests towards smaller stations, opposite the direction of travel.
function current(light?:Daybreak){
 return new ShaderMaterial({
  defines:light?{RIDGE_SHALLOWS:1}:{},
  side:DoubleSide,vertexColors:true,fog:true,
  uniforms:{...UniformsUtils.clone(UniformsLib.fog),seconds:{value:0},
   ...(light&&{sunDirection:{value:light.sun},weather:{value:light.weather}})},
  vertexShader:`
   #include <fog_pars_vertex>
   attribute vec3 flow;
   varying vec3 creek;
   varying vec3 bed;
   varying vec3 bank;
   void main(){
    creek=flow;
    bed=color;
    bank=position;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   #include <fog_pars_fragment>
   uniform float seconds;
   varying vec3 creek;
   varying vec3 bed;
   varying vec3 bank;
   #ifdef RIDGE_SHALLOWS
   ${cloudField}
   ${hillMist}
   // Flattened shingle in the same world coordinates on both sides of a
   // tile join. Fade sub-pixel stones before they start to shimmer.
   float fleck(vec2 uv){
    vec2 k=floor(uv),t=fract(uv)-.5;
    vec3 q=fract(k.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    vec2 h=fract((q.xx+q.yz)*q.zy);
    t+=(h-.5)*.36;
    float grain=length(t*vec2(.97,1.27));
    float mask=1.-smoothstep(.12,.24+.19*h.x,grain);
    return mask*(h.y-.5+.6*t.y)*(1.-smoothstep(.17,.78,max(fwidth(uv.x),fwidth(uv.y))));
   }
   #endif
   void main(){
    float s=creek.x+3.7*seconds;
    float x=creek.y;
    float ripple=sin(3.4*s+.88*sin(x*2.1+s*.82)+.7*cos(x*.84-s*.66));
    float patchiness=sin(.89*s+.37*x)+cos(.7*s+2.4*x);
    float fade=1.-smoothstep(.24,1.6,fwidth(s)+fwidth(x));
    float white=smoothstep(.68,.99,ripple)*smoothstep(.51,1.6,patchiness);
    float water=fade*creek.z;
    vec3 tone=mix(bed*(1.+.083*water*ripple),vec3(.84,.98,.95),.47*water*white);
    #ifdef RIDGE_SHALLOWS
     vec2 uv=mat2(.84,.54,-.54,.84)*bank.xz;
     float scatter=fleck(uv*vec2(1.9,2.3))+.86*fleck(uv.yx*5.7);
     float fan=sin(uv.y*.23+sin(uv.x*.086))+.62*sin(.48*uv.y+.1*uv.x);
     vec3 beach=mix(tone,tone.bgr*.94,.37)*(1.+.104*fan+.94*scatter);
     vec3 toEye=normalize(cameraPosition-bank);
     float glint=pow(max(dot(normalize(sunDirection.xz),normalize(-toEye.xz)),0.),8.);
     float streak=sin(1.6*s+.42*x+.31*sin(1.3*x)+.43*ripple);
     float sky=smoothstep(.13,.95,streak)*(.24+.76*glint);
     vec3 stream=tone*vec3(.49,.8,.83)+vec3(.074,.14,.168)*(1.-abs(toEye.y));
     stream+=water*(sky*vec3(.75,.56,.31)*weather.y+.27*white);
     beach*=mix(vec3(.66,.78,.88),vec3(1.08,1.,.93),weather.y);
     float edge=smoothstep(.02,.18,creek.z)*(1.-smoothstep(.18,.6,creek.z));
     tone=mix(beach,stream,smoothstep(.02,.56,creek.z))*(1.-edge*.32);
    #endif
    gl_FragColor=vec4(tone,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #ifdef RIDGE_SHALLOWS
     gl_FragColor.rgb=ridgeAir(gl_FragColor.rgb,bank);
    #else
     #include <fog_fragment>
    #endif
   }`
 });
}

export function floodplain(scene:Scene,land:Land,light?:Daybreak,stream?:ShaderMaterial){
 const f=new Faces(),p=new Props();
 // Densest across the drivable shallows. Only the left bank at the inlet
 // and outlet needs enough reach for the creek to leave the road entirely.
 const count=52,material=stream??current(light);
 if(!stream){floodplainTrees(p,land);p.flush(scene);}
 for(let start=fordBed[0];start<fordBed[1];start+=128){
  const end=min(start+128,fordBed[1]),flow:number[]=[];
  const shelf=stream?[] as number[]:undefined;
  for(let s=start;s<=end;s++){
   const reach=max(1-sm(s,4320,4380),sm(s,4840,4960));
   const left=rim(s,-1),right=rim(s,1),axis=streamAxis(s);
   for(let i=-count;i<=count;i++){
    const q=abs(i),b=i<0?left:right,t=max(0,q-18);
    const extra=i<0?reach*max(0,q-36)*6.8:0;
    const x=Math.sign(i)*(q<=18?b*q/18:b+t*(.7+.034*t)+extra);
    const k=gravel(f,flow,land,s,x,axis,shelf);
    if(s!==start&&i!==-count)f.pair(k-2*count-2,k-2*count-1,k-1,k);
   }
   if(!stream&&s!==end)bars(p,land,s);
  }
  const g=f.geometry();
  g.setAttribute('flow',new Float32BufferAttribute(flow,3));
  if(shelf)g.setAttribute('shelf',new Float32BufferAttribute(shelf,4));
  scene.add(new Mesh(g,material));
  p.flush(scene);
 }
 return (seconds:number)=>{material.uniforms.seconds.value=seconds;};
}
