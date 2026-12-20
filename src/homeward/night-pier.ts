import * as T from 'three';
import {Kit,onRoad} from './kit';
import {point,finish,sample} from './route';
import {lamp} from './places';
import {beamDirection,beamLength,beamRadius,beamVisible} from './beacon';
import {chequeredFinish} from './checkpoints';
import {reflectionLayer} from './shower';

const bulbs=[0xffb036,0xff636f,0x5fefff,0xffedaa],teal=0x193c51;
const tau=2*Math.PI;
type Model=(f:(k:Kit)=>void)=>T.Group;
export function cabinPosition(i:number,time:number,v=new T.Vector3()){
 const a=i*tau/24+time*.068;
 return v.set(24*Math.cos(a),24*Math.sin(a),0);
}
// Wheel and gondolas share the same axle. The cabin buffers translate in
// the frame of the stationary supports so each car hangs vertically.
function ferris(model:Model){
 const axle=onRoad(new Kit(()=>{}),21709).child(-48,28,8,.29);
 const root=new T.Group();root.position.copy(axle.p);root.rotation.y=-axle.h;
 const feet=model(k=>{
  for(const side of [-1,1])for(const z of [-3.08,3.08]){
   k.beam(teal,k.at(0,0,z),k.at(12*side,-28,z),1.44);
   k.beam(0xc94943,k.at(0,0,z+.67),k.at(12*side,-28,z+.67),.48);
   k.box(0x0c576e,side*11,-27,z,4,3,5);
  }
  k.shape(1,0xf35934,0,0,0,6.3,8.21,6.3,0,Math.PI/2);
  k.shape(5,0xffba57,0,0,4.15,3.7,.084,3.7,0,Math.PI/2);
 });
 const wheel=model(k=>{
  for(let j=0;j<24;j++){
   const a=cabinPosition(j,0),b=cabinPosition(j+1,0);
   const color=bulbs[j%4];
   for(const side of [-1,1]){
    const p=a.clone().setZ(side*2.37),q=b.clone().setZ(side*2.37);
    k.beam(0xffd89c,p,q,.43);k.beam(0x88b5bc,p,k.at(0,0,side*1.84),.165);
    k.beam(0x3daab0,p,q.clone().multiplyScalar(.74),.16);
    const light=p.clone().multiplyScalar(.97);
    for(let v=.19;v<=1;v+=.093)k.shape(5,color,light.x*v,light.y*v,side*2.67,.51,.48,.28);
    for(let i=0;i<6;i++)k.shape(5,bulbs[(j+1)%4],T.MathUtils.lerp(a.x,b.x,i/6),T.MathUtils.lerp(a.y,b.y,i/6),side*2.61,.34,.34,.21);
   }
   k.box(teal,a.x,a.y,0,.31,.31,5.1);
  }
 });
 const cars=model(k=>{
  for(let i=0;i<24;i++){
   const c=bulbs[i%4];
   k.box(teal,0,-1.96,0,3.49,2.56,3.89);
   k.shape(5,c,0,-1.48,0,3.55,1.39,3.97);
   k.box(c,0,-2.71,0,3.64,.91,4.04);
   k.box(0xeab477,0,-.58,0,3.94,.34,4.23);
   k.box(teal,0,-.31,0,.22,.76,.26);
   for(let j=-1;j<=1;j++)k.box(teal,j*1.66,-1.48,0,.132,1.62,4.06);
  }
 });
 root.add(feet,wheel,cars);
 const cabinMeshes=cars.children.map(m=>{
  const mesh=m as T.InstancedMesh;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return {mesh,base:mesh.instanceMatrix.array.slice(),stride:mesh.count/24};
 });
 const pos=new T.Vector3();
 return {root,update(time:number){
  wheel.rotation.z=time*.068;
  for(const {mesh,base,stride} of cabinMeshes){
   const dst=mesh.instanceMatrix;
   for(let j=0;j<24;j++){
    cabinPosition(j,time,pos);
    for(let n=j*stride;n<(j+1)*stride;n++){
     dst.array[n*16+12]=base[n*16+12]+pos.x;
     dst.array[n*16+13]=base[n*16+13]+pos.y;
    }
   }
   dst.needsUpdate=true;
  }
 }};
}

// Single additive draw. Pole-mounted beads, landing lights and bunting
// share a soft centre and fall off with distance, without a bloom buffer.
function strings(){
 const p:number[]=[],rgb:number[]=[],size:number[]=[],tmp=new T.Color();
 function add(v:T.Vector3,c:number,w:number){
  p.push(...v.toArray());rgb.push(...tmp.setHex(c).toArray());size.push(w);
 }
 for(const side of [-1,1])for(let s=21204;s<21696;s+=12){
  const a=onRoad(new Kit(()=>{}),s,side*21).child(-side*5.7,0,0);
  for(let i=0;i<6;i++)add(a.at(0,5.81,i*2-5),bulbs[i%4],3.48);
 }
 for(const s of [17704,17760,17824,17905,17964]){
  const a=onRoad(new Kit(()=>{}),s);
  for(let i=-7;i<=7;i++)add(a.at(i*1.8,9+.0128*(i*1.8)**2,.49),0xff9425,6.51);
 }
 for(const [y,r] of [[25.48,12.3],[60.1,7.76],[74.3,10.1],[81.86,7.54]])for(let i=0;i<20;i++){
  const a=i*tau/20;
  add(new T.Vector3(lamp.x+(r+.146)*Math.cos(a),y+.326,lamp.z+(r+.146)*Math.sin(a)),0xff9038,6);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('light',new T.Float32BufferAttribute(rgb,3));
 geo.setAttribute('diameter',new T.Float32BufferAttribute(size,1));
 const m=new T.ShaderMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`attribute vec3 light; attribute float diameter; varying vec3 col;
   void main(){
    vec4 pos=modelViewMatrix*vec4(position,1.);
    col=light*(1.-smoothstep(275.,670.,-pos.z))*smoothstep(2.,19.,-pos.z);
    gl_PointSize=clamp(diameter*535./max(1.,-pos.z),1.,88.);
    gl_Position=projectionMatrix*pos;
   }`,
  fragmentShader:`varying vec3 col;
   void main(){
    vec2 p=gl_PointCoord-.5;
    float r=dot(p,p);
    gl_FragColor=vec4(col,.43*exp(-22.*r)+.78*exp(-123.*r));
   }`});
 return new T.Points(geo,m);
}
export function nightPier(scene:T.Scene,model:Model){
 const garlands=strings();garlands.visible=false;scene.add(garlands);
 const axis=new T.Vector3(1,0,0),direction=new T.Vector3();
 const light=new T.Mesh(new T.ConeGeometry(beamRadius,beamLength,24,1,true).translate(0,-beamLength/2,0).rotateZ(Math.PI/2),
  new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,
   vertexShader:`varying float t;
   void main(){t=position.x/${beamLength.toFixed(1)};gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying float t;void main(){
    gl_FragColor=vec4(1.,.78,.48,.213*pow(max(0.,1.-t),2.));
   }`}));
 light.position.copy(lamp).setY(78);light.visible=false;scene.add(light);
 const finishSign=new T.Mesh(new T.PlaneGeometry(28.82,4.8),new T.MeshBasicMaterial({
  map:chequeredFinish(),transparent:true,alphaTest:.26,depthWrite:false,side:T.DoubleSide}));
 finishSign.position.copy(point(finish,0,9.17));finishSign.rotation.y=-sample(finish).h;
 finishSign.layers.enable(reflectionLayer);scene.add(finishSign);
 let ride:ReturnType<typeof ferris>|undefined;
 return (s:number,time:number)=>{
  finishSign.visible=s>20500;
  garlands.visible=(s>17100&&s<18040)||s>20400;
  light.visible=beamVisible(s);
  light.quaternion.setFromUnitVectors(axis,beamDirection(time,direction));
  if((s>15100&&s<18080)||s>18800){
   if(!ride){ride=ferris(model);scene.add(ride.root)}
   ride.update(time);
  }else if(ride){
   ride.root.traverse(m=>{if(m instanceof T.InstancedMesh)m.dispose()});
   ride.root.removeFromParent();ride=undefined;
  }
 };
}
