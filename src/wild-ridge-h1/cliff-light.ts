import * as T from 'three';
import type {Daybreak} from './daybreak';
import {morningMaterial} from './morning';
import {loam} from './orchard-light';

// The strata run through folds in the mesh, not along its triangle edges.
// Choose a vertical projection from the true face incline. Blending this
// with plan view keeps the hanging ledges and the wet cap of each rock.
const grainFunctions=/* glsl */`
 uniform sampler2D grainMap;
 vec4 slopeGrain(vec3 p,vec3 n){
  vec3 t=n*n;
  return texture2D(grainMap,p.zy)*t.x+texture2D(grainMap,p.xz)*t.y
       +texture2D(grainMap,p.xy)*t.z;
 }
 float crackLine(float x,float w){
  float aa=max(.003,fwidth(x));
  return (1.-smoothstep(w,w+aa,abs(fract(x)-.5)))*(1.-smoothstep(.21,.5,aa));
 }
`;

const rockFace=/* glsl */`
 vec3 p=worldPoint;
 vec3 face=normalize(cross(dFdx(p),dFdy(p)));
 vec4 big=slopeGrain(p*.023,face);
 vec4 chip=slopeGrain(p*.246,face);
 vec4 grit=slopeGrain(p*.65,face);
 vec2 along=vec2(p.x+.83*p.z,p.z-.61*p.x);
 float grain=big.r-.5;
 // Long bedding planes and steeper sets of cross joints. Slip the narrow
 // ledges in sections so a single band never encircles the hill.
 float alongBed=p.y+.25*along.x+4.6*sin(.033*along.y)+1.74*grain+.16*big.y;
 float split=along.y*.27+along.x*.13-.26*p.y+grain*.94+big.g*.11;
 float fracture=stratus(vec2(split*.7,alongBed*.14))+.19*(big.g-.5)+.067*(chip.g-.5);
 float block=stratus(vec2(split*.12,alongBed*1.72+fracture));
 float fine=1.-smoothstep(45.,208.,distance(cameraPosition,p));
 float joint=(1.-smoothstep(.0,.033,abs(fracture-.48)))*smoothstep(.33,.64,big.r)*fine;
 float bedEdge=(1.-smoothstep(.0,.068,abs(block-.49)))*smoothstep(.4,.73,big.g)*fine;
 float vein=crackLine((alongBed+big.g*.14)*1.05,.008)*smoothstep(.56,.83,big.g)*fine;
 float tone=.68+.26*block+.67*grain+.54*(big.g-.5)+.89*(chip.g-.5)+.31*(grit.b-.5)+.32*fracture;
 float sun=max(dot(face,sunDirection),0.)*weather.y;
 float shelf=smoothstep(.16,.83,face.y);
 vec3 mineral=mix(vec3(.44,.55,.60),vec3(.85,.79,.69),smoothstep(.26,.72,big.r));
 vec3 shale=mix(mineral*dot(outgoingLight,vec3(.23,.58,.19))*1.55,outgoingLight,.38);
 shale*=tone*(1.-.6*joint)*(1.-.51*bedEdge)*(.79+.52*sun+.24*shelf+.17*face.y);
 shale+=vec3(.092,.098,.086)*vein;
 // Groundwater darkens a band, then breaks into fine vertical fingers.
 vec2 fall=vec2(p.x*.114+p.z*.091,p.y*.009);
 vec4 damp=texture2D(grainMap,fall+vec2(.011*big.g,0.));
 float runs=smoothstep(.52,.74,damp.r+.09*grain+.075*(damp.a-.5));
 float film=pow(max(dot(reflect(normalize(p-cameraPosition),face),sunDirection),0.),19.);
 vec3 wet=shale*vec3(.35,.49,.56)+vec3(.052,.096,.125)*
          (.38*chip.g+.79*film)*smoothstep(.3,.86,damp.g);
 vec3 moss=mix(vec3(.016,.048,.028),vec3(.168,.196,.038),chip.g);
 float soft=smoothstep(.57,.78,big.r+.22*grain+.21*shelf+.1*runs+.28*(chip.g-.5));
 outgoingLight=mix(mix(shale,wet,runs),moss*(.28+.65*sun+.43*shelf)*tone,soft*.91);
`;

// Thin soil over scree at the feet of the valley trees. Use the same
// projection on the road apron and on the mountain behind it.
const scree=/* glsl */`
 vec3 p=worldPoint;
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 vec4 folds=slopeGrain(p*.042,n),veins=slopeGrain(p*.267,n);
 float lichen=smoothstep(.32,.78,folds.g+.32*(veins.r-.5)+.34*(n.y-.7));
 float wet=smoothstep(.47,.73,folds.r+.23*(veins.g-.5));
 vec3 shale=mix(vec3(.093,.082,.072),vec3(.027,.04,.056),wet);
 vec3 grass=mix(vec3(.016,.048,.035),vec3(.109,.135,.061),veins.g);
 vec3 cover=mix(shale,grass,lichen)*(.61+.66*folds.g+1.24*(veins.b-.5));
 float gleam=max(dot(n,sunDirection),0.)*weather.y;
 cover*=vec3(.52,.67,.83)+vec3(1.27,1.01,.57)*gleam;
 float mask=smoothstep(1160.,1370.,p.x)*(1.-smoothstep(2600.,2700.,p.x))*
   smoothstep(1490.,1680.,p.z)*(1.-smoothstep(2180.,2370.,p.z))*(1.-smoothstep(690.,760.,p.y));
 outgoingLight=mix(outgoingLight,cover,mask*(1.-smoothstep(155.,482.,distance(p,cameraPosition)))*.82);
`;

// Continue the rock beds around the return of the cliff, fading into the
// height field below the tea road and out towards the valley floor.
const bluff=/* glsl */`
 vec3 original=outgoingLight;
 ${rockFace}
 float wall=smoothstep(.18,.71,1.-face.y);
 float border=smoothstep(1890.,2260.,p.x)*(1.-smoothstep(3080.,3310.,p.x))*
              smoothstep(0.,148.,p.z)*(1.-smoothstep(806.,1020.,p.z));
 vec3 cover=mix(original*(.48+.41*big.g+.27*chip.g),moss,.32);
 outgoingLight=mix(original,mix(cover,outgoingLight,wall),border*.96);
 // The north side of these terrain tiles carries the first tea terraces.
 if(worldPoint.z<173.){${loam}}
`;

const civil=/* glsl */`
 vec3 p=worldPoint;
 vec3 face=normalize(cross(dFdx(p),dFdy(p)));
 vec4 large=slopeGrain(p*.087,face),sand=slopeGrain(p*.52,face);
 vec3 coords=vec3(p.x*.994-p.z*.103,p.y,p.z*.994+p.x*.103);
 vec2 castUV=abs(face.y)>.67?coords.xz:vec2(abs(face.z)>.74?coords.x:coords.z,p.y);
 vec2 panel=castUV/vec2(2.88,1.44);
 float groove=max(crackLine(panel.x,.0035),crackLine(panel.y,.005));
 float holes=length((fract(panel*vec2(3.,2.))-.5)*vec2(.96,.72));
 float dots=(1.-smoothstep(.014,.029,holes))*(1.-smoothstep(.018,.089,length(fwidth(castUV))));
 float stain=texture2D(grainMap,castUV*vec2(.23,.024)).a;
 float drip=smoothstep(.32,.81,.32*stain+.68*large.r);
 float rough=.92+.24*(sand.b-.5)+.21*(large.g-.5)+.11*cell(floor(panel+.5));
 outgoingLight*=rough*(1.-.17*groove-.48*dots-.28*drip);
 outgoingLight=mix(outgoingLight,outgoingLight*vec3(.64,.77,.55),smoothstep(.62,.81,large.r+.11*stain));
 outgoingLight+=vec3(.013,.016,.02);
`;

const column=/* glsl */`
 vec3 p=worldPoint;
 vec3 face=normalize(cross(dFdx(p),dFdy(p)));
 vec4 patina=slopeGrain(p*.26,face);
 vec3 base=diffuseColor.rgb;
 vec3 sky=vec3(.46,.59,.78)*(.84+.43*face.y);
 float relief=smoothstep(.055,.68,dot(face,sunDirection));
 float facing=smoothstep(.065,.66,-face.y);
 vec2 form=vec2(p.z*.52+.17*p.x,p.y*1.25);
 float dots=crackLine(form.y,.009);
 float pores=crackLine(form.x,.014);
 outgoingLight=base*(sky+vec3(.99,.79,.55)*relief*weather.y);
 outgoingLight*=.91+.39*(patina.g-.5)+.34*(patina.b-.5)-.14*dots-.09*pores;
 outgoingLight*=mix(1.,.64,facing);
`;

const masonry=/* glsl */`
 vec3 face=normalize(cross(dFdx(worldPoint),dFdy(worldPoint)));
 vec4 small=slopeGrain(worldPoint*.64,face);
 vec4 ripple=slopeGrain(worldPoint*.175,face);
 float value=.84+.67*(small.g-.5)+.56*(ripple.r-.5)+.32*(small.b-.5);
 float moss=smoothstep(.53,.73,ripple.r+.34*(small.g-.5)+.056*face.y);
 vec3 patina=mix(vec3(1.,1.,1.),vec3(.27,.49,.25),moss*.8);
 float edge=smoothstep(.18,.59,diffuseColor.r);
 outgoingLight=(outgoingLight+diffuseColor.rgb*vec3(.57,.43,.24))*patina*value;
 outgoingLight+=vec3(.25,.177,.075)*(.26+.64*max(face.y,0.))*(1.-moss)*edge;
`;

export function cliffLight(light:Daybreak,grain:T.Texture){
 function material(name:string,body:string,instance=false){
  const m=morningMaterial(!instance,light),base=m.onBeforeCompile;
  m.customProgramCacheKey=()=>'ravine-'+name;
  m.onBeforeCompile=(shader,renderer)=>{
   base.call(m,shader,renderer);
   shader.uniforms.grainMap={value:grain};
   shader.fragmentShader=grainFunctions+shader.fragmentShader.replace('#include <opaque_fragment>',
    '{'+body+'}\n#include <opaque_fragment>');
  };
  return m;
 }
 return {shale:material('shale',rockFace),floor:material('floor',scree),bluff:material('bluff',bluff),concrete:material('concrete',civil),
  column:material('column',column,true),stonework:material('stonework',masonry)};
}
export type CliffLight=ReturnType<typeof cliffLight>;
