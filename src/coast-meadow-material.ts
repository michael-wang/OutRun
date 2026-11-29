import {DoubleSide,MeshBasicMaterial,type Material} from 'three';
import type {FarmAssets} from './coast-farm';

export function vergeBladeMaterial(time:{value:number},mobile:boolean){
 const material=new MeshBasicMaterial({vertexColors:true,side:DoubleSide});
 material.onBeforeCompile=shader=>{
  shader.uniforms.vergeTime=time;
  shader.vertexShader='uniform float vergeTime;\n'+shader.vertexShader
   .replace('#include <color_vertex>',`#include <color_vertex>
    float wild=smoothstep(.35,1.,length(instanceMatrix[1].xyz));
    vColor.rgb*=mix(vec3(.54,.61,.49),vec3(.66,.70,.58),wild);`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 root=modelMatrix*instanceMatrix[3];
   float range=distance(root.xz,cameraPosition.xz);
   float variation=fract(dot(root.xz,vec2(.1031,.1379)));
   float fade=1.-smoothstep(${mobile?'75.,145.':'150.,390.'},range-variation*${mobile?'10.':'60.'});
   float sway=sin(dot(root.xz,vec2(.17,.09))+vergeTime*1.8);
   transformed.x+=fade*sway*.18*transformed.y*length(instanceMatrix[1].xyz);
   // Collapse each blade onto its own root so tufts keep their footprint.
   transformed-=(1.-fade)*normal;`);
 };
 return material;
}

/** A single opaque terrain pass. The macro colour and fine relief are stationary.
 * At grazing angles, read the side profile of a tuft along the view ray to retain
 * the thin, lit tips that a top-down colour map filters away. */
export function shadeMeadowGround(material:Material,assets:FarmAssets){
 const previous=material.onBeforeCompile.bind(material),baseKey=material.customProgramCacheKey();
 const varyings='varying vec3 vMeadowWorld; varying vec2 vMeadowCover; varying vec3 vMeadowNormal;\n';
 material.onBeforeCompile=(shader,renderer)=>{
  previous(shader,renderer);
  shader.uniforms.meadowTile={value:assets.meadowTile};
  shader.uniforms.meadowTime=assets.time;
  shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vMeadowWorld=(modelMatrix*vec4(position,1.)).xyz;
   vMeadowNormal=mat3(modelMatrix)*normal;
   vMeadowCover=uv;`);
  shader.fragmentShader=varyings+'uniform sampler2D meadowTile; uniform float meadowTime;\n'+
   shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(vMeadowCover.x>0.001){
    vec2 p=vMeadowWorld.xz;
    vec2 hillside=texture2D(meadowTile,p/147.).rg;
    float hill=hillside.r;
    vec2 stand=texture2D(meadowTile,mat2(.93,.16,-.22,.98)*p/28.7+vec2(.31,-.27)*hill).rg;
    vec3 turf=mix(vec3(.165,.318,.096),vec3(.39,.44,.161),smoothstep(.25,.76,.55*hill+.45*stand.r));
    turf*=.56+.44*stand.r+.47*stand.g+.29*hillside.g;
    float lawn=max(0.,vMeadowCover.y);
    turf=mix(turf,vec3(.19,.324,.118)*(.72+.36*stand.g+.22*hill),.36*lawn);
    vec3 eye=cameraPosition-vMeadowWorld;
    float nearCover=1.-smoothstep(75.,155.,dot(abs(eye.xz),vec2(.6,.85)));
    if(nearCover>0.){
     // Intersect one irregular stand of grass along the ray. The fractional
     // depth is in metres and the normal accounts for the local ground slope.
     vec2 axis=vec2(.34,.94);
     float depth=dot(p,axis)/2.25+stand.r*1.6+hill;
     float delta=dot(eye.xz,axis);
     float stepToEye=delta>=0.?1.-fract(depth):fract(depth);
     float travel=stepToEye*2.25/max(abs(delta),1.);
     float elevation=max(0.,dot(normalize(vMeadowNormal),eye));
     float height=travel*elevation;
     float seed=fract((floor(depth)+step(0.,delta))*.618034);
     vec2 hit=p+travel*eye.xz;
     float u=dot(hit,vec2(axis.y,-axis.x))/8.2+seed;
     float stature=mix(.47+.41*stand.r,.14+.07*stand.r,lawn);
     float v=(floor(seed*16.)+clamp(height/stature,.018,.982))/16.;
     // Select mips from continuous coordinates, independent of stand boundaries.
     vec2 crossAxis=vec2(axis.y,-axis.x);
     float invDelta=sign(delta)/max(abs(delta),1.);
     vec2 du=(crossAxis-axis*dot(eye.xz,crossAxis)*invDelta)/8.2;
     float dv=-2.25*elevation*invDelta/(stature*16.);
     float tips=textureGrad(meadowTile,vec2(u,v),
      vec2(dot(dFdx(p),du),dFdx(depth)*dv),vec2(dot(dFdy(p),du),dFdy(depth)*dv)).b;
     float rim=(tips-.502)*smoothstep(.0,.13,stepToEye)*(1.-smoothstep(.86,1.,stepToEye));
     turf+=nearCover*(1.-.27*lawn)*(vec3(.036,.047,.016)+vec3(.66,.65,.28)*(max(rim,0.)+.34*min(rim,0.)));
    }
    float breeze=.018*sin(dot(p,vec2(.062,.029))+hill*8.+meadowTime*1.05);
    diffuseColor.rgb=mix(diffuseColor.rgb,turf*(1.+breeze),vMeadowCover.x);
   }
   if(vMeadowCover.y < -0.01){
    vec3 p=vMeadowWorld;
    vec2 relief=texture2D(meadowTile,(p.xz+vec2(.37,-.64)*p.y)/92.).rg;
    vec2 weather=texture2D(meadowTile,(mat2(.74,.62,-.62,.74)*p.xz+vec2(.41,.77)*p.y)/32.).rg;
    // Broad bedding remains visible, but its dip and thickness vary through the
    // slope. Actual joints offset the finer seams without drawing black grids.
    float fracture=dot(p.xz,vec2(.073,.062))+p.y*.104+2.1*relief.r+.23*weather.r;
    float cell=floor(fracture);
    float joint=fract(fracture);
    float blocks=mix(sin(cell*2.7),sin((cell+1.)*2.7),smoothstep(.72,1.,joint));
    float bedding=p.y*.61+dot(p.xz,vec2(.069,-.046))+
      4.2*(relief.r-.5)+1.3*(weather.g-.5)+.70*blocks;
    float fold=sin(bedding)+.34*sin(bedding*1.87+.5)+.23*sin(bedding*3.39);
    float seam=1.-smoothstep(-.90,-.52+min(.20,fwidth(bedding)),fold);
    float lamina=smoothstep(.42,.91,sin(bedding*2.8+1.8*weather.r));
    vec3 shale=vec3(.179,.185,.179),silt=vec3(.322,.284,.238);
    vec3 stone=mix(shale,silt,smoothstep(-.61,.83,fold)*(.37+.59*relief.g));
    float chipped=(1.-smoothstep(.014,.060+min(.12,fwidth(fracture)),min(joint,1.-joint)))*weather.g;
    stone*=.78+.28*relief.r+.17*weather.r-.20*seam-.14*chipped+.10*lamina;
    // Plants collect on sheltered breaks and shelves, not on sheer exposed faces.
    // Bias the boundary with weathering so it blends through scattered scrub.
    float slope=max(0.,normalize(vMeadowNormal).y);
    float shelf=smoothstep(.24,.82,slope);
    float moss=smoothstep(.51,.82,.55*relief.g+.45*weather.r+.24*shelf);
    vec3 cover=mix(vec3(.143,.173,.088),vec3(.214,.263,.113),weather.g)*(.82+.28*relief.r);
    stone=mix(stone,cover,moss*(.14+.46*shelf));
    float exposed=smoothstep(.018,.77,-vMeadowCover.y+(weather.r-.5)*.27+(relief.g-.5)*.13);
    diffuseColor.rgb=mix(diffuseColor.rgb,stone,exposed);
   }`);
 };
 material.customProgramCacheKey=()=>baseKey+'-meadow-weathered-beds-v3';
 material.needsUpdate=true;
}
