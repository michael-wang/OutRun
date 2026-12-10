import * as T from 'three';

export function lightBasin(scene:T.Scene,overview=false){
 scene.background=new T.Color('#aec7c7');scene.fog=new T.Fog('#a6bac0',overview?2600:780,overview?5900:3200);
 const sun=new T.DirectionalLight('#ffe6ba',2.48);
 sun.position.set(610,370,-280);
 scene.add(sun,new T.HemisphereLight('#c9e5ff','#777964',1.34));
 const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  // Keep the sky at infinity: rotation only, no world-space far-plane intersection.
  vertexShader:'varying vec3 ray; void main(){ray=position;vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=clip.xyww;}',
  fragmentShader:`varying vec3 ray; void main(){
   vec3 d=normalize(ray); float h=d.y;
   float g=smoothstep(0.02,.70,h);
   vec3 col=mix(vec3(.65,.78,.75),vec3(.12,.31,.48),g);
   float facing=max(0.,dot(d,normalize(vec3(.23,.09,1.0))));
   col=mix(col,vec3(1.,.86,.59),pow(facing,7.)*exp(-abs(h-.10)*5.5));
   float cloud=sin(d.x*9. + h*24. + 1.7*sin(d.z*8.))*.54 + sin(d.x*15. - h*68. + sin(d.z*17.))*.22;
   vec3 sky=mix(col,vec3(.74,.80,.76),smoothstep(.16,.92,cloud)*smoothstep(.04,.15,h)*(1.-smoothstep(.24,.61,h))*.34);
   gl_FragColor=vec4(sky,1.);
   #include <colorspace_fragment>
  }`}));
 sky.frustumCulled=false;sky.renderOrder=-20;sky.name='canyon warm sky';scene.add(sky);
}

export const BASIN_VIEWS=[
 {name:'鳥瞰：河階、杉嶺與同一主溪',eye:[760,2350,1640],look:[-100,195,1680]},
 {name:'側面：跨過支流的霧溪橋',eye:[222,215,481],look:[27,132,521]},
 {name:'剖面視角：青壁、明隧道、主溪與對岸',eye:[180,345,2470],look:[-56,267,2600]},
 {name:'鞍口：回望杉林與河階',eye:[110,485,2130],look:[-123,280,1220]},
 {name:'04 · 黑岩支脈 / 山嘴與貫穿隧道',eye:[270,580,3990],look:[-80,195,4180]},
 {name:'05 · 雨蝕崩壁 / 髮夾與坍方坡',eye:[290,530,4750],look:[-85,126,4840]},
 {name:'06 · 水岔野溪 / 主溪、河床及舊公路',eye:[365,453,6050],look:[159,66,6160]},
 {name:'07–08 · 山田與風口 / 回望谷底',eye:[537,655,6920],look:[139,120,7505]},
] as const;
