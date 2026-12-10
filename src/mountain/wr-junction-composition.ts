import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {sample} from './canyon-road';

export function mountWrJunctionComposition(root:T.Object3D){
 const finishBank=wildRidgeLocalQuery().get('wrForestToe')==='2';
 const begin=sample(5920), join=sample(6110), exit=sample(6340);
 const n=(x:number)=>x.toFixed(4);
 const samples:Array<ReturnType<typeof sample>>=[];
 for(let s=5320;s<=6280;s+=12)samples.push(sample(s));
 // Lookup the visual shoulder in the same route space as the drive envelope.
 const lookup=samples.slice(1).map((b,i)=>{
  const a=samples[i];
  return 'if (wp.z<='+n(b.z)+') return mix(vec2('+n(a.x)+','+n(a.half)+'),vec2('+n(b.x)+','+n(b.half)+'),clamp((wp.z-'+n(a.z)+')/'+n(b.z-a.z)+',0.,1.));';
 }).join('\n');
 const scope='varying vec3 vWrJointWorld;\nvec2 wrJointTrack(vec3 wp){'+lookup+' return vec2('+n(samples.at(-1)!.x)+','+n(samples.at(-1)!.half)+');}\n';
 const mouth=sample(5345),gravelEnd=sample(5915),beyond=sample(6340);
 const render=(deck:boolean)=>[
  'vec2 wrSection=wrJointTrack(vWrJointWorld);',
  'float wrSide=wrSection.x-vWrJointWorld.x;',
  'float wrZ=vWrJointWorld.z;',
  'float wrBlend=smoothstep('+n(begin.z)+','+n(begin.z+70)+',wrZ)*(1.-smoothstep('+n(join.z+8)+','+n(join.z+48)+',wrZ));',
  ...(deck?[
   'float wrShoulder=smoothstep(wrSection.y-.16,wrSection.y+.43,abs(wrSide));',
   'vec3 wrTarget=mix(vec3(.083,.081,.077),vec3(.190,.160,.114),wrShoulder);',
   'float wrGrade=smoothstep('+n(join.z-110)+','+n(join.z-14)+',wrZ);',
   'diffuseColor.rgb=mix(diffuseColor.rgb,wrTarget,wrBlend*wrGrade*.79);',
  ]:[]),
  'float wrForest=smoothstep('+n(join.z-29)+','+n(join.z+12)+',wrZ)*(1.-smoothstep('+n(exit.z-36)+','+n(exit.z)+',wrZ));',
  'float wrUnder=smoothstep(3.,14.,wrSide)*wrForest;',
  'float wrCanopy=.78+.22*sin(vWrJointWorld.x*.31+wrZ*.094);',
  ...(!deck&&finishBank?[
   'float apToe=smoothstep('+n(mouth.z)+','+n(mouth.z+95)+',wrZ)*(1.-smoothstep('+n(beyond.z-96)+','+n(beyond.z)+',wrZ));',
   'float apSide=wrSide-wrSection.y;',
   'vec2 apQ=vec2(apSide,wrZ);',
   'float apRun=.5+.24*sin(apQ.x*.13+apQ.y*.043+sin(apQ.y*.016)*1.8)+.19*sin(apQ.x*.49-apQ.y*.091);',
   'float apSheets=smoothstep(1.7,5.4,apSide)*(1.-smoothstep(19.,48.,apSide));',
   'float apGrain=fract(sin(dot(floor(vWrJointWorld.xz*4.8),vec2(83.493,19.617)))*19221.205);',
   'float apDetail=1.-smoothstep(19.,87.,length(vViewPosition));',
   'float apDry=smoothstep('+n(mouth.z+52)+','+n(gravelEnd.z-16)+',wrZ);',
   'float apLitter=smoothstep('+n(gravelEnd.z-145)+','+n(join.z+35)+',wrZ);',
   'vec3 apRiver=mix(vec3(.169,.151,.113),vec3(.265,.254,.223),apDry);',
   'vec3 apGround=mix(apRiver,vec3(.083,.104,.059),apLitter*.85);',
   'float apMix=apToe*apSheets*(.47+.41*smoothstep(.23,.78,apRun));',
   'vec3 apClast=mix(apGround,apGround*1.34,smoothstep(.55,.86,apGrain)*apDetail*.40);',
   'diffuseColor.rgb=mix(diffuseColor.rgb,apClast,apMix);',
  ]:[]),
  'diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.76,.78),wrUnder*wrCanopy);',
 ].join('\n');
 const seen=new Map<string,T.MeshStandardMaterial>();
 root.traverse(obj=>{
  if(!(obj instanceof T.Mesh))return;
  const names=[obj.name,obj.parent?.name,obj.userData.name].join(' ');
  const deck=/Worn[ _]race[ _]track/i.test(names);
  const bank=/Valley[ _]right[ _]graded|ford[ _]to[ _]cedar[ _]graded[ _]bank|^Terrain\b/i.test(names);
  if(!deck&&!bank)return;
  const patch=(orig:T.Material)=>{
   if(!(orig instanceof T.MeshStandardMaterial)||(deck&&!/^Civil asphalt/.test(orig.name)))return orig;
   const key=orig.uuid+String(deck), memo=seen.get(key);if(memo)return memo;
   const m=orig.clone();
   const old=orig.onBeforeCompile,programKey=orig.customProgramCacheKey();
   m.onBeforeCompile=(shader,r)=>{
    old.call(orig,shader,r);
    shader.vertexShader='varying vec3 vWrJointWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWrJointWorld=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=scope+shader.fragmentShader.replace('#include <roughnessmap_fragment>',render(deck)+'\n#include <roughnessmap_fragment>');
   };
   m.customProgramCacheKey=()=>programKey+'|wr-junction-composed-'+deck;seen.set(key,m);return m;
  };
  obj.material=Array.isArray(obj.material)?obj.material.map(patch):patch(obj.material);
 });
}
