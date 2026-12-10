type WorkSlice=()=>Promise<void>|undefined;
import {artGroundProbe} from './wr-r9-art-ground';
import * as T from 'three';
import {farmBasinEdgeGLSL,stoneGeometry} from '../gravel-surface-details';
import {roadAtZ,type integration} from './canyon-road';

type Ford=NonNullable<typeof integration>['ford'];
// In native Ford metres, relative to each surveyed crossing centre.
// Each wet hollow has its own along offset, lateral, radii, bend, taper and native top-of-film elevation.
const hollows=[
 [[-41,-1.8,5.6,1.14,.055,-.24,83.979],[36,2.9,3.4,.79,-.08,.29,83.806]],
 [[-32,1.9,6.4,1.39,-.085,.31,82.638],[49,-2.1,3.8,.92,.13,-.21,82.351]],
 [[-42,2.7,4.1,.96,.14,.25,81.565],[51,.3,6.9,1.55,-.09,-.34,81.114]]
];
const bars=[
 [[-53,2.3],[32,-2.7],[69,1.7]],
 [[-42,-2.3],[29,2.8],[64,-1.7]],
 [[-32,-2.6],[38,3.0],[72,-2.4]]
];
// Six local skyline profiles baked from the 14 native valley bank primitives.
// 48 azimuths per hollow, with elevation (direction.y) and dawn-facing slope.
const skylineRows=["FUcdRydHMUc8R0VHTUdTR1ZHU0dLRz9HNUcyRzdsQ4VShVhmVF9NW0RVOUwtSBtHEF0ORxeTM8lGo1GgVqFYp1eoWKxWrVGfT5JPflJvVndVilCYRpw7hTV6JowXkgpH","BkcURyBHKUcxRzVHO0dFR01HVEdSR0tHPkcxRyxHMXI9hU1tSVpBRzVHKUwaRw5bDUcdwDi+SKxQq1SnVqZYrVuvWKFYk1iKWodcb2B0YoRfkliYTZxBhjp6LYYejgmn","B00TRyFHLEc1RzxHP0dAR0FHRUdNTlVLWEdUR01HRUc9RzRHNYM9WjVHKEcaRwtVC+EjrjWrPaVBpkitSaJMjlGDWIhdhGRzan9sjGuVZ5tfnFaMTYNGfD16LoQgkwew","D0cjRy5HOEdAR0VHSUdMR0tHS0dPR1RKW1ZgSWBHXE5ZR1RLTkdHRz5NNUcqSR1HEUgS7CqiM6M3qD6VPo9DhkqCUoJcdWOEZZBlmGKdXJtVlE+HSX1DnTWPJZASngTf","E0csRzpHRUdNR1FHVUdYR1hHWEdVR1BHUEdQR1NOVlNUSU5HR0c9RzRHLVMgShJOBp4XviisLaU1jzaIQIhKhVSMX4dkl2eaZ51kmmCUXI1YhFR7T5tBhjWPJZgOiglH","DkcTRx1HLkc9R0lHUEdWR1hHWEdXR1RHTUdIR0dHSExJU0VHPUcyRy2DJ0gaSgpHCLUhqymiMLE1j0GSToxakGSOa5hunG+cbphsh2qGaH9kfWB/WYZQi0SSNKcepQq9"];
let skyline:T.DataTexture|undefined;
export function fordSkyline(){
 if(skyline)return skyline;
 const bytes=new Uint8Array(48*6*4);
 skylineRows.forEach((row,r)=>{
  const src=atob(row);
  for(let x=0;x<48;x++){
   const k=4*(48*r+x);bytes[k]=src.charCodeAt(x*2);bytes[k+1]=src.charCodeAt(x*2+1);bytes[k+3]=255;
  }
 });
 skyline=new T.DataTexture(bytes,48,6);
 skyline.name='Ford native reflected skyline';skyline.wrapS=T.RepeatWrapping;
 skyline.minFilter=skyline.magFilter=T.LinearFilter;skyline.needsUpdate=true;
 return skyline;
}
const gl=(v:number)=>v.toFixed(4);
export function fordBedHeader(centers:readonly number[]){
 if(centers.length!==3)throw Error('Expected three Ford crossings');
 const segment=centers.map((center,i)=>{
  const puddles=hollows[i].map(([z,u,l,w,k,t,top],j)=>
   '{float e=farmPuddleEdge(p,vec2('+gl(z)+','+gl(u)+'),vec2('+gl(l)+','+gl(w)+'),'+gl(k)+',vec3(2.65,'+gl(t)+',.31),'+gl(i*2+j)+');if(e<edge){edge=e;level='+gl(top)+';row='+gl((i*2+j+.5)/6)+';}}'
  ).join('\n');
  const patches=bars[i].map(([z,u])=>'bar=max(bar,fordBar(p-vec2('+gl(z)+','+gl(u)+')));').join('\n');
  return 'if(abs(z-'+gl(center)+')<99.){vec2 p=vec2(z-'+gl(center)+',u);'+puddles+patches+
   'reach=1.-smoothstep(80.,99.,abs(p.x));}';
 }).join('\n');
 return farmBasinEdgeGLSL+`
 uniform sampler2D fordLocalSkyline;
 float fordBar(vec2 p){
  vec2 q=vec2(p.x/6.7,(p.y-p.x*.13)/1.65);
  return 1.-smoothstep(.49,1.23,length(q));
 }
 vec4 fordDeposits(float z,float u,float y,out float row){
  row=.5;
  float level=0.,edge=4.,bar=0.,reach=0.;
  ${segment}
  float liquid=(1.-smoothstep(level-.028,level+.022,y));
  return vec4(liquid*(1.-smoothstep(.75,1.015,edge)),1.-smoothstep(.76,1.54,edge),bar,reach);
 }
 `;
}

// The four channels are water film, damp margin, dry shingle bar and exposed reach.
export const fordBedColor=`
 float fordSkyRow;
 vec4 fordBedMasks=fordDeposits(vApFord.z,vWrMudU,vApFord.y,fordSkyRow);
 float fordExposure=fordBedMasks.w*(1.-smoothstep(-.19,-.025,apDepth(vApFord))
   *smoothstep(-1.8,-.32,apBank(vApFord.xz)));
 fordBedMasks.xyz*=fordExposure;
 wrMudFilm*=1.-fordExposure;
 wrMudRelief*=1.-fordExposure*(.65+.35*fordBedMasks.x);
 vec3 fordMatrix=diffuseColor.rgb;
 if(fordExposure>.001){
   float bankGrain=texture2D(apTile,vApFord.xz*vec2(.061,.032)).g;
   vec3 chip=texture2D(apTile,vec2(.16*vApFord.x+.07*vApFord.z,.13*vApFord.z-.06*vApFord.x)).rgb;
   float shingle=smoothstep(.22,.76,bankGrain)*(.38+.58*fordBedMasks.z)*(1.-fordBedMasks.y);
   float resolved=1.-smoothstep(36.,91.,length(vViewPosition));
   wrMudRelief+=(chip.r-.45)*.072*shingle*resolved*fordExposure;
   vec3 fine=mix(vec3(.148,.108,.075),vec3(.224,.175,.125),bankGrain);
   vec3 silt=mix(fine,vec3(.091,.076,.063),fordBedMasks.y*.83);
   vec3 lag=mix(vec3(.128,.126,.114),vec3(.256,.232,.179),bankGrain);
   fordMatrix=mix(silt,lag,fordBedMasks.z*(1.-fordBedMasks.y));
   // Leave broad, interrupted wheel compression visible under the fines.
   fordMatrix=mix(fordMatrix,diffuseColor.rgb,.27);
   fordMatrix*=1.+(chip.r-.46)*shingle*2.4;
 }
`;
// Two exposed wakes join the crossing waterline to the next dry racing surface.
// row: native start/full/fade/end, central path at start/end, dry bank side, dry scale.
const outwash=[
  [608,624,688,755,0.1,2.3,-1,1.0],
  [1068,1087,1148,1238,-3.8,2.1,1,0.93],
] as const;

export const fordOutwashGLSL=`
 vec2 outwash=vec2(0.);
 float outwashZ=vApFord.z;
 float edgeDry=(1.-smoothstep(-.20,-.04,apDepth(vApFord))*smoothstep(-2.15,-.25,apBank(vApFord.xz)));
 if(edgeDry>.02){
 ${outwash.map(([start,full,fade,end,lowStart,lowEnd,side,grade])=>`
  if(outwashZ>${gl(start)} && outwashZ<${gl(end)}){
   float travel=clamp((outwashZ-${gl(start)})/(${gl(end)}-${gl(start)}),0.,1.);
   float wake=smoothstep(${gl(start)},${gl(full)},outwashZ)*(1.-smoothstep(${gl(fade)},${gl(end)},outwashZ));
   float way=mix(${gl(lowStart)},${gl(lowEnd)},smoothstep(0.,.86,travel))+.42*sin(travel*9.);
   float grain=texture2D(apTile,vec2(outwashZ*.065+vWrMudU*.067,vWrMudU*.154+outwashZ*.011)).g;
   float edge=.46*sin(travel*20.)+.32*sin(travel*41.+.9);
   float press=1.-smoothstep(1.37,2.69+edge,abs(vWrMudU-way)+.88*(grain-.5));
   float edgeSide=${gl(side)}*vWrMudU;
   float fanAxis=3.30+.45*sin(travel*12.)+.83*sin(travel*25.+.8) + travel*.50;
   float bench=1.-smoothstep(1.05,2.39,abs(edgeSide-fanAxis)+.64*(.5-grain));
   float fanTrain=smoothstep(.16,.57,.43+grain*.39+.28*sin(travel*25.+.24));
   outwash=vec2(press,bench*(1.-press*.78)*fanTrain)*wake*${gl(grade)}*edgeDry;
  }`).join('\n')}
 }
 // Dry gravel is an irregular bank of coarse grains, not the peak color of an even wet film.
 float depositMask=max(outwash.x,outwash.y)*(1.-fordBedMasks.x);
 if(depositMask>.001){
  vec3 dryChip=texture2D(apTile,vec2(vApFord.x*.34+vApFord.z*.14,vApFord.z*.39-vApFord.x*.12)).rgb;
  float coarseRead=smoothstep(.18,.78,dryChip.r);
  vec3 packed=mix(vec3(.083,.060,.043),vec3(.15,.114,.080),dryChip.g);
  vec3 shingle=mix(vec3(.175,.163,.141),vec3(.398,.352,.275),coarseRead);
  vec3 current=mix(diffuseColor.rgb,fordMatrix,fordExposure*.89);
  vec3 worn=mix(current,packed,outwash.x*.83);
  worn=mix(worn,shingle,outwash.y*.86);
  fordMatrix=mix(current,worn,1.-fordBedMasks.x);
  wrMudRelief=mix(wrMudRelief,wrMudRelief*.10,depositMask*.84);
  wrMudRelief+=(dryChip.r-.43)*.068*outwash.y*(1.-smoothstep(52.,112.,length(vViewPosition)));
  wrMudFilm*=1.-depositMask*.82;
 }
`;
export const fordBedFinish=`
 material.diffuseColor=mix(material.diffuseColor,fordMatrix,fordExposure*.89);
 material.roughness=mix(material.roughness,.86,fordExposure*.85);
 material.roughness=mix(material.roughness,.52,fordBedMasks.y);
 material.roughness=mix(material.roughness,.18,fordBedMasks.x);
`;
export const fordOutwashFinish = `
 if(depositMask>.001){
  material.diffuseColor=mix(material.diffuseColor,fordMatrix,clamp(depositMask*1.35,0.,1.));
  material.roughness=mix(material.roughness,.83,outwash.x*.76);
  material.roughness=mix(material.roughness,.94,outwash.y*.92);
 }
 `;

export const fordBedReflection=`
 if(fordBedMasks.x>.001){
   vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
   vec3 up=vec3(0.,1.,0.);
   vec3 ray=reflect(-eye,up);
   float h=max(ray.y,0.);
   float facing=max(0.,dot(ray,normalize(vec3(.67,.145,.73))));
   vec3 sky=mix(vec3(.60,.66,.68),vec3(.085,.245,.47),pow(smoothstep(0.,.67,h),.55));
   sky+=vec3(.44,.228,.087)*pow(facing,7.)*exp(-abs(h-.105)*6.);
   vec2 hill=texture2D(fordLocalSkyline,vec2(atan(ray.x,ray.z)/6.2831853,fordSkyRow)).rg;
   vec3 slope=mix(vec3(.054,.074,.062),vec3(.208,.211,.153),hill.g);
   float cloud=texture2D(apTile,ray.xz/(.20+h)*.31+vec2(.7,.15)).g;
   sky=mix(sky,vec3(.75,.75,.69),smoothstep(.46,.72,cloud)*.31);
   vec3 reflection=mix(slope,sky,smoothstep(hill.r-.022,hill.r+.026,ray.y));
   float fresnel=pow(1.-clamp(eye.y,0.,1.),5.);
   outgoingLight=mix(outgoingLight,outgoingLight*.27+reflection*mix(.24,.68,fresnel),fordBedMasks.x);
 }
`;

export async function mountFordBedStones(model:T.Object3D,beds:T.Mesh[],ford:Ford,outwash=false,slice?:WorkSlice){
 if(beds.length!==5 || new Set(beds.map(b=>(b.material as T.Material).name)).size!==5)
  throw Error('Ford gravel requires the five native race bed primitives');
 const shape=stoneGeometry(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.96});
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0)),pose=new T.Object3D();
 const color=new T.Color(),local=new T.Vector3(),c=ford.creek;
 const tones=[0xa6a69b,0x8b8b81,0x747f86,0x77756d,0xab9480];
 const ground=artGroundProbe('ford',beds,false);
 const groups:T.InstancedMesh[]=[];
 let seed=104093;
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 try{
  for(const [i,center] of c.crossingWidth.centers.entries()){
   const count=3*44,mesh=new T.InstancedMesh(shape,material,count);
   groups.push(mesh);
   let placed=0;
   const clusters=outwash&&i===0 ? [[-53,2.3],[58,-3.4],[126,-4.2]] :
     outwash&&i===2 ? [[-32,-2.6],[44,3.5],[104,4.15]] : bars[i];
   for(const [along,across] of clusters){
    const start=placed;
    for(let k=0;k<44;k++){if(k%4===0){const turn=slice?.();if(turn)await turn;}
     const angle=random()*Math.PI*2,r=Math.sqrt(random()),dz=Math.cos(angle)*r*(outwash&&along>40?10.8:5.6);
     const z=center+along+dz,u=across+dz*.13+Math.sin(angle)*r*(outwash&&along>40?1.74:1.20);
     const wz=ford.z+z,dx=(roadAtZ(wz+1).x-roadAtZ(wz-1).x)*.5;
     ray.ray.origin.set(roadAtZ(wz).x-u*Math.hypot(1,dx),ford.y+c.waterHead+60,wz);
     const hit=ground(ray);
     if(!hit||hit.y<ford.y+c.waterHead-c.waterDrop*z+.12)continue;
     const rank=random(),radius=rank<.50?.046+.042*random():rank<.86?.093+.064*random():.163+.068*random();
     local.copy(hit);model.worldToLocal(local);pose.position.copy(local);
     pose.position.y-=radius*.065;pose.rotation.y=random()*Math.PI*2;
     pose.scale.set(radius,radius*(.42+.30*random()),radius*(.62+.47*random()));
     pose.updateMatrix();mesh.setMatrixAt(placed,pose.matrix);
     mesh.setColorAt(placed++,color.setHex(tones[Math.floor(random()*tones.length)]).multiplyScalar(.68+.34*random()));
    }
    if(placed-start<15)throw Error('Missing exposed triangle support at Ford bar '+(center+along));
   }
   mesh.count=placed;mesh.computeBoundingSphere();mesh.raycast=()=>{};
   mesh.receiveShadow=true;mesh.name='Ford gravel bars '+(i+1);
  }
 }catch(e){for(const mesh of groups)mesh.dispose();shape.dispose();material.dispose();throw e;}
 model.add(...groups);
}
