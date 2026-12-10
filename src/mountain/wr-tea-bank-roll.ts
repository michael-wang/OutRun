import * as T from 'three';
import {halfForSide,sample} from './canyon-road';

/** World-space rollover applied to the actual three surfaces picked in gameplay.
 * No view switches and no contact or route change. Identical world transform at shared edges.
 */
export function rollTeaBank(world:T.Group){
 world.updateMatrixWorld(true);
 const road:Array<readonly[number,number,number]>=[];
 for(let s=3200;s<=5200;s+=5){const a=sample(s);road.push([a.x,a.z,Math.max(halfForSide(a,1),halfForSide(a,-1))+a.shoulder]);}
 const q=new T.Vector3(),inv=new T.Matrix4(),e=T.MathUtils.smoothstep;
 const results:{name:string;changed:number;min:number}[]=[];
 world.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(/^(Valley_right_graded_banks_and_main_road_bed(?:_|$)|tea_to_ford_graded_bank_1$|AP05 \| hillside connection right$)/.test(o.name)))return;
  const old=o.geometry, p=old.getAttribute('position');
  const g=old.clone(),dst=g.getAttribute('position'),unchanged=new Uint8Array(p.count);
  inv.copy(o.matrixWorld).invert();
  let changed=0,min=Infinity;
  for(let j=0;j<p.count;j++){
   q.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);
   const {x,y,z}=q,ax=x+.20*(z-3390)+650;
   if(x< -925||x> -450||z<3070||z>3745){unchanged[j]=1;continue;}
   const clear=Math.min(...road.map(([a,b,r])=>Math.hypot(x-a,z-b)-r));
   const fade=e(clear,38,80)*e(z,3070,3220)*(1-e(z,3510,3745))*e(ax,-248,-115)*(1-e(ax,82,205));
   if(fade<.002){unchanged[j]=1;continue;}
   // Thicken the exposed toe and turn the thin upper shelf into a receding, asymmetrical shoulder.
   const toeY=136+.170*(z-3230);
   const below=Math.exp(-(((y-toeY+17)/37)**2));
   const ridge=Math.exp(-(((y-toeY-38)/52)**2));
   const shape=.74+.26*Math.cos((x+675)/58+(z-3450)/174);
   q.y+=fade*shape*(15*below-22*ridge);
   q.applyMatrix4(inv);dst.setXYZ(j,q.x,q.y,q.z);changed++;min=Math.min(min,clear);
  }
  if(!changed){g.dispose();return;}
  dst.needsUpdate=true;g.computeVertexNormals();
  const norm=old.getAttribute('normal'), next=g.getAttribute('normal');
  if(norm&&next)for(let i=0;i<p.count;i++)if(unchanged[i])next.setXYZ(i,norm.getX(i),norm.getY(i),norm.getZ(i));
  g.computeBoundingBox();g.computeBoundingSphere();o.geometry=g;
  results.push({name:o.name,changed,min});
 });
 world.userData.teaBankRoll=results;
}


// Blend the three previously separate material owners across this watershed,
// without repeated topcoat geometry and without altering the road materials.
export function finishTeaBankRockTint(world:T.Group){
 const seen=new Map<T.Material,T.Material>();
 world.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(/^(Valley_right_graded_banks_and_main_road_bed(?:_|$)|tea_to_ford_graded_bank_1$|AP05 \| hillside connection right$)/.test(o.name)))return;
  const patch=(mat:T.Material)=>{
   if(!(mat instanceof T.MeshStandardMaterial))return mat;
   if(seen.has(mat))return seen.get(mat)!;
   const m=mat.clone(),previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
   m.onBeforeCompile=(shader,renderer)=>{
    previous.call(mat,shader,renderer);
    shader.vertexShader='varying vec3 vTeaGround;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTeaGround=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 vTeaGround;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',[
     'float terraceBlend=smoothstep(-930.,-797.,vTeaGround.x)*(1.-smoothstep(-545.,-446.,vTeaGround.x))*smoothstep(3100.,3240.,vTeaGround.z)*(1.-smoothstep(3510.,3700.,vTeaGround.z));',
     'float teaSlope=.48+.26*sin(vTeaGround.z*.052+vTeaGround.x*.021)+.19*sin(vTeaGround.x*.039-vTeaGround.z*.023);',
     'float teaFold=smoothstep(.26,.78,teaSlope+vTeaGround.y*.0003);',
     'vec3 teaBank=mix(vec3(.135,.164,.098),vec3(.241,.246,.164),teaFold);',
     'diffuseColor.rgb=mix(diffuseColor.rgb,teaBank,terraceBlend*.85);',
     '#include <roughnessmap_fragment>',
    ].join('\n'));
   };
   m.customProgramCacheKey=()=>key+'|ap17-tea-bank-base';seen.set(mat,m);return m;
  };
  o.material=Array.isArray(o.material)?o.material.map(patch):patch(o.material);
 });
}
