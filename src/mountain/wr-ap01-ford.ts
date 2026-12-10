type WorkSlice=()=>Promise<void>|undefined;
import {wildRidgeLocalQuery} from './wr-local-query';
import {wrSceneAsphaltGLSL,wrSceneSedimentGLSL,wrSceneSedimentNormalGLSL} from './wr-scene-sediment';
import data from '../../content/stages/mountain/wr-ap01-ford.json' with {type:'json'};
import * as T from 'three';
import {integration,h3Repair,h3RoadUse,roadAtZ,stationAtZ} from './canyon-road';
import {fordMudColorGLSL as fordMudV1,fordMudNormalsGLSL as fordMudNormalsV1} from './wr-ford-mud-v1';
import {fordMudColorGLSL,fordMudNormalsGLSL,fordMudFilmGLSL} from './wr-ford-mud';

import {fordBedHeader,fordBedColor,fordBedFinish,fordOutwashGLSL,fordOutwashFinish,fordBedReflection,fordSkyline,mountFordBedStones} from './wr-ford-bed-details';

const {stageLayout:layout}=data;
const {localFadeZ:[start,full,leave,end]}=layout;
const scope={start,full,leave,end};
const crossings=[layout,...layout.additionalCrossings];
export const ap01FordWindow=()=>integration&&[
 stationAtZ(integration.ford.z+scope.start),stationAtZ(integration.ford.z+scope.end),
] as const;
export const wrFordScenicWindows=()=>integration&&crossings.map(c=>c.localFadeZ.map(z=>stationAtZ(integration!.ford.z+z)));
type Kind='bed'|'bank'|'boulder'|'water'|'toe'|'entryPavement';
type Ford=NonNullable<typeof integration>['ford'];
const fract=(v:number)=>v-Math.floor(v);
const hash=(i:number,j:number,k:number)=>fract(Math.sin(i*127.1+j*311.7+k*74.71)*43758.5453123);
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const gl=(n:number)=>n.toFixed(6);
function fade(a:number,b:number,t:number){
 const x=Math.min(1,Math.max(0,(t-a)/(b-a)));
 return x*x*(3-2*x);
}
const wrap=(i:number,n:number)=>(i%n+n)%n;

// Asset Library: original repeating pebble atlas, baked once at 128px.
// R = rounded stone/gravel value, G = broken-edge mask, B = pebble tint.
let atlas:T.DataTexture|undefined;
function pebbleAtlas(){
 if(atlas)return atlas;
 const n=128,cells=18, data=new Uint8Array(n*n*4);
 const masks=(u:number,v:number,c:number,s:number)=>{
  const a=Math.floor(u*c),b=Math.floor(v*c), x=fade(0,1,fract(u*c)), y=fade(0,1,fract(v*c));
  const h=(i:number,j:number)=>hash(wrap(i,c),wrap(j,c),s);
  return lerp(lerp(h(a,b),h(a+1,b),x),lerp(h(a,b+1),h(a+1,b+1),x),y);
 };
 const motifs=Array.from({length:cells*cells},(_,i)=>{
  const a=i%cells,b=Math.floor(i/cells),angle=hash(a,b,2)*Math.PI*2;
  return {x:lerp(.22,.78,hash(a,b,0)),y:lerp(.22,.78,hash(a,b,1)),cx:Math.cos(angle),cy:Math.sin(angle),
   a:lerp(.22,.65,hash(a,b,3)),b:lerp(.23,.58,hash(a,b,4)),grey:hash(a,b,5),tint:hash(a,b,6)};
 });
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,i=Math.floor(u*cells),j=Math.floor(v*cells);
  let nearest=2,grey=.34,tone=.5;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
   const a=i+di,b=j+dj,p=motifs[wrap(b,cells)*cells+wrap(a,cells)];
   const px=u*cells-a-p.x,py=v*cells-b-p.y;
   const xx=(px*p.cx+py*p.cy)/p.a, yy=(-px*p.cy+py*p.cx)/p.b;
   const d=Math.sqrt(xx*xx+yy*yy)*(.95+.11*Math.cos(5*xx-3*yy+p.tint*6));
   if(d>=nearest)continue;
   const w=1-fade(.74,1.10,d),bevel=(1-fade(.42,.95,d))*.20-(1-fade(.91,1.17,d))*.13;
   grey=lerp(.36+bevel,.38+.43*p.grey+bevel-.12*yy-.1*xx,w);
   tone=lerp(.5,p.tint,w);nearest=d;
  }
  const i4=(y*n+x)*4;
  data[i4]=255*Math.min(1,Math.max(0,grey+.12*(hash(x,y,13)-.5)));
  data[i4+1]=255*masks(u,v,7,9);
  data[i4+2]=255*tone;
  data[i4+3]=255;
 }
 atlas=new T.DataTexture(data,n,n,T.RGBAFormat);
 atlas.name='WR AP01 — rounded creek pebble palette';
 atlas.wrapS=atlas.wrapT=T.RepeatWrapping;atlas.generateMipmaps=true;
 atlas.minFilter=T.LinearMipmapLinearFilter;atlas.magFilter=T.LinearFilter;atlas.anisotropy=4;atlas.needsUpdate=true;
 return atlas;
}
const bed=`
 #include <color_fragment>
 float apScope=apRange(vApFord.z);
 float apWet=0.0;
 if(apScope>.001){
  vec2 p=vApFord.xz;
  float bank=apBank(p);
  float d=apDepth(vApFord);
  vec3 grain=texture2D(apTile,vec2(p.x*.39+p.y*.14,p.y*.40-p.x*.17)).rgb;
  vec3 patches=texture2D(apTile,p*.071+vec2(.19,.63)).rgb;
  float deposit=apDeposit(p,bank,patches.g,grain.g);
  float wetEdge=bank+1.18*(patches.g-.5)+.43*(grain.g-.5);
  float skim=smoothstep(-.36,.04,d)*smoothstep(-1.65,.43,wetEdge);
  // A wet but exposed fringe and rounded gravel bars on both shores.
  float capillary=smoothstep(-2.10,-.29,wetEdge)*(1.0-smoothstep(-.65,-.07,d));
  apWet=clamp(max(skim,capillary*.38+deposit*.62),0.0,1.0);
  float gravel=.62+.87*grain.r;
  vec3 dry=mix(vec3(.227,.153,.091),vec3(.445,.336,.203),patches.g)*gravel;
  vec3 damp=mix(vec3(.068,.087,.064),vec3(.291,.285,.213),grain.r)*(.90+.26*grain.b);
  damp*=1.0-deposit*(.12+.16*(1.0-grain.r));
  // Middle crossing is cooler exposed shingle; the lower outwash is warmer silt.
  float silver=apSubsequent(vApFord.z).x, silt=apSubsequent(vApFord.z).y;
  dry=mix(dry,dry*vec3(.88,1.02,1.16),silver*.85);
  damp=mix(damp,damp*vec3(.88,1.03,1.12),silver*.70);
  dry=mix(dry,dry*vec3(1.08,.98,.86),silt*.82);
  damp=mix(damp,damp*vec3(1.10,1.0,.88),silt*.72);
  vec3 riverBed=mix(dry,damp,apWet);
  AP_BANK_MASK
  diffuseColor.rgb=mix(diffuseColor.rgb,riverBed,apScope*.93);
 }
`;
const boulder=`
 #include <color_fragment>
 float scope=apRange(vApFord.z);
 if(scope>.001){
  vec3 p=vApFord;
  vec2 uv=vec2(p.x*.38+p.z*.25+p.y*.19,p.z*.11+p.y*.69-p.x*.14);
  vec3 grit=texture2D(apTile,uv).rgb;
  float seam=sin(8.4*p.y-1.55*p.z+1.2*p.x+2.3*grit.g);
  float vein=.83+.28*smoothstep(-.10,.55,seam);
  float lichen=smoothstep(.62,.86,texture2D(apTile,uv*.31).g);
  vec3 stone=diffuseColor.rgb*(.70+.78*grit.r)*vein;
  stone=mix(stone,stone*vec3(.79,1.11,.69),lichen*.47);
  diffuseColor.rgb=mix(diffuseColor.rgb,stone,scope*.83);
 }
`;
const water=`
 #include <color_fragment>
 float scope=apRange(vApFord.z);
 if(scope>.001){
  vec2 q=vApFord.xz;
  float ndv=clamp(normalize(cameraPosition-vApWorld).y,0.0,1.0);
  float fresnel=pow(1.0-ndv,3.0);
  float bank=apBank(q);
  vec3 riffle=texture2D(apTile,vec2(.87*q.x+.02*q.y,.185*q.y-apClock*.13)).rgb;
  vec3 edgeNoise=texture2D(apTile,q*vec2(.83,.36)).rgb;
  float ridge=.5+.5*sin(q.x*7.8+q.y*1.22-apClock*2.5+4.0*riffle.g);
  float deposit=apDeposit(q,bank,edgeNoise.g,riffle.g);
  float wetMask=smoothstep(-.025,.59,bank+.67*(edgeNoise.g-.5));
  float streak=smoothstep(.73,.99,ridge)*smoothstep(.49,.80,riffle.g);
  float rip=smoothstep(.50,.79,edgeNoise.r)*smoothstep(.73,.99,ridge)*
    smoothstep(.10,.44,bank)*(1.0-smoothstep(.48,2.4,bank));
  // Two threads are tied to rock feet surveyed from the original ford GLB.
  // Downstream lobes read as water breaking on a stone, not a floating circle.
  vec2 toeA=(q-vec2(AP_TOE_A))*vec2(1.52,.69);
  vec2 toeB=(q-vec2(AP_TOE_B))*vec2(1.48,.69);
  float rockFlow=(exp(-4.0*abs(length(toeA)-.78))*smoothstep(-.67,.52,toeA.y)
    +exp(-4.2*abs(length(toeB)-.70))*smoothstep(-.66,.49,toeB.y))
    *(.70+.30*sin(apClock*2.45+q.y*.52));
  float calm=1.0-.78*smoothstep(22.0,72.0,length(cameraPosition.xz-vApWorld.xz));
  vec2 later=apSubsequent(vApFord.z);
  if(later.x+later.y>.001){
   rockFlow+=later.x*apTurbulence(q,vec2(AP_RIFFLE2_A),vec2(AP_RIFFLE2_B),.18)
    +later.y*apTurbulence(q,vec2(AP_RIFFLE3_A),vec2(AP_RIFFLE3_B),.4);
  }
  float ink=clamp(streak*.62*calm+rip*.68+rockFlow*.72,0.0,1.0);
  vec3 base=mix(vec3(.129,.232,.190),vec3(.32,.49,.48),fresnel);
  base=mix(base,vec3(.66,.75,.66),ink*.74);
  diffuseColor.rgb=mix(diffuseColor.rgb,base,scope);
  diffuseColor.a=mix(diffuseColor.a,wetMask*(.19+.23*fresnel+.41*ink)*(1.0-deposit*.33),scope);
 }
`;

const dryExit=`
 float exitWeight=apDryExit(vApFord.z);
 if(exitWeight>.001){
  vec2 p=vApFord.xz;
  vec3 grit=texture2D(apTile,vec2(p.x*.31+p.y*.10,p.y*.37-p.x*.08)).rgb;
  vec3 fan=texture2D(apTile,vec2(p.x*.041+p.y*.004,p.y*.027-p.x*.004)).rgb;
  float scatter=smoothstep(.37,.64,fan.g+.17*(grit.g-.5));
  float gravel=smoothstep(.39,.76,grit.r);
  vec3 hardpan=diffuseColor.rgb*vec3(1.08,.98,.86);
  vec3 shingle=mix(hardpan*.78,hardpan*1.16,gravel);
  vec3 outwash=mix(hardpan*(.87+.22*grit.r),shingle,scatter*.91);
  diffuseColor.rgb=mix(diffuseColor.rgb,outwash,.97*exitWeight);
 }
`;
const dryEntry=`
 // Blend the two original race-deck primitives in the authored mixed-face
 // interval (local z 165–212 m). Public asphalt is never given this material.
 vec2 seamP=vApFord.xz;
 float seamZ=seamP.y;
 float seamWeight=apBand(seamZ,vec4(151.0,164.0,213.0,232.0));
 if(seamWeight>.001){
  vec3 grit=texture2D(apTile,seamP*vec2(.40,.48)).rgb;
  float fan=texture2D(apTile,seamP*vec2(.19,.070)).g-.5;
  float mixZ=smoothstep(164.0,211.0,seamZ+12.0*fan+2.5*(grit.g-.5));
  float stone=smoothstep(.39,.75,grit.r);
  vec3 ash=vec3(.116,.123,.128), dust=vec3(.267,.199,.147);
  vec3 settle=mix(ash,dust,mixZ)*mix(.94,1.06,stone);
  diffuseColor.rgb=mix(diffuseColor.rgb,settle,.94*seamWeight);
 }
`;
function material(old:T.MeshStandardMaterial,role:Kind,ford:Ford,time:{value:number},exit=true,entry=false,mud=false,film=false,highlight=film,scenicFinish=false,bedDetails=0){
 const m=old.clone(),c=ford.creek,w=c.crossingWidth;
 m.name=old.name+' / WR AP01';
 const sediment=scenicFinish&&(role==='bed'||role==='bank');
 const approachGravel=sediment&&role==='bed'&&(old.name==='Gravel'||old.name==='Damp gravel');
 const sceneColor=sediment?wrSceneSedimentGLSL(approachGravel):scenicFinish&&role==='entryPavement'?wrSceneAsphaltGLSL:'';
 m.customProgramCacheKey=()=> 'wr-ford-scenic-dry-exit:'+role+':'+exit+':'+entry+':'+mud+':'+film+':'+highlight+':'+scenicFinish+(approachGravel?':approach-gravel':'')+(bedDetails?':h3-bed-details:'+bedDetails:'');
 const offset=[ford.x,ford.y,ford.z].map(gl).join(',');
 const intro=[
 'varying vec3 vApFord;',
 'varying vec3 vApWorld;',
 'uniform sampler2D apTile;',
 'uniform float apClock;',
 'float apBand(float z,vec4 edge){return smoothstep(edge.x,edge.y,z)*(1.0-smoothstep(edge.z,edge.w,z));}',
 'float apDryExit(float z){return apBand(z,vec4('+layout.exit.localDryZ.map(gl).join(',')+'));}',
 'vec2 apSubsequent(float z){return vec2(apBand(z,vec4('+crossings[1].localFadeZ.map(gl).join(',')+')),apBand(z,vec4('+crossings[2].localFadeZ.map(gl).join(',')+')));}',
 'float apRange(float z){vec2 n=apSubsequent(z); return max(apBand(z,vec4('+crossings[0].localFadeZ.map(gl).join(',')+')),max(n.x,n.y));}',
 'float apTurbulence(vec2 q,vec2 a,vec2 b,float phase){',
 'vec2 v=(q-a)*vec2(1.62,.62), u=(q-b)*vec2(1.39,.59);',
 'return (exp(-4.2*abs(length(v)-.71))*smoothstep(-.65,.53,v.y)+exp(-4.1*abs(length(u)-.69))*smoothstep(-.67,.49,u.y))*(.70+.3*sin(apClock*2.45+q.y*.52+phase));}',
 'float apCenter(float z){return '+gl(c.base)+'+'+gl(c.bend)+'*sin(z/'+gl(c.length)+')+'+gl(c.bend*.38)+'*sin(z/'+gl(c.length*.55)+');}',
 'float apBank(vec2 p){float z=p.y;',

 'float w='+gl(c.width)+'*(1.0+.13*sin(z*.024)+.10*sin(z*.013));',
 ...(w?w.centers.map(center=>'w+='+gl(w.add)+'*(1.0-smoothstep('+gl(w.full)+','+gl(w.full+w.fade)+',abs(z-'+gl(center)+')));'):[]),
 'return w-abs(p.x-apCenter(z));}',
 'float apDepositPatch(vec2 p,float bank,float bankSide,vec4 spec,float grain,float rough){',
 'float z=(p.y-spec.x)/spec.z;',
 'float shore=(bank-(spec.w*.16+.34*z))/(spec.w*(.81+.22*grain));',
 'float edge=(z*z*(.99+.31*rough)+shore*shore)/(.81+.29*grain);',
 'return (1.0-smoothstep(.47,1.08,edge))*step(.5,bankSide*spec.y);}',
 'float apDeposit(vec2 p,float bank,float grain,float rough){float bankSide=sign(p.x-apCenter(p.y));float a=0.0;',
 ...crossings.flatMap(crossing=>crossing.shoreDeposits).map(row=>'a=max(a,apDepositPatch(p,bank,bankSide,vec4('+row.map(gl).join(',')+'),grain,rough));'),
 'return a;}',
 'float apDepth(vec3 p){return '+gl(c.waterHead)+'-'+gl(c.waterDrop)+'*p.z-p.y;}'
 ].join('\n')+'\n';
 m.onBeforeCompile=(s)=>{
  s.uniforms.apTile={value:pebbleAtlas()};s.uniforms.apClock=time;
  s.vertexShader=('varying vec3 vApFord;\nvarying vec3 vApWorld;\n'+s.vertexShader)
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvApWorld=(modelMatrix*vec4(position,1.0)).xyz;\nvApFord=vApWorld-vec3('+offset+');');
  if(mud){
   s.vertexShader='attribute float wrMudU; varying float vWrMudU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWrMudU=wrMudU;');
  }
  const waterWithData=role==='water'?water
   .replace('AP_TOE_A',layout.rippleFeet[0].map(gl).join(',')).replace('AP_TOE_B',layout.rippleFeet[1].map(gl).join(','))
   .replace('AP_RIFFLE2_A',crossings[1].rippleFeet[0].map(gl).join(',')).replace('AP_RIFFLE2_B',crossings[1].rippleFeet[1].map(gl).join(','))
   .replace('AP_RIFFLE3_A',crossings[2].rippleFeet[0].map(gl).join(',')).replace('AP_RIFFLE3_B',crossings[2].rippleFeet[1].map(gl).join(',')):null;
  const pass=waterWithData??(role==='boulder'?boulder:role==='entryPavement'?'#include <color_fragment>':bed.replace('AP_BANK_MASK',
   role==='bank'?'apScope*=max(smoothstep(-.70,.028,d)*smoothstep(-1.9,.7,wetEdge),deposit*.77);':''));
  s.fragmentShader=(mud?'varying float vWrMudU;\n':'')+intro+s.fragmentShader.replace('#include <color_fragment>',pass+(exit&&(role==='bed'||role==='bank'||role==='toe')?dryExit:'')+(entry&&(role==='bed'||role==='entryPavement')?dryEntry:'')+(mud?(film?fordMudColorGLSL:fordMudV1):'')+sceneColor);
  if(bedDetails){
   s.uniforms.fordLocalSkyline={value:fordSkyline()};
   s.fragmentShader=fordBedHeader(w.centers)+s.fragmentShader
    .replace('#include <roughnessmap_fragment>',fordBedColor+(bedDetails===3?fordOutwashGLSL:'')+'\n#include <roughnessmap_fragment>')
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n'+fordBedFinish+(bedDetails===3?fordOutwashFinish:''))
    .replace('#include <opaque_fragment>',fordBedReflection+'\n#include <opaque_fragment>');
  }
  if(role==='bed'||role==='bank')s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',
   '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.50+.43*(1.-apWet),apScope*.72);');
  if(sediment)s.fragmentShader=s.fragmentShader
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.58,wsDamp*.51);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+wrSceneSedimentNormalGLSL);
  if(h3Repair && mud && film)s.fragmentShader='#define WR_H3_WAKES vec3('+w.centers.map(gl).join(',')+')\n'+s.fragmentShader;
  if(mud)s.fragmentShader=s.fragmentShader
   .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.38,wrMudMoisture*.82);')
   .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n'+(film?fordMudNormalsGLSL:fordMudNormalsV1))
   .replace('#include <opaque_fragment>',(highlight?(bedDetails>=2 ? fordMudFilmGLSL.replace('wrMudFilm*.64','wrMudFilm*.13') : fordMudFilmGLSL):'')+'\n#include <opaque_fragment>');
 };
 return m;
}
function classify(n:string,m:string):Kind|undefined{
 if(n.startsWith('Worn race track') && /^(Gravel|Damp gravel|Mud|Washed bed|Pressed tire channels)\b/.test(m))return 'bed';
 if(/^Valley (left|right) graded banks/.test(n)&&/^(Gravel|Washed bed)\b/.test(m))return 'bank';
 if(n.startsWith('One continuous shallow creek'))return 'water';
 if(n.startsWith('Visible embedded creek pebbles')||n.startsWith('Collidable creek boulder 1'))return 'boulder';
}

// Scenic Package: mounted on the Stage Layout's existing Ford GLB.
// Shared internal texture; an opt-in dry toe draw does not rebuild water or the road.
export async function mountAp01Ford(world:T.Object3D,slice?:WorkSlice){
 const ford=integration?.ford,model=world.getObjectByName(layout.fordGroup);
 if(!ford||!model)return;
 const time={value:0};
 let firstRock:T.Object3D|undefined;
 const furtherRocks=new Map<string,T.Object3D>();
 const params=typeof location==='undefined'?null:wildRidgeLocalQuery();
 const ap02=params?.get('wrAp02')!=='0';
 const ap03=params?.get('wrAp03')==='1';
 const entry=params?.get('wrAp10FordSeam')==='1';
 const scenicFinish=(import.meta.env.DEV||import.meta.env.PROD)&&params?.get('wrSceneFinish')==='1';
 const film=h3Repair||import.meta.env.DEV&&(params?.get('wrMudPass')==='film'||params?.get('wrSceneSample')==='1');
 const mud=film||((import.meta.env.DEV||import.meta.env.PROD)&&params?.get('wrMudPass')==='1');
 if(mud)model.updateWorldMatrix(true,true);
 const detailParam=params?.get('wrH3FordBed');
 const bedDetails=h3RoadUse && (detailParam==='1'||detailParam==='2'||detailParam==='3') ? Number(detailParam) : 0;
 const beds=new Set<T.Mesh>();
 const scratchMud=new T.Vector3();
 model.traverse(o=>{
  const name=String(o.userData.name??'');
  if(name===layout.boulderNode)firstRock=o;
  if(ap02&&layout.productionRockNodes.includes(name))furtherRocks.set(name,o);
 });
 const cache=new Map<T.Material,Map<Kind,T.Material>>();
 const meshes:T.Mesh[]=[];model.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});
 for(const o of meshes){
  const turn=slice?.();if(turn)await turn;
  const old=o.material;
  const next=[];
  for(const m of [old].flat()){
   if(!(m instanceof T.MeshStandardMaterial)){next.push(m);continue;}
   const name=String(o.userData.name??o.parent?.userData.name??o.name);
   const raceAsphalt=name.startsWith('Worn race track')&&m.name==='Civil asphalt';
   const role=raceAsphalt&&(entry||scenicFinish)?'entryPavement':classify(name,m.name);
   if(!role){next.push(m);continue;}
   if(bedDetails && role==='bed')beds.add(o);
   if(mud&&role==='bed'&&!o.geometry.getAttribute('wrMudU')){
    const geo=o.geometry.clone(),xyz=geo.getAttribute('position'),u=new Float32Array(xyz.count);
    for(let i=0;i<xyz.count;i++){if(i%128===0){const turn=slice?.();if(turn)await turn;}
     scratchMud.fromBufferAttribute(xyz,i).applyMatrix4(o.matrixWorld);
     const z=scratchMud.z,dx=(roadAtZ(z+1).x-roadAtZ(z-1).x)*.5;
     u[i]=(roadAtZ(z).x-scratchMud.x)/Math.hypot(1,dx);
    }
    geo.setAttribute('wrMudU',new T.BufferAttribute(u,1));o.geometry=geo;
   }
   const refs=cache.get(m)??new Map<Kind,T.Material>();cache.set(m,refs);
   let mat=refs.get(role);
   if(!mat){mat=material(m,role,ford,time,ap03,entry,mud&&role==='bed',film,h3Repair||params?.get('wrMudPass')==='film',scenicFinish&&(role==='bed'||role==='bank'||role==='entryPavement'),role==='bed'?bedDetails:0);refs.set(role,mat);}
   next.push(mat);
  }
  o.material=Array.isArray(old)?next:next[0];
 }
 if(bedDetails)await mountFordBedStones(model,[...beds],ford,bedDetails===3,slice);
 if(ap03){blendFordReturnBench(model);mountExitToe(model,ford,time);}
 if(firstRock)dressBoulder(firstRock,ford,time);
 for(const [i,name] of layout.productionRockNodes.entries()){
  const rock=furtherRocks.get(name);
  if(rock)dressBoulder(rock,ford,time,i+1);
 }
 return (t:number)=>{time.value=t;};
}


// Replace only a surveyed blocker cosmetic mesh, preserving its bounds. The authored
// collider, signs, road width, and both lane choices stay where they are.
function dressBoulder(rock:T.Object3D,ford:Ford,time:{value:number},profile=0){
 const source:T.Mesh[]=[];
 rock.traverse(o=>{if(o instanceof T.Mesh)source.push(o);});
 if(!source.length)return;
 const hull=new T.Box3();hull.makeEmpty();
 for(const mesh of source){
  mesh.geometry.computeBoundingBox();
  if(mesh.geometry.boundingBox)hull.union(mesh.geometry.boundingBox);
 }
 if(hull.isEmpty())return;
 const mid=hull.getCenter(new T.Vector3()),span=hull.getSize(new T.Vector3());
 const slices=24,rings=12,xyz:number[]=[],rgb:number[]=[],tris:number[]=[];
 const cool=new T.Color(0x727773),mineral=new T.Color(0xa29479),dark=new T.Color(0x353c35);
 const tint=new T.Color();
 for(let j=0;j<=rings;j++){
  const phi=Math.PI*j/rings,h=-Math.cos(phi),r=Math.sin(phi);
  for(let i=0;i<=slices;i++){
   const a=2*Math.PI*i/slices,u=Math.cos(a),v=Math.sin(a);
   const grain=Math.sin(a*3+.3+profile*1.77)*.105+Math.cos(a*5+.7+profile*.89)*.074+Math.sin(phi*6+a*7)*.051;
   const base=Math.sin(phi)**([.64,.76,.48,.91][profile]??.64);
   // Slightly squared cross-section keeps the boulder's effective footprint
   // similar to the original; asymmetric grain and shoulder break its slab.
   const ex=Math.sign(u)*Math.pow(Math.abs(u),.73);
   const ez=Math.sign(v)*Math.pow(Math.abs(v),.80);
   xyz.push(ex*(base+grain*r)+.092*h, h+.12*r*Math.cos(2*a-.58+profile*.72)+.075*r*Math.sin(5*a+phi),ez*(base+grain*r)-.067*h);
   const strata=.5+.5*Math.sin(13*h+3*u-1.8*v+.66*Math.sin(a*3));
   tint.copy(cool).lerp(mineral,.13+.34*strata+.16*grain)
    .lerp(dark,(1-fade(-.95,-.40,h))*.48)
    .multiplyScalar(.93+.18*strata+.078*hash(i%slices,j,29));
   rgb.push(tint.r,tint.g,tint.b);
   if(i&&j){
    const k=j*(slices+1)+i,q=k-(slices+1);
    if(j>1)tris.push(q-1,q,k-1);
    if(j<rings)tris.push(q,k,k-1);
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(tris);
 geo.computeBoundingBox();
 const centered=geo.boundingBox!.getCenter(new T.Vector3()),extent=geo.boundingBox!.getSize(new T.Vector3());
 geo.translate(-centered.x,-centered.y,-centered.z);
 geo.scale(span.x/extent.x,span.y/extent.y,span.z/extent.z);
 geo.translate(mid.x,mid.y,mid.z);
 geo.computeVertexNormals();
 const pos=geo.attributes.position,n=geo.attributes.normal;
 const dot=(n.getX(130)*(pos.getX(130)-mid.x)+n.getY(130)*(pos.getY(130)-mid.y)+n.getZ(130)*(pos.getZ(130)-mid.z));
 if(dot<0){
  for(let i=0;i<tris.length;i+=3)[tris[i+1],tris[i+2]]=[tris[i+2],tris[i+1]];
  geo.setIndex(tris);geo.computeVertexNormals();
 }
 const base=new T.MeshStandardMaterial({color:0xffffff,roughness:.86,vertexColors:true});
 const object=new T.Mesh(geo,material(base,'boulder',ford,time));
 object.name='WR AP01 – weathered rounded boulder (original collider)';
 object.castShadow=source.some(o=>o.castShadow);
 object.receiveShadow=true;
 for(const mesh of source)mesh.visible=false;
 rock.add(object);
}


/** Graded toe over the surveyed native drop, wholly outside the race shoulder.
 *  Source is the Ford GLB cross section, not a plane or edit to the drive mesh. */
function mountExitToe(model:T.Object3D,ford:Ford,time:{value:number}){
 const {toeRows:rows,toeColumns:columns}=layout.exit;
 const positions=rows.flat(),colors:number[]=[],indices:number[]=[];
 const road=new T.Color(.315,.245,.164),base=new T.Color(.257,.285,.204),c=new T.Color();
 for(let r=0;r<rows.length;r++){
  for(let i=0;i<columns;i++){
   const lateral=i/(columns-1), variation=hash(r,i,55);
   c.copy(road).lerp(base,fade(.26,1,lateral)).multiplyScalar(.93+.15*variation);
   colors.push(c.r,c.g,c.b);
   if(r&&i){const j=r*columns+i;indices.push(j-columns-1,j-1,j-columns,j-1,j,j-columns);}
  }
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geom.setIndex(indices);geom.computeVertexNormals();
 const normal=geom.getAttribute('normal');
 if(normal.getY(Math.floor(normal.count/2))<0){
  for(let j=0;j<indices.length;j+=3)[indices[j+1],indices[j+2]]=[indices[j+2],indices[j+1]];
  geom.setIndex(indices);geom.computeVertexNormals();
 }
 const baseMat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.97});
 baseMat.name='Ford graded toe — local muted silt / shale';
 const m=new T.Mesh(geom,material(baseMat,'toe',ford,time));
 m.name='R03 scenic only – surveyed gravel and grass toe';
 m.receiveShadow=true;model.add(m);
}

// Visual-only return bench shaping, surveyed against the Ford's immutable source GLB.
// Keep the upper civilian road, race deck, and all collision geometry intact.
const returnBenchHeights: ReadonlyArray<readonly [number,number]>=[[4,100.6142],[5,94.8145],[6,87.979],[7,82.465],[12,100.2528],[13,94.7983],[14,88.0167],[15,82.4868],[20,100.2159],[21,94.9159],[22,87.9411],[23,82.4332],[28,100.6553],[29,94.9923],[30,87.9075],[31,82.4253],[36,100.5893],[37,94.823],[38,87.9461],[39,82.4278],[44,100.28],[45,94.9111],[46,88.0069],[47,82.4427],[52,100.4579],[53,94.9632],[54,87.8875],[55,82.4116],[60,100.7187],[61,95.0252],[62,87.9135],[63,82.4368],[68,100.413],[69,94.8571],[70,87.9116],[71,82.4527],[76,100.4076],[77,95.0291],[78,87.9561],[79,82.4614],[87,100.6602],[88,95.0146],[89,87.8386],[90,82.4536],[100,100.7899],[101,95.049],[102,87.9245],[103,82.5271],[113,100.539],[114,94.9724],[115,87.9017],[126,100.5768],[127,95.1472],[128,87.9185],[138,100.8114],[139,95.0704],[140,87.8406],[149,100.8664],[150,95.0867],[151,87.9479],[162,100.7557],[163,95.0557],[164,87.9279],[176,100.7344],[177,95.2599],[178,87.9078],[191,100.9256],[192,95.1757],[193,87.8786],[205,100.9441],[206,95.141],[207,87.9802],[213,100.8961],[214,95.1633],[215,87.989],[224,100.8689],[225,95.3502],[226,87.9483],[237,101.0101],[238,95.2831],[239,87.9526],[250,101.031],[251,95.2256],[252,88.0538],[263,100.9913],[264,95.2501],[265,88.1014],[276,100.9653],[277,95.4247],[278,88.06],[288,101.0915],[289,95.3876],[290,88.0986],[300,101.111],[301,95.3098],[302,88.2102],[310,101.0668],[311,95.3545],[312,88.3112],[320,101.0444],[321,95.5158],[322,88.2754],[331,101.1703],[332,95.5222],[333,88.369],[342,101.1898],[343,95.4307],[344,88.5042],[354,101.1381],[355,95.5127],[356,88.6777],[365,101.1263],[366,95.6563],[367,88.681],[375,101.2511],[376,95.7602],[377,88.9028],[386,101.2594],[387,95.6114],[388,89.1158],[395,101.21],[396,95.8036],[397,89.363],[405,101.2391],[406,95.8992],[407,89.4888],[417,96.5316],[418,90.1413],[427,97.1096],[428,88.366],[436,100.6312],[438,87.4776],[448,87.6597],[459,87.7685],[468,87.8983],[478,88.0843],[486,88.3235],[494,88.5657]];
const returnBenchTip:ReadonlyArray<readonly [number,number]>=[[427,96.93011],[428,88.21811],[437,92.86142],[438,82.80227],[447,90.72948],[448,81.4597],[458,91.06566],[459,81.5685],[467,91.43876],[468,81.6983],[477,91.82539],[478,81.8843],[485,92.22359],[486,82.1235],[493,92.6164],[494,82.3657],[501,93.0064],[502,82.57055],[509,93.38307],[510,82.83191],[518,93.76217],[519,83.23187],[528,94.13692],[529,83.76206],[537,94.48986],[538,84.43399],[546,94.81255],[547,85.46284],[556,95.10131],[557,86.55196],[565,95.3854],[566,87.66848],[576,95.65651],[577,88.76912],[588,89.84709],[600,90.88039],[611,91.81745],[621,92.80681],[632,93.76369],[642,94.61314]];
function blendFordReturnBench(model:T.Object3D){
 const earthwork=model.getObjectByName("Graded_upper_road_earthwork_-_return_bench");
 if(!(earthwork instanceof T.Mesh))return;
 const src=earthwork.geometry,p=src.attributes.position;
 if(p.count!==722||(src.index?.count??p.count)/3!==980)return;
 let sourceSignature=2166136261;
 for(let i=0;i<p.count;i++){
  sourceSignature=Math.imul(sourceSignature^Math.round(p.getX(i)*1000),16777619)>>>0;
  sourceSignature=Math.imul(sourceSignature^Math.round(p.getY(i)*1000),16777619)>>>0;
  sourceSignature=Math.imul(sourceSignature^Math.round(p.getZ(i)*1000),16777619)>>>0;
 }
 if(sourceSignature!==2902898118)return;
 const next=src.clone(),v=next.attributes.position;
 for(const [i,y] of returnBenchHeights)v.setY(i,y);
 if(typeof location!=='undefined'&&wildRidgeLocalQuery().get('wrAp04FordTip')==='1')for(const [i,y] of returnBenchTip)v.setY(i,y);
 next.attributes.position.needsUpdate=true;next.computeVertexNormals();next.computeBoundingBox();next.computeBoundingSphere();
 if(typeof location!=='undefined'&&wildRidgeLocalQuery().get('wrAp04FordFinish')==='1'&&earthwork.material instanceof T.MeshStandardMaterial){
  // The sculpted return bench is real load-bearing decoration. Blend just its
  // lower outer flank into the dark olive shale of the native valley, leaving
  // the pavement, top lip and the entire near-drive rock family unchanged.
  const c0=earthwork.material.color.clone(),c1=new T.Color().setRGB(.273,.322,.207),
   c=new T.Color(),n=next.attributes.normal,colors=new Float32Array(v.count*3),
   normal=new T.Vector3(),bankNormal=new T.Vector3(.76,.637,-.12).normalize(),smooth=T.MathUtils.smoothstep;
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
   const w=smooth(x,3.0,8.3)*(1-smooth(x,16,23))*
    smooth(z,1448,1470)*(1-smooth(z,1508,1527))*(1-smooth(y,99.5,103.5));
   const stone=.91+.09*Math.sin(z*.37+x*.61)*Math.sin(z*.19-x*.80);
   c.copy(c0).lerp(c1,w*.8).multiplyScalar(1-w*(1-stone)*.4).toArray(colors,i*3);
   if(w>.001){
    normal.set(n.getX(i),n.getY(i),n.getZ(i));
    if(normal.dot(bankNormal)>.05){normal.lerp(bankNormal,w*.71).normalize();n.setXYZ(i,normal.x,normal.y,normal.z);}
   }
  }
  const old=earthwork.material,m=old.clone();m.color.setHex(0xffffff);m.vertexColors=true;earthwork.material=m;
  next.setAttribute('color',new T.BufferAttribute(colors,3));n.needsUpdate=true;
 }
 earthwork.geometry=next;
 let shared=false;model.traverse(o=>{if(o instanceof T.Mesh&&o.geometry===src)shared=true;});
 if(!shared)src.dispose();
}
