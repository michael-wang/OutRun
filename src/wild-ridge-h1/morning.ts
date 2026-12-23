import * as T from 'three';
import {point} from './route';

// One sun, on the bearing of the far tea works when leaving the orchard.
const bearing=new T.Vector3(.96,.242,-.182).normalize();
export function morningSky(){
 return new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{sun:{value:bearing}},
  vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   varying vec3 ray;
   uniform vec3 sun;
   float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   float vapour(vec2 p){
    vec2 q=floor(p),t=fract(p); t=t*t*(3.-2.*t);
    return mix(mix(hash(q),hash(q+vec2(1.,0.)),t.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),t.x),t.y);
   }
   void main(){
    vec3 n=normalize(ray);
    float d=distance(n,sun),rise=smoothstep(-.09,.72,n.y);
    vec3 sky=mix(vec3(1.,.77,.49),vec3(.046,.263,.575),pow(rise,.445));
    float high=smoothstep(.02,.32,n.y);
    vec2 p=n.xz/max(.07,n.y)*vec2(1.1,3.1);
    float wisps=.58*vapour(p)+.27*vapour(p*2.6+14.)+.15*vapour(p*6.4);
    sky=mix(sky,vec3(.99,.93,.85),.61*high*smoothstep(.49,.81,wisps));
    sky=mix(sky,vec3(1.,.76,.46),.9*exp(-4.*d));
    sky+=vec3(.42,.27,.105)*exp(-11.*d);
    sky+=vec3(.86,.71,.44)*exp(-42.*d);
    gl_FragColor=vec4(mix(sky,vec3(1.7,1.36,.94),1.-smoothstep(.019,.021,d)),1.);
    #include <colorspace_fragment>
   }`
 });
}

// Diffuse light stays cool under the orchard ridge and in the gorge. The
// belt of mist clings to the low ground, never to the player's mileage.
// Apply haze in output space at the same stage as Three's standard fog.
const air=`
 vec3 eyeRay=worldPoint-cameraPosition;
 float dist=length(eyeRay);
 float glow=pow(max(dot(normalize(eyeRay),sunDirection),0.),9.);
 float folds=sin(worldPoint.x*.009+worldPoint.z*.014)+.47*sin(worldPoint.z*.027-worldPoint.x*.023);
 float altitude=worldPoint.y+folds*14.;
 float valley=1.-smoothstep(640.,955.,altitude);
 float lowBand=1.-smoothstep(12.,138.,abs(altitude-728.));
 float forest=smoothstep(2250.,2480.,worldPoint.x)*smoothstep(1150.,1310.,worldPoint.z)
       *(1.-smoothstep(1910.,2150.,worldPoint.z))*(1.-smoothstep(815.,907.,altitude));
 // A ray crossing the whole valley passes through a finite patch of
 // cedar fog. Don't extrapolate that density over the entire distance.
 float pocket=clamp(.58+.29*folds+.12*sin(worldPoint.z*.065),0.,1.);
 float fogDepth=dist*(.000205+.00033*valley+.00019*lowBand)+min(dist,315.)*forest*(.00112+.00128*pocket);
 float haze=1.-exp(-fogDepth*(fogDepth+.44));
 vec3 vapour=mix(vec3(.68,.792,.845),vec3(.97,.82,.659),glow);
 vapour=mix(vapour,vec3(.84,.895,.887),lowBand*.42);
 vapour=mix(vapour,mix(vec3(.4,.635,.65),vec3(1.,.87,.56),glow),.71*forest);
 // A brighter veil where the lower forest faces the sun. Never lift
 // contrast on the foreground, even at the darkest part of the switchback.
 haze+=.25*forest*pocket*glow*smoothstep(38.,230.,dist)*(1.-haze);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vapour,haze);
`;

function morningMaterial(painted:boolean){
 const m=new T.MeshLambertMaterial({vertexColors:painted,flatShading:true,side:painted?T.DoubleSide:T.FrontSide});
 m.customProgramCacheKey=()=>painted?'ridge-ground':'ridge-props';
 m.onBeforeCompile=shader=>{
  shader.uniforms.sunDirection={value:bearing};
  shader.vertexShader='varying vec3 worldPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   worldPoint=cameraPosition+mvPosition.xyz*mat3(viewMatrix);`);
  // The ground and road use authored vertex shading. They only need the
  // amount of light that reaches them, not a second pass of slope lighting.
  if(painted)shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
  shader.fragmentShader='varying vec3 worldPoint;uniform vec3 sunDirection;\n'+shader.fragmentShader
   .replace('#include <opaque_fragment>',`
    #if ${painted?1:0} && NUM_DIR_LIGHTS > 0
     outgoingLight=diffuseColor.rgb*(vec3(.31,.44,.6)+directLight.color*vec3(.44,.37,.31));
    #endif
    float orchard=(1.-smoothstep(380.,1480.,worldPoint.x))*smoothstep(580.,800.,worldPoint.y);
    float shade=max(orchard,1.-smoothstep(700.,945.,worldPoint.y));
    float lightLine=smoothstep(920.,1015.,worldPoint.y)*smoothstep(1850.,2420.,worldPoint.x);
    outgoingLight*=mix(vec3(1.),vec3(.54,.72,.94),shade);
    outgoingLight*=mix(vec3(1.),vec3(1.26,1.085,.92),lightLine);
    // The same broken cloud shadow continues down the spurs and across
    // the fields regardless of which side of the valley the player is on.
    vec2 projected=worldPoint.xz-worldPoint.y*sunDirection.xz/sunDirection.y;
    float cloud=sin(projected.x*.008+projected.y*.012+.68*sin(projected.y*.024))
      +.78*sin(projected.y*.023+.41*sin(projected.x*.011))+.24*cos(projected.x*.012-projected.y*.018);
    float local=1.-smoothstep(460.,1500.,distance(cameraPosition,worldPoint));
    outgoingLight*=mix(vec3(1.065,1.032,1.),vec3(.59,.72,.84),smoothstep(-.69,1.55,cloud)*local);
    #include <opaque_fragment>`)
   .replace('#include <fog_fragment>',air);
 };
 return m;
}

export function morningLight(scene:T.Scene,first:number){
 const surfaces=morningMaterial(true),solids=morningMaterial(false);
 for(const node of scene.children.slice(first)){
  if(node instanceof T.InstancedMesh&&node.material instanceof T.MeshLambertMaterial){
   node.material=solids;
   node.castShadow=node.receiveShadow=true;
  }else if(node instanceof T.Mesh&&node.material instanceof T.MeshBasicMaterial&&node.material.vertexColors&&!node.material.transparent){
   node.material=surfaces;
   node.receiveShadow=true;
  }
 }
 scene.fog=new T.FogExp2(0xb6d1da,.00041);
 forestLight(scene);
 const sun=new T.DirectionalLight(0xffe3b2,2.48);
 const origin=new T.Vector3(1750,820,705);
 sun.position.copy(origin).addScaledVector(bearing,3500);
 sun.target.position.copy(origin);
 sun.castShadow=true;
 const shadow=sun.shadow;
 shadow.mapSize.set(4096,2048);
 Object.assign(shadow.camera,{left:-1830,right:1830,top:903,bottom:-903,near:30,far:6950});
 shadow.camera.updateProjectionMatrix();
 shadow.bias=-.00017;shadow.normalBias=.23;shadow.radius=1.24;
 scene.add(sun,sun.target,new T.HemisphereLight(0xd8efff,0xffc28c,1.52));
}

// Scattered light between the cedars. The ribbons start above the verges,
// extend towards the same sun as the cast shadows and fade at both ends.
function forestLight(scene:T.Scene){
 const pos:number[]=[],colors:number[]=[],indices:number[]=[];
 const gold=new T.Color(0xffdf98),blue=new T.Color(0xbae1df);
 for(const [s,x] of [[5070,5],[5220,7],[5390,-8],[5475,7],[5905,-6],[6030,8],
  [6485,-7],[6825,7],[6960,-5],[7155,7],[7380,-7],[7530,7],[7800,-6]]){
  const origin=point(s,x,.85);
  for(let i=0;i<5;i++){
   const drift=13*Math.sin(i*1.37+s),reach=65+14*Math.cos(s+i);
   const tint=i===0?blue:gold,opacity=i===0?.15:.158+.082*Math.sin(3.7*i+s);
   for(let j=0;j<=8;j++){
    const t=j/8,rad=(i===0?14:2.82+1.64*Math.cos(s*i))*(1.54-t);
    for(let l=-2;l<=2;l++){
     const v=origin.clone().addScaledVector(bearing,reach*t);
     const d=drift+rad*.5*l;
     v.z+=d;v.x+=d*.19;
     const k=pos.length/3;
     pos.push(v.x,v.y,v.z);
     colors.push(tint.r,tint.g,tint.b,opacity*(l===0?1:Math.abs(l)===1?.42:0)*Math.sin(t*Math.PI));
     if(l> -2&&j)indices.push(k-6,k-5,k-1,k-5,k,k-1);
    }
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
 g.setIndex(indices);
 const m=new T.MeshBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,
  depthWrite:false,side:T.DoubleSide,fog:false});
 // Keep overlapping shafts from burning out the vanishing point. Fade
 // them at the camera as well, especially when looking into the sun.
 m.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   float range=length(mvPosition.xyz);
   vColor.a*=smoothstep(4.,30.,range)*(1.-smoothstep(135.,305.,range));`);
 };
 m.forceSinglePass=true;scene.add(new T.Mesh(g,m));
}
