import * as T from 'three';
import {sample} from './canyon-road';

/** Layer material on the source cut and its physical tie-in, not another mesh.
 * The nearby silhouette, road width, water and geometry remain unchanged. */
export function connectWP04NativeToe(world:T.Object3D){
 const cut=world.getObjectByName('Wild Ridge ford');
 const cedar=world.getObjectByName('Wild Ridge cedar');
 const joints=world.getObjectByName('Wild Ridge joints');
 const targets=new Set<T.Mesh>();
 function gather(root:T.Object3D|undefined,names:RegExp){
  root?.traverse(o=>{if(o instanceof T.Mesh&&names.test(o.name))targets.add(o);});
 }
 gather(cut,/^(?:Graded_upper_road_earthwork_-_return_bench|Valley_right_graded.*|Terrain(?:[._].*)?)$/i);
 gather(cedar,/^Terrain(?:[._].*)?$/i);
 gather(joints,/^ford_to_cedar_graded_bank_1$/);
 gather(world,/^WP04 \| Shingle shelves, exposed risers and back benches$/);
 const rows=Array.from({length:29},(_,i)=>sample(5570+i*35));
 const scalar=(n:number)=>n.toFixed(4);
 const section=rows.slice(1).map((b,i)=>{
  const a=rows[i];
  return `if(z<=${scalar(b.z)})return mix(vec2(${scalar(a.x)},${scalar(a.y)}),vec2(${scalar(b.x)},${scalar(b.y)}),clamp((z-${scalar(a.z)})/${scalar(b.z-a.z)},0.,1.));`;
 }).join('\n');
 const first=rows[0],last=rows.at(-1)!;
 let mats=0;
 for(const obj of targets){
  const made=new Map<T.Material,T.Material>();
  const patch=(source:T.Material)=>{
   if(!(source instanceof T.MeshStandardMaterial||source instanceof T.MeshLambertMaterial)||source.transparent)return source;
   const memo=made.get(source);if(memo)return memo;
   const out=source.clone(),compile=source.onBeforeCompile,key=source.customProgramCacheKey();
   out.onBeforeCompile=(shader,renderer)=>{
    compile.call(source,shader,renderer);
    shader.vertexShader='varying vec3 vWp04Toe;\n'+shader.vertexShader.replace(
     '#include <project_vertex>','#include <project_vertex>\nvWp04Toe=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`varying vec3 vWp04Toe;
     vec2 wp04Section(float z){ ${section} return vec2(${scalar(last.x)},${scalar(last.y)}); }
     \n`+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 pToe=vWp04Toe;
     vec2 wpBase=wp04Section(pToe.z);
     float wpRight=wpBase.x-pToe.x; // camera right on the north-going course
     float wpH=pToe.y-wpBase.y;
     float wpEnvelope=smoothstep(${scalar(first.z)},${scalar(first.z+100)},pToe.z)
         *(1.-smoothstep(${scalar(last.z-125)},${scalar(last.z)},pToe.z))
         *smoothstep(5.,12.,wpRight)*(1.-smoothstep(78.,165.,wpRight))
         *smoothstep(-4.,-.8,wpH)*(1.-smoothstep(45.,83.,wpH));
     vec3 wpN=normalize(cross(dFdx(pToe),dFdy(pToe)));
     float wpSlope=1.-abs(wpN.y);
     float wpScour=.52+.24*sin(pToe.z*.049+pToe.x*.070)
                      +.13*sin(pToe.z*.113-pToe.y*.49+pToe.x*.063);
     float wpBank=smoothstep(.29,.59,wpSlope+.11*wpScour);
     float wpDrain=smoothstep(.56,.78,wpScour)*(1.-smoothstep(2.,17.,wpH));
     float wpForest=smoothstep(${scalar(sample(5860).z)},${scalar(sample(6370).z)},pToe.z);
     float wpLayer=.66+.21*sin(wpH*1.34+pToe.z*.13)+.10*sin(wpH*3.73+pToe.z*.073);
     vec3 wpToe=mix(vec3(.284,.254,.188),vec3(.168,.178,.111),wpForest);
     vec3 wpFace=mix(vec3(.297,.242,.185),vec3(.414,.354,.283),wpLayer);
     vec3 wpTarget=mix(wpToe,wpFace,wpBank);
     wpTarget*=1.0-.27*wpDrain + .13*(wpScour-.5);
     diffuseColor.rgb=mix(diffuseColor.rgb,wpTarget,wpEnvelope*(.51+.29*wpBank));
    `);
   };
   out.customProgramCacheKey=()=>key+'|wr-wp04-native-toe-v1';made.set(source,out);mats++;return out;
  };
  obj.material=Array.isArray(obj.material)?obj.material.map(patch):patch(obj.material);
 }
 return {meshes:targets.size,mats};
}