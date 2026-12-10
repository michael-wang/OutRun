import * as T from 'three';

/** Visual-only experiment on the surveyed downward rock face. No added
 * geometry, no moved pavement, and no other materials are touched. */
export function fitFordCreekBounce(ford:T.Object3D){
 const bank=ford.getObjectByName('Graded_upper_road_earthwork_-_return_bench');
 if(!(bank instanceof T.Mesh)||!(bank.material instanceof T.MeshStandardMaterial))return false;
 if(bank.geometry.attributes.position.count!==722||bank.geometry.index?.count!==2940)return false;
 const next=bank.material.clone(),shaderBody=`
   vec3 q=wrFordLocal;
   float down=max(0.0,-normalize(wrFordLocalNormal).y);
   float nearFace=smoothstep(5.0,8.0,q.x)*(1.0-smoothstep(14.0,19.0,q.x))*
     smoothstep(1459.0,1475.0,q.z)*(1.0-smoothstep(1504.0,1527.0,q.z))*
     smoothstep(86.0,91.0,q.y)*(1.0-smoothstep(101.0,104.2,q.y))*smoothstep(.18,.60,down);
   float bed=.63+.23*sin(q.z*.72+q.y*2.5)+.11*sin(q.x*2.1+q.y*.66+q.z*.19);
   // A small linear contribution approximates reflected ambient light
   // on the fold facing the bright gravel, not another albedo paint.
   totalEmissiveRadiance+=vec3(.071,.065,.046)*(nearFace*bed);
 `;
 next.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 wrFordLocal; varying vec3 wrFordLocalNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwrFordLocal=position;wrFordLocalNormal=normal;');
  shader.fragmentShader='varying vec3 wrFordLocal; varying vec3 wrFordLocalNormal;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+shaderBody);
 };
 next.customProgramCacheKey=()=> 'wr-ap07-ford-crease-bounce-v1';
 next.name='AP07 | gravel bounce on creek exit rock underside';
 bank.material=next;
 return true;
}