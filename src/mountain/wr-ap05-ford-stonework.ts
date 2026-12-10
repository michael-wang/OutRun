import * as T from 'three';

/** Dress the actual steep outer face of the grounded public bypass bench.
 * No added shell, so the dark silhouette isn't hidden by another plate. */
export function mountFordBenchStonework(ford:T.Object3D){
 const bench=ford.getObjectByName('Graded_upper_road_earthwork_-_return_bench');
 if(!(bench instanceof T.Mesh)||!(bench.material instanceof T.MeshStandardMaterial))return;
 const g=bench.geometry;
 if(g.attributes.position.count!==722||g.index?.count!==2940)return;
 const material=bench.material.clone();
 material.roughness=.96;
 const shaderText=`
 // Stone sizes ~1 m long by ~0.38 m high. Longitudinal beds follow the
 // bank rather than arbitrary triangle edges.
 vec3 p=wrBenchPosition;
 float wrScope=smoothstep(6.1,9.1,p.x)*(1.0-smoothstep(16.0,21.5,p.x))*
                 smoothstep(1454.0,1477.0,p.z)*(1.0-smoothstep(1514.0,1531.0,p.z));
 wrScope*=smoothstep(82.1,87.3,p.y)*(1.0-smoothstep(100.6,104.4,p.y));
 float rowY=(p.y-79.6+0.024*(p.z-1460.0))*2.27;
 float rowId=floor(rowY);
 float stagger=fract(rowId*0.381966);
 float unit=(p.z-1460.0)*0.93+stagger;
 float cell=floor(unit);
 float field=fract(sin(dot(vec2(rowId,cell),vec2(52.417,19.733)))*9367.231);
 vec2 xy=abs(fract(vec2(unit,rowY))-.5);
 float mortar=min(.5-xy.x,.5-xy.y);
 float aa=min(.15,.045+max(fwidth(unit),fwidth(rowY))*.35);
 float rock=smoothstep(.036,.036+aa,mortar);
 vec3 greyStone=mix(vec3(.24,.227,.185),vec3(.40,.377,.320),field);
 vec3 dirt=vec3(.208,.211,.176);
 vec3 laid=mix(dirt,greyStone,rock);
 float cap=1.0-smoothstep(.27,1.24,abs(p.y-(99.4+.036*(p.z-1490.0))));
 laid=mix(laid,vec3(.35,.325,.261),.48*cap);
 diffuseColor.rgb=mix(diffuseColor.rgb,laid,wrScope*.88);
 `;
 material.customProgramCacheKey=()=> 'ap05-ford-stonework-xyz';
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 wrBenchPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwrBenchPosition=position;');
  shader.fragmentShader='varying vec3 wrBenchPosition;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+shaderText);
 };
 material.name='AP05 | stone courses on original Ford bypass cut';
 bench.material=material;
}