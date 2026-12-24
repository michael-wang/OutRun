import * as T from 'three';
import {bridgePoint,windowAt,type Land} from './land';
import {fallsAxis} from './relief';
import {Faces} from './mesh';
import {seed,type Grove} from './ravine-grove';
import type {CliffLight} from './cliff-light';
import type {Daybreak} from './daybreak';
import {cloudField,hillMist} from './clouds';
import {point,rim,sample} from './route';
import {plot} from './plots';

const {sin,cos,min,max,abs}=Math;
const {smoothstep:sm}=T.MathUtils;
const level=bridgePoint(0,0).y;
const at=bridgePoint;

function wall(scene:T.Scene,land:Land,g:Grove,art:CliffLight){
 // Build the broken shelves down to the same tributary as the H2 face.
 // Retreat into the original mesh at every edge and leave a cut for water.
 const f=new Faces(),rows=136;
 for(let x=22;x<=472;x+=3){
  for(let j=0;j<rows;j++){
   const a=40+3*j,q=at(a,x),u=463-a;
   const y=land.at(q.x,q.z)-level,d=abs(x-fallsAxis(u,134,true));
   const lip=windowAt(a,108,380,64)*windowAt(x,55,423,31);
   const wet=1-sm(d,17,46);
   const fold=.13*x+.016*y+sin(.043*a);
   const bed=.177*(y+.46*x+5*sin(.057*x+.029*a));
   const tooth=sin(fold)+.63*sin(2.1*fold+.62*bed)+.38*sin(3.97*fold-.06*y);
   const bench=sm(sin(bed+.44*sin(fold)),.24,.71);
   const lift=(1-.93*wet)*(6.9+2.89*tooth+5.1*bench+1.69*sin(2.3*bed));
   const v=at(a-lip*lift,x,y+lip*(1+1.6*bench)-5*(1-lip));
   const moss=cos(.021*y+.075*x)+.53*sin(.088*a-.12*x);
   const light=(.61+.12*tooth+.42*bench+.1*cos(x*.35-y*.047))*(1-.33*wet);
   const tint=wet>.6?0x3b5159:moss>.76?0x495848:bench>.43?0x706c60:0x50595c;
   const n=f.vertex(v,tint,light);
   if(j&&x>22)f.pair(n-rows-1,n-rows,n-1,n);
   if(lip<.4||d<41||y< -145||!land.clear(v,8))continue;
   const k=7.41*x+j*3.212;
   // Moss and wind-pruned crowns grow on shelves, never on the water.
   if(j%2||moss<.58||seed(k+8)<.21||bench<.28)continue;
   const r=2.25+4.67*seed(k);
   const b=at(a-lift*lip+.16*r,x,y+r*.23);
   g.crown(b,r,k);
   if(seed(k-2)>.86)g.pine(v,r*2.13,k);
   else g.scrub(b,r*.88,k+.9);
  }
 }
 f.flush(scene,art.shale);g.flush();
}

// The different channels follow the rock, peel away from two overhangs,
// then flare at the ledges. The coordinates are in metres along the fall.
// Axis, half width, start of the rounded lip, first downhill station.
export const strands=[[131,7.41,126,146],[145,4.65,127,143],[116,2.17,138,154],[156,1.97,151,151],[138,1.3,207,207]] as const;
export function cascadePoint(land:Land,axis:number,radius:number,top:number,u:number,t:number){
 const arc=sm(u,top,top+22);
 const flare=1+.29*sin(.045*u+axis)+.48*sm(u,268,342);
 const drift=.56*sin(.15*u+axis+3*t)+.24*sin(u*.38+t*7);
 const width=arc*radius*flare*(1+.214*sm(u,188,252)+.25*sm(u,310,442));
 const x=fallsAxis(u,axis,true)+width*t+drift;
 const toe=463-u,rock=at(toe,x);
 const fall=sm(u,145,183)*(1-sm(u,205,248));
 const throwOut=arc*(4.7+6*fall+5*sm(u,152,238)+1.38*cos(3*t+.045*u));
 const depth=land.at(rock.x,rock.z)-level;
 return at(toe-throwOut,x,depth+3.5-4.8*(1-arc)-3.29*sm(u,432,466));
}

function cataract(scene:T.Scene,land:Land,light:Daybreak,grain:T.Texture,clock:{value:number}){
 const xyz:number[]=[],flow:number[]=[],ix:number[]=[];
 for(const [axis,radius,top,source] of strands){
  let distance=0,last:T.Vector3|undefined;
  for(let u=source;u<477;u+=2){
   const center=cascadePoint(land,axis,radius,top,u,0);
   if(last)distance+=last.distanceTo(center);
   for(let i=-8;i<=8;i++){
    const t=i/8,k=xyz.length/3;
    const v=cascadePoint(land,axis,radius,top,u,t);
    xyz.push(v.x,v.y,v.z);
    flow.push(t,radius,distance,axis);
    if(last&&i> -8)ix.push(k-18,k-17,k-1,k-17,k,k-1);
   }
   last=center;
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('flow',new T.Float32BufferAttribute(flow,4));geo.setIndex(ix);
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  uniforms:{sunDirection:{value:light.sun},weather:{value:light.weather},grainMap:{value:grain},clock},
  vertexShader:`
   attribute vec4 flow;
   varying vec4 ribbon;
   varying vec3 bank;
   void main(){
    ribbon=flow;bank=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:cloudField+hillMist+`
   uniform sampler2D grainMap;
   uniform float clock;
   varying vec4 ribbon;
   varying vec3 bank;
   void main(){
    float seed=ribbon.w;
    float x=ribbon.x*ribbon.y;
    float drop=ribbon.z;
    float path=drop-23.*clock;
    vec2 uv=vec2(x*.035+seed*.19,path*.0038);
    vec4 streak=texture2D(grainMap,uv);
    vec4 thread=texture2D(grainMap,vec2(x*.114+.094*streak.g,(drop-clock*27.)*.0047));
    vec4 splash=texture2D(grainMap,vec2(.063*x+streak.g*.04,path*.026));
    float fine=.38*streak.a+.62*thread.g;
    float feather=abs(ribbon.x)+.74*(streak.r-.5)+.44*(fine-.46);
    float alpha=1.-smoothstep(.55,1.11,feather);
    float ledge=1.-smoothstep(0.,29.,abs(bank.y-926.));
    float spindrift=ledge*.19+.14*(1.-smoothstep(800.,875.,bank.y));
    float foam=smoothstep(.29,.68,.4*streak.g+.28*thread.r+.24*fine+.26*splash.g+spindrift-.14*feather);
    vec3 water=mix(vec3(.048,.191,.242),vec3(.43,.756,.798),foam);
    water=mix(water,vec3(.95,1.,.97),smoothstep(.5,.945,foam+fine-.5));
    water+=vec3(.34,.35,.31)*smoothstep(.66,.84,splash.g)*foam;
    water*=mix(vec3(.54,.78,.87),vec3(1.31,1.12,.92),smoothstep(.25,.79,streak.r+bank.y*.001-.9));
    gl_FragColor=vec4(water,alpha*mix(.46,1.,foam)*smoothstep(0.,17.,drop));
    #include <colorspace_fragment>
    gl_FragColor.rgb=ridgeAir(gl_FragColor.rgb,bank);
   }`
 });
 const mesh=new T.Mesh(geo,material);mesh.name='雙瀑';mesh.renderOrder=2;scene.add(mesh);
}

// Each billow stays at its own depth. Only its noise field drifts. Use
// the race clock so stopping, restarting and reduced motion all agree.
function vapour(scene:T.Scene,grain:T.Texture,clock:{value:number}){
 const xyz:number[]=[],layers:number[]=[],ix:number[]=[];
 function puff(x:number,z:number,y:number,w:number,h:number,angle:number,bias:number,k:number){
  const n=xyz.length/3;
  for(const v of [-1,1])for(const u of [-1,1]){
   const vtx=at(x+w*u*cos(angle),z+w*u*sin(angle),y+h*v);
   xyz.push(...vtx.toArray());layers.push(u,v,k,bias);
  }
  ix.push(n,n+1,n+2,n+1,n+3,n+2);
 }
 for(let i=0;i<25;i++){
  const k=i*7.93;
  const y=22-i*5+13*cos(k);
  puff(137-.34*i-2.4*i+7*sin(k),123+21*cos(k+.3),y,
   26+22*seed(k),23+27*seed(k+.2),.42+1.1*seed(k+9),.38,k);
 }
 for(let i=0;i<13;i++){
  const k=11.71*i;
  puff(77-i*7,94+35*cos(k*.71),-74+22*sin(k),58,38,1.36+.54*cos(k),.24,k);
 }
 // Wisps below the nearest crown tops leave open gaps down to the fog bank.
 for(let i=0;i<14;i++){
  const k=4.78*i;
  puff(-156+i*24,-63-41*seed(k),-60-53*seed(k+2),85,27,.48*sin(k),.28,k);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('layer',new T.Float32BufferAttribute(layers,4));g.setIndex(ix);
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{grainMap:{value:grain},clock},
  vertexShader:`
   attribute vec4 layer;
   varying vec4 eddy;
   void main(){
    eddy=layer;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   uniform sampler2D grainMap;
   uniform float clock;
   varying vec4 eddy;
   void main(){
    vec2 p=eddy.xy;
    vec2 uv=p*.26+vec2(.015*clock,.009*clock)+eddy.z;
    vec3 gust=texture2D(grainMap,uv).rgb;
    float curl=texture2D(grainMap,uv*2.72+.017*clock+.1*gust.g).r;
    float contour=dot(p,p)+.39*(curl-.5)+.44*(gust.r-.5);
    float fade=(1.-smoothstep(.04,1.,contour))*(1.-smoothstep(.76,1.,max(abs(p.x),abs(p.y))));
    float veil=smoothstep(.29,.68, .44*curl+.56*gust.r+.34*(gust.g-.5));
    gl_FragColor=vec4(mix(vec3(.32,.51,.648),vec3(.92,.98,1.),veil),eddy.w*fade*(.26+veil));
    #include <colorspace_fragment>
   }`
 });
 const mist=new T.Mesh(g,m);mist.name='風口・飛沫';mist.renderOrder=3;scene.add(mist);
}

function approaches(scene:T.Scene,land:Land,g:Grove,art:CliffLight){
 const face=new Faces();
 // The road was cut into a stratified shoulder just after the anchorage.
 // Taper it back down before the tea fields; the chevrons sit in front.
 for(let s=9160;s<=9406;s+=2){
  const crest=windowAt(s,9206,9348,43);
  const rise=crest*(10+3.1*sin(s*.088)+2*cos(s*.24)+1.02*cos(s*.69));
  for(let j=0;j<9;j++){
   const fold=sin(s*.203+j*.59)+.65*cos(s*.068+j*1.28)+.46*cos(s*.53-j);
   const slip=1.24*fold+1.36*(j%3===0?1:0);
   const x=rim(s,1)+6.1+1.53*j+slip+7*sm(j,6,8);
   const v=point(s,x);
   const soil=land.at(v.x,v.z);
   const high=v.y+rise*sm(j,0,6)+.76*fold;
   v.y=T.MathUtils.lerp(soil-2,high,crest*sm(j,0,2)*(1-sm(j,6,8)));
   const n=face.vertex(v,j%3?0x686e62:0x494f46,.67+.15*fold+.21*cos(s*.172+j*.7));
   if(s>9160&&j)face.pair(n-10,n-9,n-1,n);
   if(j===6&&crest>.42){
    const k=s*3.68;
    g.scrub(v,3.44+seed(k+5),k);
    if(seed(k)>.48)g.tree(v,6+seed(k+7)*8.9,k);
    if(seed(k+13)>.67)g.pine(v,13+seed(k)*11,k);
   }
  }
 }
 face.flush(scene,art.shale);g.flush();
 for(let s=7930;s<9620;s+=3){
  if(s>8798&&s<9176)continue;
  const k=3.117*s,exit=s>9160;
  const clusters=sin(s*.088)+.65*sin(s*.027+1.6)+.43*cos(s*.152);
  // Across the open shoulder keep the crown tips below the distant span.
  for(const side of [-1,1]){
   const lee=side>0&&exit,near=plot(land,s,side,3.25+seed(k+side));
   const margin=side===-1&&s>=8390&&s<8620||lee&&s>=9180&&s<9315;
   if(!margin&&clusters>-.53){
    const r=seed(k-3.2);
    g.reed(near,1.12+.68*r,k);
    if(r>.45)g.scrub(plot(land,s,side,4.57),1.75+.74*r,k);
   }
   if(!exit&&s<8370&&side<0)continue;
   if(s>8430&&side>0&&s<8798||lee){
    if(clusters>-.87)g.ledge(plot(land,s,side,6.78),3.7,3.26+1.76*seed(k+2),4.84,sample(s).h,.28*cos(s));
    if(!margin)g.fern(plot(land,s,side,6.1),1.89+seed(k+4),k);
   }
   for(const d of [9,17,28,43]){
    if(side>0&&(s<7960||s>=8140&&s<=8180)&&d>=17)continue;
    const t=k+side*9+d*1.12;
    const root=plot(land,s+1.4*cos(t),side,d+1.7*seed(t+2));
    const gap=root.y-sample(s).y;
    if(lee&&s<9370&&d<17||side<0&&s>=8370&&s<=8460&&(d<=17||s<=8380))continue;
    if(gap< -74||!land.clear(root,d<12?1:5)||clusters+.95*seed(t)<-.25)continue;
    const h=lee?8.6+10.5*seed(t):min(13+seed(t)*8,(side>0?1.6:2.2)-gap);
    if(h<3.1||s>=9390&&s<9530&&side>0&&d>18&&gap> -12)continue;
    if(lee&&s<9370&&d>28&&seed(t)>.61)g.pine(root,h*1.27,t);
    else if(h>8&&d>=17)g.tree(root,h,t);
    else g.scrub(root,min(5,h),t);
   }
  }
  if(s%210===1)g.flush();
 }
 // Seen in profile through the cables. Put these crowns on the far lip,
 // below the tea road, clear of the old gate and the sightline to the mill.
 for(let s=9390;s<9790;s+=4)for(const d of [22,30,43,65]){
  const k=s*3.71+d*6.2;
  if(sin(.057*s)+cos(.038*s+.04*d)+seed(k)<.06)continue;
  const p=plot(land,s+3*seed(k+5),-1,d+4*seed(k+1));
  const gap=sample(s).y-p.y;
  if(gap<6||gap>196||!land.clear(p,9))continue;
  const r=min(6.1+seed(k+6)*6.8,gap*.57);
  p.y+=.23*r;
  g.crown(p,r,k);
  if(seed(k)>.52&&gap>15)g.pine(p,min(gap-1,r*1.6),k);
 }
 g.flush();
}

export function windCliff(scene:T.Scene,land:Land,g:Grove,art:CliffLight,light:Daybreak,grain:T.Texture){
 const clock={value:0};
 wall(scene,land,g,art);
 approaches(scene,land,g,art);
 cataract(scene,land,light,grain,clock);vapour(scene,grain,clock);
 return (seconds:number)=>{clock.value=seconds;};
}
