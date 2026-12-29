import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

// Match the 400 m cells in scripts/homeward/world.ts. Finish easing before
// the 30 m update step plus chase camera offset can expose a geometry swap.
function transition(limit:number){
 const end=limit-50;
 return `
  vec2 root=instanceMatrix[3].xz;
  vec2 tile=(floor(root/vec2(400.,-400.))+.5)*vec2(400.,-400.);
  vec2 a=tile-cameraPosition.xz,b=root-cameraPosition.xz;
  float lodMix=smoothstep(${(end-140)**2}.,${end**2}.,max(dot(a,a),dot(b,b)));
 `;
}

// All crowns start with the same complete lobes or sprays in both meshes.
export function featherCrown(material:T.Material,core:T.BufferGeometry,limit:number){
 const count=core.getAttribute('position').count;
 material.customProgramCacheKey=()=>'canopy-'+count+'-'+limit;
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   #ifdef USE_INSTANCING
    if(gl_VertexID>=${count}){
     ${transition(limit)}
     transformed*=1.-lodMix;
    }
   #endif`);
 };
}

// The templates are shared by every tile. Bake target attributes once, with
// the coarse geometry reusing its own buffers. Keep lighting and tint aligned.
function align(near:T.BufferGeometry,far:T.BufferGeometry,material:T.Material,limit:number,
               target:(i:number)=>[number,number]){
 const a=new T.Vector3(),b=new T.Vector3();
 for(const attr of ['position','normal','color']){
  const src=far.getAttribute(attr),out=new T.BufferAttribute(new Float32Array(near.getAttribute(attr).count*3),3);
  for(let i=0;i<out.count;i++){
   const [j,k]=target(i);
   a.fromBufferAttribute(src,j).lerp(b.fromBufferAttribute(src,k),.5);
   out.setXYZ(i,a.x,a.y,a.z);
  }
  near.setAttribute('far_'+attr,out);
  far.setAttribute('far_'+attr,src);
 }
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-relief-'+limit;
 material.onBeforeCompile=(shader,renderer)=>{
  compile.call(material,shader,renderer);
  shader.vertexShader='attribute vec3 far_position,far_normal,far_color;\n'+shader.vertexShader
   .replace('#include <color_vertex>',`
    ${transition(limit)}
    #include <color_vertex>
    #ifdef USE_INSTANCING_COLOR
     vColor.rgb=mix(vColor.rgb,far_color*instanceColor,lodMix);
    #endif`)
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=mix(objectNormal,far_normal,lodMix);')
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=mix(transformed,far_position,lodMix);');
 };
}

export function alignBark(near:T.CylinderGeometry,far:T.CylinderGeometry,material:T.Material,limit:number){
 const {radialSegments:w,heightSegments:h}=near.parameters;
 const {radialSegments:u,heightSegments:v}=far.parameters;
 align(near,far,material,limit,i=>{
  const j=Math.round(Math.floor(i/(w+1))*v/h)*(u+1)+Math.round(i%(w+1)*u/w);
  return [j,j];
 });
}

export function alignBasalt(near:T.BufferGeometry,far:T.BufferGeometry,material:T.Material,limit:number){
 // Each coarse icosahedron face (A,B,C) splits into four children. Return
 // each corner or edge midpoint in Three's PolyhedronGeometry vertex order.
 const A=[0,0],B=[1,1],C=[2,2],AB=[0,1],BC=[1,2],CA=[2,0];
 const corners=[CA,BC,C, CA,AB,BC, A,AB,CA, AB,B,BC];
 align(near,far,material,limit,i=>{
  const base=3*Math.floor(i/12),[a,b]=corners[i%12];
  return [base+a,base+b];
 });
}

// Smooth normals match the near orb. A small radius allowance compensates
// for the area lost to the flatter facets without adding any triangles.
export function smoothOrb(shape:T.BufferGeometry){
 shape.deleteAttribute('normal');
 shape.deleteAttribute('uv');
 const indexed=mergeVertices(shape);
 indexed.computeVertexNormals();
 return indexed;
}
