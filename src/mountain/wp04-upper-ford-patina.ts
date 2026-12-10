import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {sample} from './canyon-road';

/** Low-frequency wash history for the native valley walls and kit shelves.
 * All wear is painted onto the actual surfaces, outside the active route. */
export function upperFordPatina(ground:T.Mesh[],root:T.Group[]){
 const s0=sample(4850), s1=sample(5365);
 const uniform=(x:number)=>x.toFixed(5);
 const range=`smoothstep(${uniform(s0.z)},${uniform(s0.z+85)},Q.z)
   *(1.-smoothstep(${uniform(s1.z-100)},${uniform(s1.z)},Q.z))`;
 const stock=new Map<T.Material,T.Material>();
 const own=new Set<T.Material>();
 const third=(import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get("wrThirdFordPatina")==="1";
 const setup=(obj:T.Mesh, native:boolean)=>{
  const drainage=third&&native&&/^Valley_right_graded_banks_and_main_road_bed_[14567]$/.test(obj.name);
  const patch=(src:T.Material)=>{
   if(!(src instanceof T.MeshStandardMaterial)||src.transparent)return src;
   const shared=native?undefined:stock.get(src);if(shared)return shared;
   const m=src.clone(),old=src.onBeforeCompile,program=src.customProgramCacheKey();
if (program.includes('|wr-ford-fan-v2'))
     Object.assign(m, {defaultAttributeValues: {wrFordFanCover: [0]}});
   m.onBeforeCompile=(shader,renderer)=>{
    old.call(src,shader,renderer);
    shader.vertexShader='varying vec3 vWp04Wash;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nvWp04Wash=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`
    varying vec3 vWp04Wash;
    float wpWashHash(vec2 G) {vec3 p=fract(vec3(G.xyx)*vec3(.1031,.10713,.11369));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
    float wpWashMix(vec2 uv) {
      vec2 C=floor(uv),f=smoothstep(vec2(0.),vec2(1.),fract(uv));
      return mix(mix(wpWashHash(C),wpWashHash(C+vec2(1.,0.)),f.x),
            mix(wpWashHash(C+vec2(0.,1.)),wpWashHash(C+vec2(1.)),f.x),f.y);
    }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    {
    vec3 Q=vWp04Wash;
    vec3 N=normalize(cross(dFdx(Q),dFdy(Q)));
    float slope=1.-abs(N.y);
    float fine=1.-smoothstep(24.,120.,length(vViewPosition));
    float g=wpWashMix(Q.xz*.065+Q.y*.091);
    vec2 G=vec2(Q.x*.56+Q.z*.48,Q.y+.14*Q.z-.08*Q.x);
    float rib=wpWashMix(G*vec2(.092,.24)+g*.65);
    float stain=wpWashMix(G*vec2(.18,.69));
    float chips=wpWashMix(G*vec2(2.6,5.1))*fine;
    ${native?`
    float depth=smoothstep(.35,.72,slope+.37*g);
    vec3 soil=mix(vec3(.108,.142,.102),vec3(.249,.242,.176),.3+.7*g);
    vec3 bedding=mix(vec3(.157,.168,.142),vec3(.325,.306,.257),pow(rib,1.4));
    vec3 wash=mix(soil,bedding,depth)*(.84+.24*stain+.14*chips);
    diffuseColor.rgb=mix(diffuseColor.rgb,wash,(${range})*(.52+.26*depth));
${drainage?`

    // Damp folds and warmer toes are painted on the native material;
    // not an overlay, and not on the right race/water/civil surfaces.
    float west = smoothstep(-530.,-480.,Q.x)*(1.-smoothstep(-413.,-405.,Q.x));
    float east = smoothstep(-395.,-381.,Q.x)*(1.-smoothstep(-355.,-338.,Q.x));
    float along = smoothstep(4100.,4215.,Q.z)*(1.-smoothstep(4440.,4530.,Q.z));
    float hills = wpWashMix(Q.xz*.026 + vec2(g*.45,Q.y*.024));
    float groundgrain = wpWashMix(Q.xz*.38 + Q.y*.11);
    float roughfolds = wpWashMix(vec2(Q.z*.084+.25*Q.x,Q.y*.125-g));
    vec3 grass = mix(vec3(.107,.146,.094),vec3(.242,.261,.153),hills);
    vec3 slate = mix(vec3(.106,.135,.125),vec3(.285,.267,.206),.28+.67*roughfolds);
    float soilMix = smoothstep(.16,.55,slope + .25*roughfolds + .08*groundgrain);
    vec3 skin = mix(grass,slate,soilMix)*(.83+.26*groundgrain);
    diffuseColor.rgb=mix(diffuseColor.rgb,skin,along*(west*.64+east*.36));
    float path = 4410.-1.45*(Q.x+465.)+7.*sin((Q.x+465.)/9.);
    float fan = smoothstep(-438.,-421.,Q.x);
    float basin = (Q.z-path+1.9*(roughfolds-.5))/(8.0+9.0*fan);
    float groove = exp(-1.7*basin*basin)*smoothstep(-468.,-456.,Q.x)*(1.-smoothstep(-420.,-415.,Q.x));
    vec3 alluvium = mix(vec3(.112,.139,.120),vec3(.245,.211,.151),fan);
    diffuseColor.rgb=mix(diffuseColor.rgb,alluvium*(.85+.27*groundgrain),groove*(.30+.14*soilMix));
    float fanT=clamp((Q.x+382.)/23.,0.,1.);
    float foot=4314.-22.*fanT+4.*sin(fanT*3.14159);
    float outwash=(Q.z-foot+3.*(roughfolds-.5))/(11.+32.*fanT);
    float fanShape=exp(-outwash*outwash*1.55)*smoothstep(-382.,-378.,Q.x)*(1.-smoothstep(-364.,-359.,Q.x));
    vec3 pebbled=mix(vec3(.145,.152,.134),vec3(.335,.278,.194),
                    .25+.60*wpWashMix(vec2(Q.x*.45+Q.z*.28,Q.z*.51)));
    diffuseColor.rgb=mix(diffuseColor.rgb,pebbled*(.82+.25*groundgrain),fanShape*.73);

`:""}
    `:`
    float oxide=smoothstep(.46,.8,stain);
    vec3 color=diffuseColor.rgb;
    float value=dot(color,vec3(.24,.65,.11));
    vec3 sharedSubstrate=mix(vec3(.122,.136,.117),vec3(.281,.254,.205),.38+.39*rib+.23*oxide);
    diffuseColor.rgb=mix(color,sharedSubstrate*mix(.82,1.15,value),.45)
                  *(.88+.18*stain+.15*chips+.13*rib);
    `}
    }`);
   };
   m.customProgramCacheKey=()=>program+'|wr-wp04-upper-patina-'+(native?'ground':'kit')+(drainage?'|third-landform':'');
   if(!native)stock.set(src,m);
   own.add(m);
   return m;
  };
  obj.material=Array.isArray(obj.material)?obj.material.map(patch):patch(obj.material);
 };
 ground.forEach(m=>setup(m,true));
 root.forEach(g=>g.traverse(o=>{
   if(o instanceof T.Mesh&&/(?:ScouredStone|FloodGravel)/.test(o.name))setup(o,false);
 }));
 return ()=>{for(const m of own)m.dispose();own.clear();};
}
