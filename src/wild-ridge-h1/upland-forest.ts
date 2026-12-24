import * as T from 'three';
import type {Daybreak} from './daybreak';
import {cultivated} from './farms';
import {riverX,waterY,type Land} from './land';
import {Props,rgb,type Faces} from './mesh';
import {morningMaterial} from './morning';
import {seed,type Grove} from './ravine-grove';
import {inTeaSpur} from './tea-spur';

const {abs,cos,sin}=Math;
const {smoothstep:sm}=T.MathUtils;

// Two interlocking sprays share the broadleaf atlas with the near trees.
// Sink the bottom of both sprays into the slope. The tips stay in world
// space as the same saddle comes back into view from the factory road.
function treetops(){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([
  -.57,-.32,0,.57,-.32,0,-.49,1,0,.49,1,0,
  0,-.34,-.53,0,-.34,.53,.1,.91,-.52,.1,.91,.52
 ],3));
 g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,1,0,0,0,1,1,0,1],2));
 const tone:number[]=[],profile:number[]=[];
 for(let i=0;i<8;i++){
  const high=(i&2)!==0,v=high?.91:.44;
  tone.push(v,v,v);
  profile.push(high?.47:.12,high?.87:.28,5800);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(tone,3));
 g.setAttribute('profile',new T.Float32BufferAttribute(profile,3));
 g.setIndex([0,1,2,1,3,2,4,5,6,5,7,6]);g.computeVertexNormals();return g;
}

// Between the crowns the ground reads as a continuous canopy. The second
// channel picks out the backs of steep cuts, including the gallery seen
// from the far bank. Both projections use the same mipmapped forest grain.
function hillside(base:T.Material,grain:T.Texture){
 const mat=base.clone();
 mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-upland';
 mat.onBeforeCompile=(shader,renderer)=>{
  base.onBeforeCompile(shader,renderer);
  shader.uniforms.uplandGrain={value:grain};
  shader.vertexShader='attribute vec2 growth; varying vec2 vGrowth;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvGrowth=growth;');
  shader.fragmentShader='uniform sampler2D uplandGrain; varying vec2 vGrowth;\n'+shader.fragmentShader
   .replace('#include <opaque_fragment>',/* glsl */`
    {
     vec3 p=worldPoint;
     vec2 groveUV=p.xz+vec2(.21,-.13)*p.y;
     vec2 grove=texture2D(uplandGrain,groveUV*.0038).rg;
     vec2 leaves=texture2D(uplandGrain,groveUV*.0157).rg;
     float fleck=1.+1.36*(grove.r-.5)+1.12*(grove.g-.5)+1.27*(leaves.g-.5);
     vec3 shoots=mix(vec3(.78,.88,.99),vec3(1.28,1.13,.83),grove.r);
     vec2 bed=vec2(p.x+.73*p.z,p.y+.16*p.x-.23*p.z+4.5*grove.r);
     vec2 strata=texture2D(uplandGrain,bed*vec2(.005,.021)).ga;
     float ledge=.70+1.37*(strata.x-.5)+.79*(strata.y-.5)+.87*(grove.r-.5);
     float moss=smoothstep(.52,.75,.55*grove.g+.45*strata.y+.34*(leaves.r-.5));
     vec3 cliff=mix(vec3(.84,.94,.99),vec3(.29,.61,.38),moss);
     outgoingLight*=mix(vec3(1.),cliff*max(.31,ledge),vGrowth.y);
     outgoingLight*=mix(vec3(1.),shoots*max(.36,fleck),vGrowth.x);
    }
    #include <opaque_fragment>`);
 };
 return mat;
}

export function uplandForest(scene:T.Scene,land:Land,grove:Grove,light:Daybreak,grain:T.Texture){
 const plain=morningMaterial(true,light),finishes=new Map<T.Material,T.Material>();
 const growth:number[]=[],trees=new Props(),tops=treetops();
 // Keep the shared cutout material when morningLight shades plain surfaces.
 const stands=new T.Group();stands.name='遠坡闊葉林';scene.add(stands);
 function paint(k:number,x:number,y:number,z:number,slope:number,direction:number,tint:T.Color,place:boolean){
  const d=land.near[k],s=land.station[k];
  const rock=sm(slope,7,17)*sm(d,24,74);
  if(d<=54||y<=waterY(z)+6||abs(x-riverX(z))<48||cultivated(x,z)||inTeaSpur(x,z)){
   growth.push(0,255*rock);return;
  }
  // Break up the upper forest edge with sheltered hollows and windswept
  // spurs. The long folds set the stand colour, not rows of individual trees.
  const fold=sin(.009*x+.015*z+1.24*cos(.023*x))+.81*cos(.013*x-.008*z+.026*y);
  const pocket=sin(.041*z-.029*x+fold)+.56*sin(.064*x+.055*z);
  const damp=sm(.73*fold+.53*pocket+.34*cos(.072*y-.03*z),-1.53,1.35);
  const shoulder=sm(d,54,117)*sm(y-waterY(z),6,54);
  const edge=1-sm(y-71*fold-22*pocket,1460,1690);
  const slopeLimit=1-sm(slope,6.8+3*damp,15.6);
  const cover=shoulder*edge*slopeLimit*(.64+.36*sm(damp,.025,.45));
  const sun=sm(direction,-.05,.95);
  tint.lerp(rgb(0x163938),cover).lerp(rgb(0x507031),sun*cover*(1-.67*damp));
  growth.push(255*cover,255*rock);
  // Tile edges share the mask. Only one tile owns each tree.
  if(!place||x>1440&&x<2900&&z>1680&&z<2440)return;
  const u=x+4.5*cos(k*6.83),v=z+4.5*sin(k*3.64);
  // Low, broken thickets cling to the outer folds of the gallery and
  // the uncultivated banks below the tea houses. Keep the faces exposed.
  const gallery=s>1510&&s<1870&&x<1400;
  const farms=s>10500&&s<11250&&y>985;
  // The gallery spur is visible from both sides. Keep scrub attached to
  // the two flanks, even where the difference in elevation exceeds 20 m.
  if(gallery&&d<120&&slope>4&&z>246&&z<528){
   const band=sin(.075*v+.072*y)+.48*cos(.176*u-.093*v);
   if(band+.57*seed(k)>.08||slope<12){
    const h=3.7+4.2*seed(k+7),a=x+3.8*sin(k*1.74),b=z+4*cos(k*5.19);
    grove.crown(new T.Vector3(a,land.at(a,b)+.22*h,b),h,k+8);
   }
  }
  if((gallery||farms)&&slope>5&&slope<26&&d<155&&
     damp+.61*seed(k-19)+.31*sin(.19*y-.1*z)>.71&&!cultivated(u,v)){
   const h=3.3+3.8*seed(k+51);
   grove.crown(new T.Vector3(u,land.at(u,v)+.33*h,v),h,k);
  }
  if(d<=73)return;
  if(d<168&&(s<1430||s>9730)){
   // Keep the hand-framed orchard and tea roadside stands.
   const strand=sin(.012*x+.024*z+sin(.014*x))+.87*cos(.029*x-.008*z+.039*y)+.51*sin(.048*x+.063*z);
   if(y<=604||y>=1300||strand+.81*sin(k*2.17)<=.94||slope>=10.8)return;
   const base=new T.Vector3(u,land.at(u,v),v);
   if(sin(x*.024-z*.022)+.72*sin(.42*k)>.82)grove.pine(base,17+6*cos(13.5*k),k);
   else grove.tree(base,13+6*cos(13.5*k),k);
   return;
  }
  if(seed(k+32)>=cover*(.25+.62*damp)||slope>12.5||cultivated(u,v)||inTeaSpur(u,v))return;
  const h=(10+9*seed(k+4)+3*damp)*(.58+.42*cover);
  const r=h*(.83+.56*seed(k-27)),tone=direction<.18?0x689898:damp>.6?0x92b4a3:0xc4d693;
  trees.put(new T.Vector3(u,land.at(u,v),v),r,h,r,tone,k,tops,.13*sin(k));
 }
 function flush(faces:Faces,base:T.Material=plain){
  let material=finishes.get(base);
  if(!material){material=hillside(base,grain);finishes.set(base,material);}
  const g=faces.geometry();
  g.setAttribute('growth',new T.Uint8BufferAttribute(growth,2,true));growth.length=0;
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;scene.add(mesh);
  trees.flush(stands,grove.leafy);grove.flush();
 }
 return {paint,flush};
}
