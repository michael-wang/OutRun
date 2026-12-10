import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {gates,halfForSide,point,sample} from './canyon-road';
type WorkSlice=()=>Promise<void>|undefined;
import {loadGroundHeight,prepareGroundRay} from './wr-load-ground-index';

const random=(i:number)=>T.MathUtils.euclideanModulo(Math.sin(i*75.731+4.13)*43851.7,1);
const up=new T.Vector3(0,1,0);

// Closed, offset bough masses hold their silhouettes at chase distance.
export function pine(broad:boolean){
 const parts:T.BufferGeometry[]=[];
 function piece(g:T.BufferGeometry,col:number,position:T.Vector3,scale:T.Vector3,rotation:T.Quaternion){
  g.deleteAttribute('uv');
  const c=new T.Color(col),rgb:number[]=[];
  for(let i=0;i<g.attributes.position.count;i++)rgb.push(c.r,c.g,c.b);
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.applyMatrix4(new T.Matrix4().compose(position,rotation,scale));
  parts.push(g.index?g.toNonIndexed():g);
  if(parts.at(-1)!==g)g.dispose();
 }
 function wood(a:T.Vector3,b:T.Vector3,radius:number){
  const direction=b.clone().sub(a),rotation=new T.Quaternion().setFromUnitVectors(up,direction.clone().normalize());
  piece(new T.CylinderGeometry(radius*.48,radius,direction.length(),5,1,true),0x655744,
   a.clone().lerp(b,.5),new T.Vector3(1,1,1),rotation);
 }
 wood(new T.Vector3(),new T.Vector3(.027,.93,-.018),.032);
 for(let i=0;i<7;i++){
  const t=i/6,a=i*2.40+(broad?.6:0);
  const reach=(1-t)*(.16+.055*random(i+9))*(broad?1.27:.9);
  const h=.43+.46*t,tip=new T.Vector3(Math.cos(a)*reach+.043*t,h,Math.sin(a)*reach);
  wood(new T.Vector3(.02*h,h-.13,0),tip,.014*(1-.58*t));
  const w=(.145-.084*t)*(broad?1.13:1);
  const rot=new T.Quaternion().setFromEuler(new T.Euler(.09*Math.sin(a),-a,.16,'YXZ'));
  piece(new T.IcosahedronGeometry(1,0),[0x577653,0x66845b,0x718b65,0x668363][i%4],tip,
   new T.Vector3(w*1.39,(broad?.095:.11)*(1-.35*t),w),rot);
 }
 const g=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());return g;
}

function tussock(){
 const xyz:number[]=[],rgb:number[]=[],ix:number[]=[];
 for(let i=0;i<14;i++){
  const a=i*2.4+.48*random(i+2),x=Math.cos(a),z=Math.sin(a),r=.34*Math.sqrt(random(i+10));
  const width=.070+.038*random(i+56),h=.48+.49*random(i+80),lean=.20+.34*random(i+21);
  const k=xyz.length/3;
  for(const [v,side] of [[0,-1],[0,1],[.56,-.78],[.56,.78],[1,0]]){
   const d=r+lean*v*v;
   xyz.push(x*d-z*width*side+.30*v*v,h*v,z*d+x*width*side+.11*v*v);
   const tint=new T.Color(0x898c60).lerp(new T.Color(i%4===0?0xf0cd84:0xc1b775),v*(.76+.24*random(i+3)));
   rgb.push(tint.r,tint.g,tint.b);
  }
  ix.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ix);g.computeVertexNormals();return g;
}

// At 8.080 km the two foreground cone silhouettes pick these three Crest streams.
async function removeNearCones(world:T.Group,signal:AbortSignal,slice?:WorkSlice){
 const crest=world.getObjectByName('Wild Ridge crest'),v=new T.Vector3();
 const expected=[[46,13],[23,27],[26,14]];
 const edits=[];
 for(const [stream,counts] of expected.entries()){
  const mesh=crest?.getObjectByName('Forest_mass_0_'+stream);
  if(!(mesh instanceof T.Mesh)||Array.isArray(mesh.material)||!mesh.geometry.index)return;
  const g=mesh.geometry,ix=g.index!,pos=g.attributes.position,found=[0,0],faces:number[]=[];
  for(let i=0;i<ix.count;i+=3){if(i%768===0){const delay=slice?.();if(delay)await delay;}
   const sets=[0,0];
   for(let j=0;j<3;j++){
    v.fromBufferAttribute(pos,ix.getX(i+j)).applyMatrix4(mesh.matrixWorld);
    if((v.x+246)**2+(v.z-6718.85)**2<16)sets[0]++;
    if((v.x+299.05)**2+(v.z-6741.05)**2<10.24)sets[1]++;
   }
   if(sets.some(n=>n===1||n===2))return;
   const site=sets.indexOf(3);if(site>=0){found[site]++;faces.push(i);}
  }
  if(found.some((n,i)=>n!==counts[i]))return;
  edits.push({ix,faces,original:faces.map(i=>[ix.getX(i+1),ix.getX(i+2)])});
 }
 if(edits.some(e=>!e))return false;
 const ready=edits.filter(e=>e!==undefined);
 let owners=0;world.traverse(o=>{if(o instanceof T.Mesh&&ready.some(e=>o.geometry.index===e.ix))owners++;});
 if(owners!==ready.length)return false;
 for(const {ix,faces} of ready){
  for(const i of faces){ix.setX(i+1,ix.getX(i));ix.setX(i+2,ix.getX(i));}
  ix.needsUpdate=true;
 }
 signal.addEventListener('abort',()=>{
  for(const {ix,faces,original} of ready){
   faces.forEach((i,j)=>{ix.setX(i+1,original[j][0]);ix.setX(i+2,original[j][1]);});ix.needsUpdate=true;
  }
 },{once:true});
 return true;
}

export async function mountCP4Slope(world:T.Group,sun:T.Vector3,signal:AbortSignal,slice?:WorkSlice){
 signal.throwIfAborted();
 const soil:T.Mesh[]=[];
 world.updateWorldMatrix(true,true);
 for(const name of ['cedar_to_crest_graded_bank_-1','cedar_to_crest_graded_bank_1','Terrain002_2','Terrain002_3']){
  const o=world.getObjectByName(name);
  if(!(o instanceof T.Mesh))throw Error('CP4 slope support missing '+name);
  soil.push(o);
 }
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,120);
 const height=async(x:number,y:number,z:number)=>{
  ray.ray.origin.set(x,y+60,z);if(slice)await prepareGroundRay(ray,soil,slice);return loadGroundHeight(ray,soil);
 };
 const poses:[T.Matrix4[],T.Matrix4[],T.Matrix4[]]=[[],[],[]],tints:T.Color[][]=[[],[],[]];
 const pose=new T.Object3D(),normal=new T.Vector3(),cp=gates[3].at;
 async function plant(layer:0|1|2,s:number,u:number,size:number,seed:number){const delay=slice?.();if(delay)await delay;
  const row=sample(s),extent=layer===0?1.1:.52*size;
  if(Math.abs(u)-extent<halfForSide(row,Math.sign(u))+row.shoulder+1.8)return;
  if(Math.abs(s-cp)<14&&Math.abs(u)-extent<15)return;
  const [x,y,z]=point(s,u),g=await height(x,y,z),gx=await height(x+.5,y,z),gz=await height(x,y,z+.5);
  if(g===undefined||gx===undefined||gz===undefined||Math.abs(g-y)>32)return;
  normal.set(2*(g-gx),1,2*(g-gz)).normalize();if(normal.y<.76)return;
  pose.position.set(x,g-(layer===0?.035:.08),z);
  pose.quaternion.identity();if(layer===0)pose.quaternion.setFromUnitVectors(up,normal);
  pose.rotateY(random(seed+10)*Math.PI*2);
  const span=size*(layer===0?1.15:1)*(.84+.27*random(seed+5));pose.scale.set(span,size,span);pose.updateMatrix();
  poses[layer].push(pose.matrix.clone());
  const lit=T.MathUtils.smoothstep(normal.dot(sun),-.25,.5);
  tints[layer].push(new T.Color(0xc1d1c1).lerp(new T.Color(0xffe7bf),.65*lit+.17*random(seed+2)));
 }
 // Several irregular swathes sit along the toe of the cut, with breaks at the gate.
 const swathes=[[8009,-14,13],[8036,15,16],[8059,-14,15],[8080,16,13],[8094,-16,18],
  [8111,20,10],[8127,-19,13],[8141,14,14],[8152,-14,17],[8174,16,16],[8189,-20,12]];
 for(const [i,[s,u,length]] of swathes.entries()){
  for(let clump=0;clump<8;clump++){
   const k=i*241+clump*27,along=(random(k+1)*2-1)*length;
   const across=u+.17*along+(random(k+3)-.5)*7;
   for(let j=0;j<8;j++){
    const a=j*2.4+random(k+9),r=Math.sqrt(random(k+j+6));
    await plant(0,s+along+4.8*r*Math.cos(a),across+2.7*r*Math.sin(a),.57+.50*random(k+j+24),k+j);
   }
   if(clump===0||clump===5)await plant(1,s+along,across+Math.sign(u)*3,1.25+1.12*random(k+11),k+21);
  }
 }
 // Keep trunks back on the folds. Alternating long and short crowns leave sky between groves.
 const groves=[[8025,-36],[8068,34],[8094,-33],[8140,38],[8161,-33],[8188,47]];
 for(const [i,[s,u]] of groves.entries()){
  for(let j=0;j<6;j++){
   const k=i*61+j*13,r=Math.sqrt(j/5),a=j*2.4+.61*i;
   await plant((i+j)%3===0?2:1,s+12*r*Math.cos(a),u+8*r*Math.sin(a),
    4.3+3.6*random(k+9)+(j===0?1.35:0),k);
  }
 }
 if(poses[0].length<100||poses[1].length<5||poses[2].length<3)throw Error('CP4 vegetation missed native ground');
 const sizes=poses.map(p=>p.length);
 await plant(2,8124,-19,6.3,1121);await plant(1,8129,-22.9,4.75,1133);await plant(1,8125,39.9,7.7,1150);
 if(poses[1].length!==sizes[1]+2||poses[2].length!==sizes[2]+1||!await removeNearCones(world,signal,slice)){
  for(const i of [1,2]){poses[i].length=sizes[i];tints[i].length=sizes[i];}
 }
 const needle=world.getObjectByName('AP06 | clear-stem forest conifer foliage');
 const fernNear=world.getObjectByName('WP06 fern');
 const patch=fernNear?.parent?.parent;
 const fern=patch instanceof T.LOD?patch.levels[1]?.object.getObjectByName('WP06 fern'):fernNear;
 const root=new T.Group();root.name='CP4 slope';
 const wind={value:0},grass=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 grass.onBeforeCompile=shader=>{
  shader.uniforms.cp4Clock=wind;shader.vertexShader='uniform float cp4Clock;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',`#include <project_vertex>
   vec2 base=instanceMatrix[3].xz;
   float phase=dot(base,vec2(.061,.033));
   float bend=(.060*sin(cp4Clock*1.62+phase)+.027*sin(cp4Clock*.87+phase*.47))*position.y*position.y;
   bend*=1.-smoothstep(36.,110.,-mvPosition.z);
   mvPosition.xyz+=mat3(viewMatrix)*vec3(bend,0.,.41*bend);
   gl_Position=projectionMatrix*mvPosition;`);
 };
 grass.customProgramCacheKey=()=>'wr-cp4-grass-1';
 const tree=new T.MeshLambertMaterial({vertexColors:true});
 [tussock(),pine(false),pine(true)].forEach((g,i)=>{
  const m=new T.InstancedMesh(g,i?tree:grass,poses[i].length);
  m.name=['CP4 wind grass','CP4 open pines','CP4 spreading pines'][i];
  poses[i].forEach((p,j)=>{m.setMatrixAt(j,p);m.setColorAt(j,tints[i][j]);});
  m.computeBoundingSphere();m.boundingSphere!.radius+=.15;root.add(m);
 });
 // Fine outer sprays use the resident conifer stock. The opaque inner boughs
 // carry its mass in the distance. All geometry retains normal frustum culling.
 if(needle instanceof T.InstancedMesh){
  const trees=poses[1].concat(poses[2]).filter(p=>p.elements[5]>3);
  const sprays=new T.InstancedMesh(needle.geometry,needle.material,trees.length);
  sprays.name='CP4 pine sprays';
  trees.forEach((p,i)=>sprays.setMatrixAt(i,p));sprays.computeBoundingSphere();root.add(sprays);
 }
 if(fern instanceof T.InstancedMesh){
  const under=poses[0].filter((_,i)=>i%31===2);
  const fronds=new T.InstancedMesh(fern.geometry,fern.material,under.length);
  fronds.name='CP4 fern pockets';
  under.forEach((p,i)=>fronds.setMatrixAt(i,p));fronds.computeBoundingSphere();root.add(fronds);
 }
 world.add(root);
 return (t:number)=>{wind.value=t;};
}
