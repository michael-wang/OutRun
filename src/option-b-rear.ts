import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

type Point=readonly [number,number];
const rearSweep=(x:number)=>.25*(x/1.05)**2;
function outline(path:THREE.Path,points:readonly Point[],round:number){
 const ps=points.map(([x,y])=>new THREE.Vector2(x,y));
 for(let i=0;i<ps.length;i++){
  const p=ps[i],a=p.clone().lerp(ps[(i+ps.length-1)%ps.length],round),b=p.clone().lerp(ps[(i+1)%ps.length],round);
  if(i===0)path.moveTo(a.x,a.y);else path.lineTo(a.x,a.y);
  path.quadraticCurveTo(p.x,p.y,b.x,b.y);
 }
 path.closePath();
}

export function optionBRear(paint:THREE.Material,rear:THREE.Material){
 const root=new THREE.Group();root.name='option-b-rear-design';
 const dark=new THREE.MeshStandardMaterial({color:'#16171a',roughness:.52,metalness:.18,side:THREE.DoubleSide});
 const recess=new THREE.MeshStandardMaterial({color:'#09090b',roughness:.87,side:THREE.DoubleSide});
 const lens=new THREE.MeshStandardMaterial({color:'#6f0815',emissive:'#9c071a',emissiveIntensity:.28,roughness:.27,metalness:.12,side:THREE.DoubleSide});
 // Satin champagne, not bare high-metalness bronze: retain the gold read in shadow.
 const gold=new THREE.MeshStandardMaterial({color:'#f4c58f',roughness:.29,metalness:.42,emissive:'#c18451',emissiveIntensity:.34,side:THREE.DoubleSide});
 const lightCore=new THREE.MeshStandardMaterial({color:'#b51c28',emissive:'#ff801f',roughness:.32,side:THREE.DoubleSide});
 const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
 function surface(points:readonly Point[],mat:THREE.Material,z:number,opts:{depth?:number;bevel?:number;round?:number;hole?:readonly Point[]}={}){
  const {depth=.035,bevel=.006,round=.19,hole}=opts;
  const shape=new THREE.Shape();outline(shape,points,round);
  if(hole){const cutout=new THREE.Path();outline(cutout,[...hole].reverse(),round);shape.holes.push(cutout);}
  const g=new THREE.ExtrudeGeometry(shape,{depth,curveSegments:5,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.75,bevelSegments:2,steps:1});
  const position=g.getAttribute('position');
  for(let i=0;i<position.count;i++)position.setZ(i,z+position.getZ(i)+rearSweep(position.getX(i)));
  g.computeVertexNormals();
  if(!batches.has(mat))batches.set(mat,[]);
  batches.get(mat)!.push(g);
 }
 surface([[-1.03,.77],[-.93,.91],[0,.94],[.93,.91],[1.03,.77],[.98,.49],[.77,.44],[.48,.54],[0,.49],[-.48,.54],[-.77,.44],[-.98,.49]],paint,-2.405,{depth:.14});
 surface([[-1.03,.48],[-.93,.54],[-.63,.51],[-.48,.43],[.48,.43],[.63,.51],[.93,.54],[1.03,.48],[.94,.31],[.56,.285],[.44,.37],[-.44,.37],[-.56,.285],[-.94,.31]],dark,-2.43,{depth:.15});
 const exhaustOutlets=[];
 for(const side of [-1,1]){
  const pts=(p:readonly Point[]):Point[]=>p.map(([x,y])=>[side*x,y]);
  // Dark gasket, sculpted ruby lens, then a tapered light guide inset in the lens.
  surface(pts([[.245,.817],[.40,.866],[.90,.861],[.974,.831],[.928,.777],[.55,.777],[.37,.783]]),recess,-2.447,{bevel:.005});
  surface(pts([[.279,.817],[.419,.851],[.89,.848],[.950,.827],[.906,.790],[.53,.790],[.39,.797]]),lens,-2.461,{bevel:.004});
  surface(pts([[.335,.819],[.48,.834],[.880,.834],[.917,.825],[.884,.809],[.55,.810],[.46,.812]]),rear,-2.473,{depth:.009,bevel:.003});
  surface(pts([[.36,.819],[.49,.827],[.87,.828],[.904,.824],[.870,.817],[.56,.817],[.46,.816]]),lightCore,-2.481,{depth:.006,bevel:0});
  surface(pts([[.592,.517],[.662,.538],[.883,.536],[.925,.513],[.731,.503],[.63,.504]]),lens,-2.458,{depth:.018,bevel:.003});
  // A real annulus around one dark recess per side. The emitter is centered
  // in that same opening, just behind the recess to keep the flash visible.
  const pocket=pts([[.55,.425],[.60,.475],[.891,.474],[.968,.352],[.907,.307],[.605,.319]]);
  const lip=pts([[.574,.418],[.627,.452],[.877,.452],[.944,.354],[.893,.328],[.623,.335]]);
  const opening=pts([[.61,.413],[.647,.432],[.852,.433],[.904,.358],[.864,.347],[.649,.352]]);
  surface(pocket,recess,-2.486,{depth:.035,round:.32});
  surface(lip,gold,-2.501,{depth:.022,bevel:.008,round:.31,hole:opening});
  const outlet=new THREE.Object3D();outlet.name=side<0?'option-b-exhaust-left':'option-b-exhaust-right';
  const x=side*.748;
  outlet.position.set(x,.391,-2.508+rearSweep(x));root.add(outlet);exhaustOutlets.push(outlet);
 }
 for(const x of [-.29,0,.29]){
  const fin=new THREE.BoxGeometry(.024,.086,.16);
  batches.get(dark)!.push(fin.toNonIndexed().translate(x,.359,-2.39));fin.dispose();
 }
 surface([[-.34,.699],[.34,.699],[.385,.518],[-.385,.518]],dark,-2.445,{round:.30});
 surface([[-.30,.685],[.30,.685],[.30,.535],[-.30,.535]],recess,-2.466,{bevel:.008,round:.29});
 const plate=new THREE.MeshBasicMaterial({color:'#24201d'});
 if(typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;
  const c=canvas.getContext('2d');if(c){
   c.fillStyle='#24201d';c.fillRect(0,0,512,128);c.textAlign='center';c.fillStyle='#f4e8da';c.font='italic bold 47px Arial';c.fillText('Coastal Highway',256,54);c.fillStyle='#e5a055';c.font='italic bold 52px Arial';c.fillText('Racing',256,107);
   const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;plate.map=t;plate.color.set('#ffffff');
  }
 }
 const label=new THREE.Mesh(new THREE.PlaneGeometry(.568,.137),plate);label.name='option-b-brand-plate';label.rotation.y=Math.PI;label.position.set(0,.610,-2.478);root.add(label);
 for(const [mat,name] of [[paint,'painted-tail'],[dark,'diffuser'],[recess,'recesses'],[lens,'ruby-lenses'],[gold,'exhaust-frames'],[rear,'tail-led'],[lightCore,'tail-light-core']] as const){
  const geometries=batches.get(mat)!;
  const combined=mergeGeometries(geometries)!;geometries.forEach(g=>g.dispose());
  const mesh=new THREE.Mesh(combined,mat);mesh.name=`option-b-${name}`;root.add(mesh);
 }
 return {root,exhaustOutlets,lightCore};
}
