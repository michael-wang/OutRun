import * as T from 'three';
import type {Daybreak} from './daybreak';
import {morningMaterial} from './morning';

const greenhouse=/* glsl */`
 vec3 p=worldPoint;
 vec3 n=normalize(normal*mat3(viewMatrix));
 vec3 toEye=cameraPosition-p;
 vec3 eye=normalize(toEye);
 float nearby=1.-smoothstep(80.,350.,length(toEye));
 vec3 axis=normalize(vec3(1.,0.,0.));
 if(p.y>990.)axis=vec3(-.946,0.,-.324);
 vec3 right=vec3(-axis.z,0.,axis.x);
 vec3 q=vec3(dot(right,p),p.y,dot(axis,p));
 vec2 uv=abs(n.y)>.7?q.xz:vec2(q.x+q.z,q.y);
 vec4 face=texture2D(grainMap,uv*vec2(.17,.28));
 vec4 stain=texture2D(grainMap,uv*vec2(.52,.042));
 // Pressed steel, the thin shadow under each lap, fired tile at the base.
 float roof=smoothstep(.71,.92,n.y);
 float rib=dot(q,vec3(0.,0.,1.))/.265;
 float resolve=1.-smoothstep(.09,.53,fwidth(rib));
 float ridge=sin(6.2831853*rib);
 float edge=resolve*smoothstep(.57,.92,ridge);
 vec2 joints=abs(fract(uv*vec2(2.5,5.))-.5);
 float grout=smoothstep(.445,.49,max(joints.x,joints.y))*(1.-smoothstep(.05,.33,fwidth(uv.x*3.)));
 float teal=smoothstep(.015,.13,diffuseColor.g-diffuseColor.r);
 float dust=.71*stain.r+.29*face.g;
 float rain=smoothstep(.51,.78,dust);
 float aged=1.+.54*(face.b-.5)+.36*(face.g-.5)-.21*rain;
 float corrugation=1.+.18*edge-.125*resolve*ridge;
 float reflection=pow(max(0.,dot(reflect(-eye,n),sunDirection)),28.);
 vec3 enamel=outgoingLight*aged*mix(1.,corrugation,roof);
 enamel+=vec3(.043,.051,.032)*grout*teal*(1.-smoothstep(.01,.19,diffuseColor.b-diffuseColor.g))*(1.-roof);
 enamel+=vec3(.95,.61,.27)*reflection*weather.y*(.17+.39*edge);
 // Diffuse light inside the two open sorting sheds, in world coordinates.
 vec3 shed=p-vec3(80.,849.18,29.);
 float open=smoothstep(18.,23.,p.z)*(1.-smoothstep(40.,46.,p.z));
 float under=open*(1.-smoothstep(3.9,5.5,shed.y))*(1.-smoothstep(15.,19.,abs(shed.x)));
 float lamp=1.-smoothstep(1.,5.1,length(vec2(mod(shed.x+3.,6.)-3.,shed.z+1.)));
 enamel+=vec3(1.65,.87,.36)*(.37+.96*lamp)*under*(diffuseColor.rgb+.032);
 float morning=1.-smoothstep(158.,176.,p.x);
 enamel+=vec3(.19,.13,.105)*morning*(.23+.77*abs(n.y))*diffuseColor.rgb;
 outgoingLight=mix(outgoingLight,enamel,nearby);
`;

// Leaf masses use centimetre-scale detail close to the car and metre-scale
// gaps seen across the hollow. Darken the old shoots under the cut surface.
const hedge=/* glsl */`
 vec3 p=worldPoint;
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 vec3 eye=normalize(cameraPosition-p);
 float range=length(cameraPosition-p);
 vec2 pos=vec2(.71*p.x+.7*p.z+.33*p.y,.7*p.x-.71*p.z+.6*p.y);
 vec4 row=texture2D(grainMap,pos*.093);
 vec4 sprout=texture2D(grainMap,pos*.84+.13*row.rg);
 vec4 tip=texture2D(grainMap,pos*3.71);
 float near=1.-smoothstep(40.,223.,range);
 float buds=smoothstep(.42,.63,sprout.g+.17*(row.r-.5)+.26*(tip.r-.48));
 float patches=.61*row.g+.39*row.r;
 float green=smoothstep(.06,.25,diffuseColor.g-diffuseColor.b);
 float top=clamp(.24+.91*n.y,0.,1.);
 float lit=max(dot(n,sunDirection),0.);
 float forward=pow(clamp(-dot(eye,sunDirection),0.,1.),4.);
 vec3 bush=mix(vec3(.157,.38,.28),vec3(.78,1.,.54),top);
 bush*=.69+.33*lit+.29*patches;
 float tender=smoothstep(.39,.71,patches+.31*buds);
 bush+=vec3(.62,.47,.047)*top*(.41*lit+.41*forward+.42*tender);
 vec3 old=outgoingLight;
 vec3 crop=old*bush;
 crop*=.37+.92*patches+.34*near*(sprout.r-.5)+.42*near*(buds-.25);
 crop+=vec3(.173,.26,.034)*near*green*tender*top*buds*(.39+.83*lit);
 crop+=vec3(.008,.032,.014);
 outgoingLight=mix(old*(.54+.66*patches),crop,green);
`;

export const loam=/* glsl */`
 vec3 p=worldPoint;
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 vec2 fieldUV=p.xz+vec2(.34,-.69)*p.y;
 vec3 clod=texture2D(grainMap,.084*fieldUV).rgb;
 vec3 pores=texture2D(grainMap,.31*fieldUV).rgb;
 vec3 soil=texture2D(grainMap,.012*fieldUV).rgb;
 float patches=.62*soil.r+.38*clod.r;
 float seam=p.y+.18*p.x+7.*sin(p.z*.024);
 float shelf=smoothstep(.12,.84,n.y);
 float bed=.72+.18*sin(.74*seam+soil.g)+.41*(soil.g-.5);
 float face=.38+.6*max(0.,dot(n,sunDirection));
 vec3 rock=mix(vec3(.083,.078,.059),vec3(.19,.146,.09),clod.g)*bed;
 vec3 scrub=mix(vec3(.025,.082,.056),vec3(.143,.217,.067),smoothstep(.32,.7,patches));
 vec3 floor=mix(rock,scrub,shelf)*face*(.58+.84*clod.g+.62*(pores.r-.5));
 float nearby=1.-smoothstep(260.,420.,length(cameraPosition-p));
 float tea=smoothstep(1990.,2210.,p.x)*(1.-smoothstep(15.,173.,p.z));
 float fruit=(1.-smoothstep(1350.,1550.,p.x))*(1.-smoothstep(360.,545.,p.z));
 float area=max(fruit,tea);
 outgoingLight=mix(outgoingLight,outgoingLight*(.31+.63*patches+.57*(pores.g-.5))+
  floor*mix(.22,.67,tea),nearby*area*.86);
`;

export function orchardLight(light:Daybreak,grain:T.Texture){
 function apply(name:string,source:string,instance=false){
  const material=morningMaterial(!instance,light),base=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'ridge-farm-'+name;
  material.onBeforeCompile=(s,r)=>{
   base.call(material,s,r);
   s.uniforms.grainMap={value:grain};
   s.fragmentShader='uniform sampler2D grainMap;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
    '{'+source+'}\n#include <opaque_fragment>');
  };
  return material;
 }
 return {yard:apply('yard',greenhouse,true),hedge:apply('hedge',hedge),soil:apply('soil',loam)};
}
export type OrchardLight=ReturnType<typeof orchardLight>;
