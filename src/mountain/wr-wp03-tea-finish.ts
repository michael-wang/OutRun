import * as T from 'three';

type Kind='canopy'|'lane'|'soil'|'stone';
const header=`
 varying vec3 vWrTeaFinishLocal;
 float wrTeaSpeck(vec2 g){vec3 p=fract(vec3(g.xyx)*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
 float wrTeaLayer(vec2 p) {
  vec2 g=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(wrTeaSpeck(g),wrTeaSpeck(g+vec2(1,0)),f.x),
   mix(wrTeaSpeck(g+vec2(0,1)),wrTeaSpeck(g+vec2(1,1)),f.x),f.y);
 }
`;
const art:Record<Kind,string>={
 canopy:`
  vec2 v=p.xz*vec2(14.,18.);
  vec2 g=floor(v);
  vec2 ctr=vec2(.27+.46*wrTeaSpeck(g+vec2(7,2)),.26+.48*wrTeaSpeck(g+vec2(2,19)));
  vec2 h=fract(v)-ctr;
  float sl=wrTeaSpeck(g+vec2(3,7))-.5;
  float shape=length(vec2(h.x+sl*h.y,h.y*1.72));
  float blade=(1.-smoothstep(.18,.40,shape))*nearTea;
  float veining=broad*.08+blade*(.18+.22*wrTeaSpeck(g));
  diffuseColor.rgb*=.76+veining+.33*wrTeaLayer(p.xz*vec2(1.6,3.2));
  diffuseColor.rgb+=blade*vec3(.038,.067,.018);
 `,
 lane:`
  vec2 streak=p.xz*vec2(.81,3.7);
  float channel=wrTeaLayer(streak)*.72+wrTeaLayer(p.xz*.19)*.28;
  float grit=wrTeaLayer(p.xz*10.);
  diffuseColor.rgb*=.89+.29*channel+.18*nearTea*grit;
 `,
 soil:`
  float contour=p.z+13.*sin(p.x*.012)+6.*sin(p.x*.028+.4);
  float right=smoothstep(20.,30.,p.x)*(1.-smoothstep(117.,128.,p.x))*smoothstep(230.,238.,contour)*(1.-smoothstep(270.,279.,contour));
  float lower=smoothstep(-118.,-106.,p.x)*(1.-smoothstep(-54.,-45.,p.x))*smoothstep(249.,257.,contour)*(1.-smoothstep(331.,342.,contour));
  float upper=smoothstep(-26.,-17.,p.x)*(1.-smoothstep(52.,64.,p.x))*smoothstep(258.,268.,contour)*(1.-smoothstep(327.,339.,contour));
  float farm=max(right,max(lower,upper));
  vec3 triplanar=normalize(cross(dFdx(p),dFdy(p)));
  float soilAngle=smoothstep(.45,.90,abs(triplanar.y));
  float worked=.68+.40*wrTeaLayer(vec2(p.x*.32,contour*1.7)) + .15*wrTeaLayer(p.xz*.064);
  vec3 tanSoil=mix(vec3(.23,.179,.119),vec3(.315,.25,.166),broad);
  diffuseColor.rgb=mix(diffuseColor.rgb,tanSoil*worked,farm*soilAngle*.65);
 `,
 stone:`
  vec3 stoneFace=normalize(cross(dFdx(p),dFdy(p)));
  float rim=wrTeaLayer(vec2((p.x-p.z*.76)*2.3,p.y*3.7));
  float top=abs(stoneFace.y);
  diffuseColor.rgb*=.84+.24*rim+.13*top+.17*nearTea*wrTeaLayer(p.xz*8.);
 `,
};
export function dressTeaGroundFinish(scene:T.Object3D,site:T.Object3D) {
 const touched=new Set<T.Mesh>();
 const attach=(o:T.Mesh,kind:Kind)=>{
  if(touched.has(o))return;
  const patch=(orig:T.Material)=>{
   if(!(orig instanceof T.MeshStandardMaterial)||orig.transparent)return orig;
   const m=orig.clone(),compile=orig.onBeforeCompile,cache=orig.customProgramCacheKey();
   m.onBeforeCompile=(s,r)=>{
    compile.call(orig,s,r);
    s.vertexShader='varying vec3 vWrTeaFinishLocal;\n'+s.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\nvWrTeaFinishLocal=position;');
    s.fragmentShader=header+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     {vec3 p=vWrTeaFinishLocal;
      float nearTea=1.-smoothstep(20.,86.,length(vViewPosition));
      float broad=wrTeaLayer(p.xz*.31);
      ${art[kind]}
     }`);
   };
   m.customProgramCacheKey=()=>cache+'|wr-tea-finish-'+kind;
   return m;
  };
  o.material=Array.isArray(o.material)?o.material.map(patch):patch(o.material);
  touched.add(o);
 };
 for(const child of scene.children){
  if(!child.name.replaceAll('_',' ').startsWith('Continuous hillside from valley floor'))continue;
  child.traverse(o=>{if(o instanceof T.Mesh)attach(o,'soil');});
 }
 site.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  if(/^Trimmed contour tea canopies/.test(o.name))attach(o,'canopy');
  else if(/^(?:Ochre|HarvestLane)/.test(o.name))attach(o,'lane');
  else if(/^(?:Founded dry-laid|Tea estate stone|StoneWatercourse)/.test(o.name))attach(o,'stone');
 });
 return touched.size;
}