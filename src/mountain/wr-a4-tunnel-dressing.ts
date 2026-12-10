
import * as T from 'three';
import {point,sample,stationAtZ} from './canyon-road';

const entry=stationAtZ(1370.142797117909),exit=stationAtZ(2099.4259028965193);
const spacing=26;
export function dressA4Tunnel(liner:T.Object3D,tieStartZ:number,tieZ:number){
 const roadStart=stationAtZ(tieStartZ)+.14;
 const roadEnd=stationAtZ(tieZ)-.10;
 const objects:T.Mesh[]=[];
 liner.updateWorldMatrix(true,true);
 liner.traverse(o=>{if(o instanceof T.Mesh)objects.push(o)});
 for(const m of objects){
  const p=m.geometry.getAttribute('position'),v=new T.Vector3();
  const a=new Float32Array(p.count);
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
   a[i]=stationAtZ(v.z)-entry;
  }
  m.geometry.setAttribute('a4Chainage',new T.BufferAttribute(a,1));
  const deck=/deck/i.test(m.name), collar=/collar/i.test(m.name);
  const style=(source:T.Material)=>{
   if(!(source instanceof T.MeshStandardMaterial))return source;
   const mat=source.clone();
   mat.roughness=deck?1:.91;mat.metalness=0;mat.side=T.DoubleSide;
   mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float a4Chainage; varying float vA4Chainage; varying vec3 vA4Surface;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvA4Chainage = a4Chainage; vA4Surface = (modelMatrix * vec4(position, 1.)).xyz;');
    shader.fragmentShader='varying float vA4Chainage; varying vec3 vA4Surface;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
     'float a4End = '+(exit-entry).toFixed(4)+';\n'+
     'float distPortal = min(vA4Chainage, a4End - vA4Chainage);\n'+
     'float room = smoothstep(-1.2, 18.0, distPortal);\n'+
     'float fd = abs(mod(vA4Chainage, '+spacing.toFixed(2)+') - '+(spacing/2).toFixed(2)+');\n'+
     'float downPool = 1.0 - smoothstep(1.0, 13.0, fd);\n'+
     'float architectural = '+(deck?'0.66':'0.29')+' + '+(deck?'0.53':'0.25')+' * downPool;\n'+
     'vec3 tunnelTint = mix(vec3(0.99,0.96,0.89),vec3(1.18,1.04,0.85),downPool);\n'+
     'float ripples = sin(vA4Surface.y * 5.7 + .6 * sin(vA4Surface.x*.48+vA4Surface.z*.18));\n'+
     'float aggregate = sin(vA4Surface.x * 26. + sin(vA4Surface.z * 31.)) * sin(vA4Surface.z * 22. + vA4Surface.y * 27.);\n'+
     'float grit = 1. + .04 * aggregate + '+(deck?'.00':'.045')+' * ripples;\n'+
     'vec3 tunnelLight = diffuseColor.rgb * architectural * tunnelTint * grit;\n'+
     (deck?'outgoingLight = max(vec3(0.), outgoingLight - .92*(reflectedLight.directSpecular + reflectedLight.indirectSpecular)) * grit;\n':'outgoingLight *= grit;\n')+
     'outgoingLight = mix(outgoingLight, tunnelLight, room);\n#include <opaque_fragment>');
   };
   mat.customProgramCacheKey=()=> 'a4-practical-v2-'+(deck?'deck':collar?'collar':'vault');
   return mat;
  };
  m.material=Array.isArray(m.material)?m.material.map(style):style(m.material);
 }
 // One batch per finish; geometry is sampled from the runtime road frame.
 const stripes:number[]=[],edge:number[]=[],light:number[]=[],casework:number[]=[];
 const add=(p:number[],a:readonly number[],b:readonly number[],c:readonly number[],d:readonly number[])=>p.push(...a,...b,...c,...a,...c,...d);
 const band=(p:number[],s:number,e:number,u:(s:number)=>number,w:number,h:number)=>{
  const x=u(s),y=u(e);
  add(p,point(s,x-w,h),point(s,x+w,h),point(e,y+w,h),point(e,y-w,h));
 };
 for(let s=roadStart;s<roadEnd-.4;s+=2.0)for(const side of [-1,1]){
  const u=(q:number)=>side*(sample(q).half-.18),end=Math.min(s+2.0,roadEnd);
  band(edge,s,end,u,.065,.035);
 }
 for(let s=roadStart+4;s<roadEnd-5;s+=12)for(const side of [-1,1]){
  const u=(q:number)=>side*sample(q).half/3;
  for(let t=s;t<s+4.2;t+=1.4)band(stripes,t,Math.min(t+1.4,s+4.2),u,.063,.035);
 }
 for(let s=entry+spacing/2;s<exit-5;s+=spacing){
  band(casework,s-1.52,s+1.52,()=>0,.48,7.22);
  band(light,s-1.12,s+1.12,()=>0,.21,7.18);
 }
 function attach(label:string,xyz:number[],color:number){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.name=label;liner.parent?.add(m);
 }
 attach('A4 dashed center lane guides',stripes,0xb4ab8f);
 attach('A4 continuous tunnel edge guides',edge,0xb3a994);
 attach('A4 overhead fixture housing',casework,0x333536);
 attach('A4 overhead lamp luminous channels',light,0xffd8a2);
}
