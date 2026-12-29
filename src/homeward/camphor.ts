import * as T from 'three';
import type {Afterglow} from './afterglow';
import {point} from './route';

function sequence(seed:number){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}

// Paint a single spray of camphor leaves in layers, from the shaded twigs to
// translucent tips. No downloaded textures or screen-facing billboards.
function spray(){
 const rand=sequence(9182),canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d')!;
 const blade=(x:number,y:number,r:number,h:number,a:number,color:string)=>{
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,r,h,a,0,Math.PI*2);ctx.fill();
 };
 ctx.lineCap='round';
 for(let i=0;i<48;i++){
  const a=i*2.4,r=165*Math.sqrt(rand()),x=256+Math.sin(a)*r,y=250+Math.cos(a)*r;
  ctx.strokeStyle='#183531';ctx.lineWidth=3+rand()*4;
  ctx.beginPath();ctx.moveTo(252,301);ctx.quadraticCurveTo(x*.74+63,295,x,y);ctx.stroke();
  blade(x,y,35+rand()*26,27+rand()*21,a,'#183934');
 }
 const sprays=Array.from({length:125},(_,i)=>{
  const a=i*2.4,r=190*Math.sqrt(rand());return [256+Math.cos(a)*r,256+Math.sin(a)*r];
 }).sort((a,b)=>b[1]-a[1]);
 for(const [x,y] of sprays){
  const light=T.MathUtils.clamp(.21+rand()*.58+(x-256)*.00064+(256-y)*.00135,0,1);
  const shade=new T.Color(0x123537).lerp(new T.Color(0x599245),light*light);
  const tip=shade.clone().lerp(new T.Color(0xffef72),.06+.76*light**3);
  const lean=rand()-.5;
  for(let j=0;j<67;j++){
   const a=rand()*Math.PI*2,r=Math.sqrt(rand())*54;
   const u=r*Math.cos(a),v=r*Math.sin(a)*.67+u*lean;
   const glint=T.MathUtils.clamp(.26-v*.014+rand()*.37,0,1);
   const c=shade.clone().lerp(tip,glint*glint).multiplyScalar(.49+rand()*.76);
   blade(x+u,y+v,4+rand()*8,2+rand()*3.6,lean+Math.sign(u)*.46+rand()-.5,'#'+c.getHexString());
  }
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=2;return map;
}

// Nest bowed sprays around each branch in three dimensions. Both sides and
// the underside have silhouettes, including when the driver passes directly below.
function cluster(count:number){
 const positions:number[]=[],tex:number[]=[],colors:number[]=[],idx:number[]=[];
 for(let i=0;i<count;i++){
  const theta=i*2.4,r=i<3?0:.31;
  const w=i<3?.56:.32+(i%3)*.05;
  const u=new T.Vector3(Math.sin(theta),0,Math.cos(theta));
  const n=new T.Vector3(Math.cos(theta),0,-Math.sin(theta));
  const center=n.clone().multiplyScalar(r);center.y=i===2&&count>3?-.17:i<2?0:.22*Math.sin(i*3.7);
  const tilt=i===2&&count>3?1.22:.19+.5*Math.sin(i*7.1);
  const v=new T.Vector3(0,Math.cos(tilt),0).addScaledVector(n,Math.sin(tilt));
  const base=positions.length/3;
  for(let y=0;y<=2;y++)for(let x=0;x<=2;x++){
   const p=center.clone().addScaledVector(u,(x-1)*w).addScaledVector(v,(y-1)*w);
   p.addScaledVector(n,x===1&&y===1?.19:-.025);
   const t=T.MathUtils.clamp(.43+.84*p.y+.22*p.z+.19*Math.sin(i*9),0,1);
   const c=new T.Color(0x91c3ff).lerp(new T.Color(0xffedaf),t).multiplyScalar(.57+t*1.2);
   positions.push(...p.toArray());colors.push(...c.toArray());tex.push(x*.5,y*.5);
   if(x===2||y===2)continue;
   const k=base+y*3+x;idx.push(k,k+1,k+3,k+3,k+1,k+4);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
 g.setIndex(idx);return g;
}

function bark(sides:number,rings:number){
 const trunk=new T.CylinderGeometry(.32,.63,1,sides,rings,true),p=trunk.getAttribute('position');
 const colors:number[]=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const grain=Math.sin(14*x+8*z+y*4)*.5+.5;
  const scale=1+.29*grain+.48*T.MathUtils.smoothstep(-y,.28,.5);
  p.setXYZ(i,x*scale+.38*Math.sin(6*y),y,z*scale-.23*Math.cos(9*y));
  const c=new T.Color(0x202738).lerp(new T.Color(0x946d4e),.12+.76*grain);
  colors.push(...c.toArray());
 }
 trunk.computeVertexNormals();trunk.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return trunk;
}

// The same metre-scaled crown projection crosses tarmac, paint, the verge and the
// moving car. Large pools keep the average luminance steady at arcade speeds.
const sunPatch=`
 uniform sampler2D leafMask;
 varying vec3 grovePoint;
 float woodland(vec3 p){
  return smoothstep(128.,312.,p.x)*(1.-smoothstep(985.,1055.,p.x))*
   smoothstep(4170.,4310.,-p.z)*(1.-smoothstep(4520.,4640.,-p.z));
 }
 vec3 mottled(vec3 base){
  vec3 p=grovePoint;
  float t=woodland(p);
  if(t<=0.)return base;
  vec2 u=p.xz-(p.y-23.)*vec2(.667,.778);
  float a=texture2D(leafMask,u/66.).g;
  float b=texture2D(leafMask,u/17.).g;
  float c=texture2D(leafMask,u/6.).g;
  vec2 micro=texture2D(leafMask,u/3.8).rg;
  float opening=.4*a+.32*b+.18*c+.10*micro.y;
  float light=smoothstep(.48,.63,opening);
  float shade=smoothstep(.25,.52,a);
  vec3 blue=base*vec3(.32,.55,.88)+vec3(.006,.012,.026);
  vec3 sun=base*vec3(2.47,1.97,1.11)+vec3(.13,.073,.019);
  vec3 filtered=mix(blue*(.75+.41*shade),sun,light);
  return mix(base,filtered*(.8+.4*micro.x),t);
 }`;
function shade(m:T.Material,mask:T.Texture,body=false){
 const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.customProgramCacheKey=()=>key+'-camphor-'+body;
 m.onBeforeCompile=(shader,renderer)=>{
  compile.call(m,shader,renderer);
  shader.uniforms.leafMask={value:mask};
  shader.vertexShader='varying vec3 grovePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   grovePoint=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;`);
  shader.fragmentShader=sunPatch+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
   body?`vec3 tinted=mottled(outgoingLight);
    outgoingLight+=(tinted-outgoingLight)*vec3(.63,.47,.58);
    // Break up the enamel with gaps reflected in a virtual leafy ceiling.
    float wood=woodland(grovePoint);
    if(wood>0. && roughnessFactor<.56){
     vec3 eye=normalize(vViewPosition);
     vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
     vec2 q=grovePoint.xz+reflected.xz*10./max(.25,reflected.y);
     float breaks=texture2D(leafMask,q/52.).g*.72+texture2D(leafMask,q/13.).g*.28;
     float amount=wood*smoothstep(.16,.49,reflected.y)*(1.-roughnessFactor);
     float edge=1.-clamp(dot(eye,normal),0.,1.);
     vec3 canopyTint=mix(vec3(.009,.038,.052),vec3(.63,.88,.61),smoothstep(.47,.76,breaks));
     outgoingLight=mix(outgoingLight,canopyTint,amount*(.124+.34*edge*edge));
    }
    #include <opaque_fragment>`:'outgoingLight=mottled(outgoingLight);\n#include <opaque_fragment>');
 };
 m.needsUpdate=true;
}

// Gaps between the trees catch suspended mist. Feather near the eye and stop
// short of the sightline rather than laying a wash over the whole screen.
function shafts(scene:T.Scene,compact:boolean){
 const rand=sequence(13),n=compact?22:37;
 const shape=new T.PlaneGeometry(1,1);
 const haze=new T.ShaderMaterial({
  vertexShader:`varying vec2 v;varying float distanceFog;
   void main(){
    v=uv;
    vec4 eye=modelViewMatrix*instanceMatrix*vec4(position,1.);
    distanceFog=-eye.z;gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`varying vec2 v;varying float distanceFog;
   void main(){
    float a=sin(v.x*3.14159);
    float stripe=.47+.47*pow(a,8.)+.33*sin(v.x*38.);
    float mist=a*a*stripe*smoothstep(0.,.36,v.y)*(1.-smoothstep(.52,1.,v.y));
    mist*=smoothstep(5.,26.,distanceFog)*(1.-smoothstep(95.,175.,distanceFog));
    gl_FragColor=vec4(1.,.88,.54,mist*.166);
    #include <colorspace_fragment>
   }`,
  blending:T.AdditiveBlending,side:T.DoubleSide,transparent:true,depthWrite:false
 });
 haze.forceSinglePass=true;
 const mesh=new T.InstancedMesh(shape,haze,n),matrix=new T.Matrix4();
 for(let i=0;i<n;i++){
  const s=4670+(i+.72*rand())*748/n,d=rand()*26-16;
  const p=point(s,d);
  const w=3+rand()*11,h=13+rand()*8;
  matrix.makeBasis(new T.Vector3(0,0,w),new T.Vector3(.667*h,h,.778*h),new T.Vector3(1,0,0));
  matrix.setPosition(p.x+h*.333,p.y+h*.5-.7,p.z+h*.389);
  mesh.setMatrixAt(i,matrix);
 }
 mesh.renderOrder=2;scene.add(mesh);
 return mesh;
}

// Low fans of pointed leaves and intermittent white ginger lilies below the
// trunks. Each clump borrows the foot of a baked shrub, including its slope.
function lily(flower:boolean){
 const xyz:number[]=[],colors:number[]=[],rand=sequence(flower?73:617);
 const vertex=(p:T.Vector3,c:number)=>{xyz.push(...p.toArray());colors.push(...new T.Color(c).toArray())};
 const tip=new T.Vector3(0,1.19,0);
 for(let i=0;i<14;i++){
  const a=i*2.4,v=new T.Vector3(Math.cos(a),0,Math.sin(a)),h=.36+rand()*.58;
  const stem=new T.Vector3(0,h*.54,0);
  const p=v.clone().multiplyScalar(.56+rand()*.35);p.y=h;
  const rib=p.clone().multiplyScalar(.52);rib.y=h*1.18;
  for(const sign of [-1,1]){
   const q=rib.clone().add(new T.Vector3(-v.z*sign*.105,-.06,v.x*sign*.105));
   vertex(stem,0x174b40);vertex(q,0x468939);vertex(rib,0x9cae36);
   vertex(q,0x468939);vertex(p,0xabd842);vertex(rib,0x9cae36);
  }
  vertex(stem,0x123933);vertex(rib,0x3c7b49);vertex(v.multiplyScalar(.1),0x21402e);
 }
 if(flower){
  vertex(new T.Vector3(-.023,0,0),0x32613b);vertex(new T.Vector3(.023,0,0),0x369244);vertex(tip,0xd3d464);
  for(let i=0;i<15;i++){
   const a=i*2.4,d=new T.Vector3(Math.cos(a),0,Math.sin(a)),o=tip.clone();
   o.y+=rand()*.18-.13;
   const p=o.clone().addScaledVector(d,.18+rand()*.1);p.y+=rand()*.14-.025;
   for(const side of [-1,1]){
    const q=p.clone().lerp(o,.32);q.x+=side*d.z*.084;q.z-=side*d.x*.084;q.y+=.047;
    vertex(o,0xffc73e);vertex(q,0xfff8dd);vertex(p,0xfffff8);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 return g;
}
function verge(mask:T.Texture,compact:boolean){
 const shapes=[lily(false),lily(true)];
 const paint=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
 shade(paint,mask);
 function plant(v:ArrayLike<number>,tile:T.Group){
  const groups:T.Matrix4[][]=[[],[]],rand=sequence(214);
  for(let i=0;i<v.length;i+=12){
   if(v[i]!==6||v[i+6]>5||v[i+2]<178||v[i+2]>1080||v[i+4]>-4270||v[i+4]<-4530)continue;
   const x=v[i+2],z=v[i+4],y=v[i+3]-.72;
   const blooms=Math.sin(x*.071+.23*z)>.21;
   for(let j=0;j<(compact?1:3);j++){
    const scale=.75+rand()*1.42,a=rand()*Math.PI*2;
    const m=new T.Matrix4().makeRotationY(a).scale(new T.Vector3(scale,scale,scale));
    m.setPosition(x+Math.cos(a)*2.1,y,z+Math.sin(a)*1.96);
    groups[Number(blooms&&j%2===0)].push(m);
   }
  }
  groups.forEach((items,i)=>{
   if(!items.length)return;
   const mesh=new T.InstancedMesh(shapes[i],paint,items.length);
   items.forEach((m,j)=>mesh.setMatrixAt(j,m));
   mesh.name='camphor-verge';tile.add(mesh);
  });
 }
 return {plant,vergeSample:()=>new T.InstancedMesh(shapes[0],paint,1)};
}

export function camphor(scene:T.Scene,look:Afterglow,compact:boolean){
 const leaf=new T.MeshBasicMaterial({map:spray(),side:T.DoubleSide,alphaTest:.39,vertexColors:true});
 const timber=new T.MeshLambertMaterial({vertexColors:true});
 const ray=shafts(scene,compact);
 const branches=cluster(compact?6:10),bush=cluster(3),trunk=compact?bark(6,4):bark(8,6);
 const greens=new Set([0x264c3b,0x3e683b,0x4f7539,0x618044,0x385f47,0x486f48,0x4a7846,0x73964c,
  0x487150,0x758944,0x567747,0x648753,0x889452]);
 const mask=look.uniforms.grit.value;
 shade(timber,mask);
 return {
  branches,bush,trunk,leaf,timber,distantTrunk:bark(5,2),distantLeaves:cluster(2),...verge(mask,compact),
  // Recognise the grove, hillside and settlement trees here. Preserve stone, buoys,
  // trees elsewhere and all original tile transforms and ownership.
  type(v:ArrayLike<number>,i:number){
   if(v[i+2]<125||v[i+2]>1230||v[i+4]>-4120||v[i+4]<-4740)return;
   const c=v[i+1];
   if(greens.has(c)&&(v[i]===2||v[i]===6))return v[i]===2&&v[i+5]>8?9:10;
   if(c===0x735a42||c===0x654f3c||c===0x594537||c===0x66503a||c===0x694d38||c===0x69503a)return 11;
  },
  tint(c:T.Color,rgb:number,id:number){
   if(id===11)return c.setHex(0xffffff);
   return c.setHex(rgb<0x400000?0xb5f1ff:rgb<0x500000?0xffffd8:0xffec98).multiplyScalar(rgb<0x400000?1.22:1.76);
  },
  shade:(m:T.Material,body=false)=>shade(m,mask,body),
  update(s:number){ray.visible=s>4200&&s<5560}
 };
}
export type Camphor=ReturnType<typeof camphor>;
