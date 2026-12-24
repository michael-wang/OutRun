import * as T from 'three';
import {bridgePoint,type Land} from './land';
import {bridge,rim,sample} from './route';
import {Faces,Props} from './mesh';
import {morningMaterial} from './morning';
import type {Daybreak} from './daybreak';

const {abs,PI}=Math;
const [start,end]=bridge;
const half=(end-start)/2,head=sample(start).h;
const offset=rim(start,1)+1.56;
const saddle=half-28;
const vermilion=0xc94a2f,edge=0xf67a43,red=0x8d3125,oxblood=0x5c2826;
const plate=0x425358,zinc=0xb0bdad,ivory=0xf3d591;

// Metres from the middle of the level deck. Outside the towers the
// backstays lead straight to a retaining block sunk into each abutment.
export function cableHeight(along:number){
 const d=abs(along);
 return d<=saddle?4.6+24.84*(d/saddle)**2:29.44+(2-29.44)*(d-saddle)/(half-saddle);
}
export const bridgeOrigin=bridgePoint(0,0);
export const bridgeAxis=new T.Vector4(bridgeOrigin.x,bridgeOrigin.z,Math.sin(head),-Math.cos(head));

// Project the sunward hanger and cable onto both the body and the pavement.
// These wires are much narrower than one texel of the landscape shadow map.
export const bridgeShade=/* glsl */`
 uniform vec4 spanAxis;
 float spanSun(vec3 p,vec3 sun){
  vec2 rel=p.xz-spanAxis.xy;
  vec2 right=vec2(-spanAxis.w,spanAxis.z);
  float across=dot(rel,right),along=dot(rel,spanAxis.zw);
  float segment=(${offset}-across)/max(dot(sun.xz,right),.3);
  float s=along+segment*dot(sun.xz,spanAxis.zw);
  float h=p.y-${bridgeOrigin.y.toFixed(2)}+segment*sun.y;
  float tower=abs(s)-${saddle.toFixed(1)};
  float cable=4.6+24.84*pow(abs(s)/${saddle.toFixed(1)},2.);
  if(tower>0.)cable=29.44-.98*tower;
  float rod=abs(mod(s+3.5,7.)-3.5);
  float aa=clamp(fwidth(s)*.64,.09,1.);
  float d=abs(cable-h);
  float stroke=(1.-smoothstep(.05,.16+aa,rod))*(1.-smoothstep(-.4,.2,h-cable))*.47;
  float wire=(1.-smoothstep(.17,.39+aa,d))*.65;
  float leg=(1.-smoothstep(1.11,1.64+aa,abs(tower)))*.71;
  float valid=(1.-smoothstep(8.1,9.3,abs(across)))*(1.-smoothstep(174.,178.,abs(along)));
  return 1.-max(max(stroke,wire),leg)*valid;
 }
`;

function enamel(light:Daybreak,grain:T.Texture){
 const m=morningMaterial(false,light),base=m.onBeforeCompile;
 m.customProgramCacheKey=()=>'ridge-bridge-enamel';
 m.onBeforeCompile=(shader,renderer)=>{
  base.call(m,shader,renderer);
  shader.uniforms.grainMap={value:grain};
  shader.fragmentShader='uniform sampler2D grainMap;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=worldPoint;
   vec3 n=normalize(normal*mat3(viewMatrix));
   vec3 eye=normalize(cameraPosition-p);
   float close=1.-smoothstep(50.,520.,length(cameraPosition-p));
   vec2 uv=vec2(p.x*.23+p.z*.16,p.y*.092+p.z*.04);
   vec3 grit=texture2D(grainMap,uv).rgb;
   float damp=smoothstep(.47,.76,grit.r+.22*(grit.g-.5));
   float rim=pow(1.-clamp(dot(n,eye),0.,1.),3.);
   float spec=pow(max(dot(n,normalize(eye+sunDirection)),0.),39.);
   float red=smoothstep(.03,.24,diffuseColor.r-diffuseColor.b);
   outgoingLight*=1.+(.26*(grit.g-.5)-.26*damp)*close;
   outgoingLight+=vec3(.14,.046,.017)*red*(.64+.38*n.y);
   outgoingLight+=vec3(.94,.69,.36)*(.44*spec+.083*rim)*weather.y;
   #include <opaque_fragment>`);
 };
 return m;
}

// The crosswind blows from the falls towards the open gorge. Keep the
// inlet fixed to its bridle and let a small ripple travel down the cloth.
function windsock(group:T.Group,light:Daybreak,poles:Props,tube:T.BufferGeometry){
 const post=(y:number)=>bridgePoint(-half,-11.32,y);
 poles.beam(post(2.2),post(9.28),.165,zinc,tube);
 poles.beam(post(2.2),post(3.11),.33,plate,tube);
 const ring=(u:number,a:number)=>{
  const r=.55-.33*u;
  return bridgePoint(-half+Math.sin(a)*r+.56*u,-12.12-u*3.92,9+.08*u-.61*u*u+r*Math.cos(a));
 };
 const fabric=new Faces();
 for(let j=0;j<12;j++){
  const a=j*PI/6,b=a+PI/6;
  if(j%4===0)poles.beam(post(9),ring(0,a),.048,plate,tube);
  poles.beam(ring(0,a),ring(0,b),.06,ivory,tube);
  for(let i=0;i<20;i++){
   const u=i/20,v=(i+1)/20;
   fabric.quad(ring(u,a),ring(u,b),ring(v,a),ring(v,b),i%8<4?0xff501c:0xfff5d7,.84+.32*Math.cos(a));
  }
 }
 const material=morningMaterial(true,light),base=material.onBeforeCompile;
 const time={value:0};
 material.customProgramCacheKey=()=>'ridge-windsock';
 material.onBeforeCompile=(shader,renderer)=>{
  base.call(material,shader,renderer);
  shader.uniforms.breeze=time;
  shader.uniforms.mouth={value:bridgePoint(-half,-12.12,9)};
  shader.uniforms.axis={value:bridgeAxis};
  shader.vertexShader='uniform float breeze;uniform vec3 mouth;uniform vec4 axis;\n'+shader.vertexShader
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float t=clamp(dot(position.xz-mouth.xz,vec2(axis.w,-axis.z))/3.92,0.,1.);
    transformed.y+=t*(.21*sin(breeze*5.-t*7.)+.29*sin(breeze*2.-t*2.1));
    transformed.xz+=axis.zw*(.28*t*sin(breeze*3.1-t*5.));`);
 };
 fabric.flush(group,material);
 return (seconds:number)=>{time.value=seconds;};
}

export function windBridge(scene:T.Scene,land:Land,light:Daybreak,grain:T.Texture,concrete:T.Material){
 const structure=new Props(),detail=new Props(),footings=new Props();
 const group=new T.Group();group.name='風口吊橋';scene.add(group);
 const tube=new T.CylinderGeometry(.5,.5,1,10);
 const at=bridgePoint;
 const box=(batch:Props,s:number,x:number,h:number,w:number,y:number,l:number,c:number)=>
  batch.put(at(s,x,h),w,y,l,c,head);
 const rope=(a:T.Vector3,b:T.Vector3,d:number,c:number)=>detail.beam(a,b,d,c,tube);
 for(const sign of [-1,1]){
  const s=sign*saddle;
  // Deep diaphragms and the open diamond brace let the factory chimney
  // remain in the window between the two lower legs.
  for(const y of [13.8,27.1]){
   box(structure,s,0,y,offset*2,1.26,1.96,red);
   for(const high of [-1,1]){
    box(detail,s,0,y+high*.67,offset*2,.17,2.38,high>0?edge:vermilion);
    box(detail,s,0,y+high*.43,offset*2,.12,2.06,vermilion);
   }
   for(let i=-7;i<=7;i++)box(detail,s,i,y,.09,1.21,2.09,vermilion);
  }
  for(const side of [-1,1]){
   const x=side*offset;
   // An inset web, folded flanges and bolted splice plates catch side light.
   box(structure,s,x,14.7,1.86,32.6,2.42,red);
   box(detail,s,x-side*.94,14.5,.09,31.6,1.89,vermilion);
   for(const lip of [-1,1]){
    box(detail,s+lip*1.26,x,14.6,2.19,32.44,.17,vermilion);
    box(detail,s-1.37,x+lip*.86,14.6,.13,32.42,.1,edge);
    box(detail,s-1.36,x+lip*.49,14.6,.16,32.4,.07,red);
   }
   for(const h of [1.32,6.91,12.44,18.53,24.47,28.67]){
    box(detail,s,x,h,2.09,.55,2.86,red);
    box(detail,s,x,h+.31,2.3,.12,2.99,edge);
    box(detail,s,x,h-.34,2.3,.16,2.99,oxblood);
    for(let i=-2;i<=2;i++)box(detail,s-1.46,x+i*.385,h,.119,.118,.093,zinc);
   }
   box(structure,s,x,30.94,2.31,.5,3.45,vermilion);
   box(detail,s,x,31.26,2.56,.18,3.67,ivory);
   box(detail,s,x,31.55,1.82,.49,2.8,red);
   box(detail,s,x,32.05,.39,.63,.39,ivory);
   for(const y of [14.4,26.55]){
    structure.beam(at(s,x,y),at(s,0,20.5),.63,vermilion);
    detail.beam(at(s-.36,x,y),at(s-.36,0,20.5),.12,edge);
   }
   structure.beam(at(s,x,9.3),at(s,side*5.55,13.45),.86,vermilion);
   box(detail,s,x,12.78,3.14,.26,3.62,plate);
   for(const d of [-1,1]){
    const rail=x+side*1.51;
    rope(at(s+d*1.74,rail,12.9),at(s+d*1.74,rail,14.05),.083,zinc);
   }
   // Access ladder on the outer face, with a deck and a short safety rail.
   const outer=x+side*1.33;
   for(const d of [-1,1])box(detail,s+d*.36,outer,6.7,.09,13.4,.095,plate);
   for(let j=0;j<28;j++)box(detail,s,outer,.28+j*.439,.09,.066,.75,zinc);
   for(const h of [13.48,14.04])rope(at(s-1.74,x+side*1.51,h),at(s+1.74,x+side*1.51,h),.085,ivory);
   // Cut into the cliffs, with bearing pads directly beneath the legs.
   const foot=at(s,x),deep=foot.y-land.at(foot.x,foot.z)+12;
   box(footings,s,x,-deep*.5-1,3.95,deep+1,5.4,0x727671);
   box(footings,s,x,-2.1,5.2,2.4,6.8,0x999584);
   box(detail,s,x,-.58,2.92,.72,3.27,plate);
   const anchor=sign*(half-.6);
   box(footings,anchor,x+side*.79,-1.9,3.68,8.36,8.28,0xbab7a7);
   box(detail,anchor,x+side*.44,2.25,3.1,.23,7.51,plate);
   box(detail,anchor-sign*.67,x,2.56,1.12,.67,3.35,red);
   for(const ds of [-3.4,-1.1,1.1,3.4]){
    box(footings,anchor+ds,x-side*1.08,1,.14,2.38,.47,0x989483);
    box(detail,anchor+ds,x-side*1.17,1.73,.08,.32,.17,ivory);
   }
   for(const dz of [-4.16,4.16]){
    box(detail,anchor+dz,x+side*.72,1.24,2.84,.18,.13,oxblood);
    box(detail,anchor+dz,x+side*.72,1.69,2.84,.18,.13,ivory);
   }
  }
  const endPoint=at(sign*half,0),depth=endPoint.y-land.at(endPoint.x,endPoint.z)+11;
  box(footings,sign*half,0,-depth*.5-1,offset*2+2,depth,7,0x787a70);
 }
 for(const side of [-1,1]){
  const x=side*offset;
  const cable=(v:number)=>at(v,x,cableHeight(v));
  for(let s=-half;s<half;s+=7){
   const a=cable(s),b=cable(s+7),h=cableHeight(s);
   rope(a,b,.53,vermilion);
   if(abs(s)<saddle){
    rope(at(s-.11,x,-1.1),at(s-.11,x,h),.088,plate);
    rope(at(s+.11,x,-1.1),at(s+.11,x,h),.088,red);
    box(detail,s,x,h,.73,.72,.49,oxblood);
    box(detail,s,x,h+.21,.76,.11,.55,edge);
    box(detail,s,x,.46,.36,1.46,.46,red);
    box(detail,s,x,1.22,.4,.09,.5,zinc);
   }
   // Triangulated stiffening truss visible across the ravine.
   box(structure,s+3.5,x,-1.1,1.07,1.51,7.02,red);
   box(detail,s+3.5,x,-.3,1.34,.18,7.04,vermilion);
   box(detail,s+3.5,x,-4.41,.75,.48,7.04,oxblood);
   for(const d of [0,7])detail.beam(at(s+d,x,-1.38),at(s+3.5,x,-4.4),.43,vermilion);
   if(side>0)box(structure,s+3.5,0,-.69,offset*2,.99,7.02,plate);
   // Keep the H2 guardrail's contact line and the opening to the valley.
   const rimX=side*rim(start,side);
   box(detail,s+3.5,rimX+side*.215,.18,.39,.36,7.02,oxblood);
   box(detail,s+3.5,rimX+side*.23,.68,.17,.15,7.01,ivory);
   for(const d of [0,3.5]){
    box(detail,s+d,rimX+side*.29,.49,.24,.78,.24,vermilion);
    box(detail,s+d,rimX+side*.29,.9,.26,.083,.278,zinc);
   }
  }
 }
 for(const s of [-saddle,saddle])box(detail,s,0,20.5,1.66,1.42,1.04,red);
 const finish=enamel(light,grain);
 const flutter=windsock(group,light,detail,tube);
 structure.flush(group,finish);
 for(const o of group.children)o.castShadow=true;
 footings.flush(group,concrete);detail.flush(group,finish);
 for(const o of group.children)o.receiveShadow=true;
 return flutter;
}
