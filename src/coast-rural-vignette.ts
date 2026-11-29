import type {InlandBlock} from './coast-inland-blocks';
import * as THREE from 'three';
import {fishingBoatSource} from './coast-fishing-boat';
import {coastBeachHeight} from './scenery-cross-section';
import {RURAL_CREEK,type RuralHouseKind,type CoastalFrontage,type InlandUse} from './coast-rural-layout';
import type {createTrack} from './track';

type V=[number,number,number];
type Sample=ReturnType<typeof createTrack>['sample'];

/** A tiny, Worker-built vertex-colour mesh kit. Each complete house (walls,
 * roofs, windows, balcony) is one instanced template/draw call rather than
 * dozens of individual primitives. No Blender/GLB download or runtime CSG. */
class RuralMesh {
 private positions:number[]=[];
 private normals:number[]=[];
 private colors:number[]=[];
 private indices:number[]=[];
 private palette=new Map<string,THREE.Color>();
 private tint(hex:string){
  let c=this.palette.get(hex);
  if(!c){c=new THREE.Color(hex);this.palette.set(hex,c);}
  return c;
 }
 private triangle(a:V,b:V,c:V,hex:string){
  const normal=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a))
   .cross(new THREE.Vector3().subVectors(new THREE.Vector3(...c),new THREE.Vector3(...a))).normalize();
  const tint=this.tint(hex),offset=this.positions.length/3;
  for(const p of [a,b,c]){
   this.positions.push(...p);this.normals.push(normal.x,normal.y,normal.z);
   this.colors.push(tint.r,tint.g,tint.b);
  }
  this.indices.push(offset,offset+1,offset+2);
 }
 quad(a:V,b:V,c:V,d:V,color:string,both=false){
  this.triangle(a,b,c,color);this.triangle(a,c,d,color);
  if(both){this.triangle(c,b,a,color);this.triangle(d,c,a,color);}
 }
 box(x:number,y:number,z:number,sx:number,sy:number,sz:number,col:string){
  const X=sx/2,Y=sy/2,Z=sz/2;
  const v=(i:number,j:number,k:number):V=>[x+i*X,y+j*Y,z+k*Z];
  this.quad(v(-1,-1,1),v(1,-1,1),v(1,1,1),v(-1,1,1),col);
  this.quad(v(1,-1,-1),v(-1,-1,-1),v(-1,1,-1),v(1,1,-1),col);
  this.quad(v(1,-1,1),v(1,-1,-1),v(1,1,-1),v(1,1,1),col);
  this.quad(v(-1,-1,-1),v(-1,-1,1),v(-1,1,1),v(-1,1,-1),col);
  this.quad(v(-1,1,1),v(1,1,1),v(1,1,-1),v(-1,1,-1),col);
  this.quad(v(-1,-1,-1),v(1,-1,-1),v(1,-1,1),v(-1,-1,1),col);
 }
 roof(x:number,base:number,z:number,depth:number,along:number,rise:number,tile:string,axis:'x'|'z'='x'){
  const half=depth/2+.35,long=along/2+.55;
  const t=(cross:number,edge:number,y:number):V=>axis==='x'?
   [x+cross,y,z+edge]:[x+edge,y,z+cross];
  this.quad(t(-half,-long,base),t(0,-long,base+rise),t(0,long,base+rise),t(-half,long,base),tile,true);
  this.quad(t(0,-long,base+rise),t(half,-long,base),t(half,long,base),t(0,long,base+rise),tile,true);
  const cap=tile==='#a54e3f'?'#de9273':'#8e7167';
  if(axis==='x'){
   this.box(x,base+rise,z,.30,.22,along+1.3,cap);
   for(const edge of [-1,1])this.box(x+edge*half,base-.08,z,.23,.26,along+1.3,cap);
  }else{
   this.box(x,base+rise,z,along+1.3,.22,.30,cap);
   for(const edge of [-1,1])this.box(x,base-.08,z+edge*half,along+1.3,.26,.23,cap);
  }
 }
 cylinder(x:number,y:number,z:number,r:number,h:number,col:string){
  const segments=8;
  for(let i=0;i<segments;i++){
   const a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments;
   const p=(t:number,q:number):V=>[x+Math.cos(t)*r,q,z+Math.sin(t)*r];
   this.quad(p(a,y-h/2),p(b,y-h/2),p(b,y+h/2),p(a,y+h/2),col);
   this.triangle([x,y+h/2,z],p(a,y+h/2),p(b,y+h/2),col);
  }
 }
 /** Add an existing site prop to the same color batch as the building. */
 append(g:THREE.BufferGeometry,transform:THREE.Matrix4,color:THREE.Color){
  const {position,normal}=g.attributes,origin=this.positions.length/3;
  const p=new THREE.Vector3(),n=new THREE.Vector3(),normalMatrix=new THREE.Matrix3().getNormalMatrix(transform);
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i).applyMatrix4(transform);
   n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);
   this.positions.push(p.x,p.y,p.z);this.normals.push(n.x,n.y,n.z);this.colors.push(color.r,color.g,color.b);
  }
  if(g.index)for(let i=0;i<g.index.count;i++)this.indices.push(origin+g.index.getX(i));
  else for(let i=0;i<position.count;i++)this.indices.push(origin+i);
 }
 finish(name:string){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(this.normals,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
  geo.setIndex(this.indices);
  geo.name=name;
  geo.computeBoundingSphere();
  return geo;
 }
}
function windowFront(g:RuralMesh,x:number,y:number,z:number,wide=1.15){
 g.box(x,y,z,.09,1.35,wide,'#33424b');
 g.box(x-.065,y,z,.035,1.21,wide-.15,'#93a9a5');
 g.box(x-.095,y,z,.02,1.20,.10,'#d6c6a8');
 g.box(x-.10,y-.69,z,.18,.13,wide+.28,'#d9c5aa');
}
const coastFinishes={
 lime:{wall:'#d1c3a9',roof:'#71847d',base:'#89786c'},
 brick:{wall:'#b97f62',roof:'#955f50',base:'#806657'},
 slate:{wall:'#aaa99b',roof:'#4e686a',base:'#717774'},
};
export function buildCoastalFrontage(p:CoastalFrontage){
 const g=new RuralMesh(),paint=coastFinishes[p.finish],w=p.bays*p.bayWidth;
 const floor=p.family==='packing'?4.1:3.25,height=p.storeys*floor,front=-p.depth/2;
 g.box(0,-.36,0,p.depth+.45,.96,w+.45,paint.base);
 g.box(0,height/2+.10,0,p.depth,height,w,paint.wall);
 g.box(front-p.veranda/2,.15,0,p.veranda,.28,w+.4,paint.base);
 if(p.pitch>0)g.roof(0,height+.12,0,p.depth+.4,w+.35,p.pitch,paint.roof);
 else {g.box(0,height+.18,0,p.depth+.55,.45,w+.55,paint.roof);g.box(1,height+.88,w*.24,2.8,1.1,2.5,paint.wall);}
 g.box(front-p.veranda/2,floor-.30,0,p.veranda+.3,.23,w+.65,paint.roof);
 for(let bay=0;bay<p.bays;bay++){
  const z=-w/2+(bay+.5)*p.bayWidth;
  if(p.family==='packing'){
   g.box(front-.07,1.72,z,.15,3.05,p.bayWidth-.52,'#434f4b');
   if(bay===0)g.box(front-.65,.65,z,.94,1.02,p.bayWidth*.51,'#a99160');
  }else{
   if(bay===0)g.box(front-.07,1.2,z,.18,2.42,1.23,'#535f5d');
   else windowFront(g,front-.12,1.7,z,1.6);
   if(p.storeys>1)windowFront(g,front-.13,floor+1.62,z,1.65);
  }
 }
 for(let bay=0;bay<=p.bays;bay++){
  const z=-w/2+bay*p.bayWidth;
  g.box(front-p.veranda+.09,floor*.46,z,.22,floor*.92,.22,paint.base);
 }
 if(p.storeys>1){
  g.box(front-.56,floor+.14,0,1.3,.24,w+.3,paint.wall);
  g.box(front-1.13,floor+.62,0,.16,.76,w+.3,paint.roof);
 }
 return g.finish('coast-'+p.family+'-'+p.bays+'-'+p.finish);
}
/** A low tin-roofed implement store with an open work bay on the road side. */
export function buildPaddyToolShed(){
 const g=new RuralMesh();
 g.box(0,.015,0,5.6,.32,6.8,'#95876c');
 g.box(.72,1.22,0,2.95,2.25,5.4,'#ac967c');
 g.box(-.79,1.14,.55,.10,2,2.15,'#545b54');
 g.box(-.87,1.14,1.48,.11,2.05,1.6,'#87897b'); // partly open sliding door
 g.roof(0,2.45,0,4.8,5.8,.85,'#647b79');
 for(const z of [-2.55,2.55])g.box(-2.22,1.27,z,.15,2.35,.15,'#806950');
 g.box(-1.46,.85,-1.63,1.2,.12,1.5,'#8f6e50');
 for(const z of [-2.15,-1.12])g.box(-1.87,.49,z,.10,.68,.10,'#715d48');
 g.cylinder(-1.55,.50,2.05,.34,.70,'#657572');
 return g.finish('coast-paddy-tool-shed');
}
/** Road-facing packing bay, brick fire wall and galvanised rice bin. */
export function buildCoastMill(){
 const g=new RuralMesh();
 g.box(0,-.12,0,18,1.05,22,'#9a8972');
 g.box(1.65,2.32,0,9.9,4.65,15.8,'#b69b80');
 g.roof(1.75,4.65,0,11.1,17,2,'#638781');
 g.box(-3.39,2.12,1.3,.13,3.8,6.65,'#48554e');
 for(const z of [-5.9,6.4])g.box(-3.70,2.44,z,.66,4.86,.68,'#ae6f53');
 g.box(-5.5,3.66,1.1,4.4,.22,12.4,'#808b76');
 for(const z of [-4.35,6.65])g.box(-7.32,1.85,z,.2,3.7,.22,'#705e49');
 for(const z of [3.15,5.05])g.box(-4.55,.64,z,1.55,.91,1.68,'#b8a487');
 for(const [z,h] of [[-6.65,7.65],[-2.65,6.05]] as const){
  g.cylinder(6.3,h*.5,z,1.76,h,'#9aa8a3');
  for(const y of [1.2,h*.47,h*.79])g.cylinder(6.3,y,z,1.79,.14,'#788b88');
  g.cylinder(6.3,h+.1,z,1.82,.22,'#c4c5b3');
 }
 return g.finish('coast-rice-cooperative');
}
function farmhouse(){
 const g=new RuralMesh();
 g.box(0,.10,0,13,.20,17,'#aa957a'); // yard/raised footing
 // 台灣鄉間常見的「紅磚下半截＋洗石子／白灰泥上半截」。
 g.box(0,2.08,0,8,4,11,'#d2c0a3');
 for(const z of [-4.55,4.55])g.box(-4.05,.65,z,.105,1.28,1.85,'#a45e48');
 g.box(-4.12,3.33,0,.10,.40,10.8,'#e1d0b4');
 g.box(-4.11,1.25,0,.12,2.45,1.65,'#694b41');
 for(const z of [-.98,.98])g.box(-4.23,1.8,z,.13,2.65,.16,'#eee0be');
 g.box(-4.23,3.17,0,.18,.20,2.3,'#eadac0');
 windowFront(g,-4.2,2.35,-3.55,1.5);
 windowFront(g,-4.2,2.35,3.55,1.5);
 for(const z of [-3.55,3.55]){
  // 簡化鐵窗／鋁窗框：遠距仍看得出，不做每格獨立 mesh。
  for(const offset of [-.48,.48])g.box(-4.30,2.35,z+offset,.09,1.37,.055,'#65716c');
 }
 g.roof(0,4.12,0,8.7,11.4,1.9,'#a54e3f');
 for(const z of [-4.5,-3,-1.5,0,1.5,3,4.5])
  g.box(-2.1,5.03,z,.045,.035,6.9,'#b46a52');
 g.box(-5.12,3.05,0,2.0,.23,13,'#9f5d48'); // porch canopy
 for(const z of [-5.7,5.7])g.box(-5.5,1.45,z,.23,2.9,.23,'#8b745c');
 g.cylinder(2.0,4.42,-2.5,.65,.70,'#858c83'); // stainless rooftop water tank
 g.box(3.4,1.18,-5.4,2.8,2.3,2.1,'#ad9980'); // farm tool shed
 g.box(1.9,1.10,-5.4,.13,1.8,1.30,'#7a8b85'); // sliding iron door
 g.roof(3.4,2.35,-5.4,2.9,2.1,.65,'#71817a'); // corrugated tin addition
 for(const z of [-6.30,-5.75,-5.20,-4.65])g.box(2.9,2.68,z,.08,.07,2.65,'#95a6a0');
 // Bamboo drying rack in the lee of the building, within the existing yard.
 for(const z of [4.55,6.65])for(const x of [2.65,5.45])g.box(x,.85,z,.105,1.5,.105,'#8d794e');
 for(const z of [4.55,6.65])g.box(4.05,1.54,z,2.95,.13,.12,'#b7a074');
 for(const x of [3,3.8,4.6,5.2])g.box(x,1.56,5.58,.46,.12,2.00,'#bd8952');
 return g.finish('coast-rural-farmhouse');
}
function townhouse(){
 const g=new RuralMesh();
 g.box(0,.08,0,9,.16,11,'#ac997c');
 // 老透天的洗石子外牆、舊磁磚腰帶及鐵捲門。
 g.box(0,4.35,0,7.4,8.6,9.4,'#c4b3a4');
 g.box(-3.755,4.35,0,.11,.35,9.45,'#9e9d94');
 g.box(-3.77,7.75,0,.11,.22,9.45,'#a89a83');
 for(const z of [-3.9,3.9])g.box(-3.83,4.5,z,.16,8.55,.26,'#ded0bb');
 g.box(-3.8,1.35,0,.1,2.65,2.2,'#77817d');
 for(const y of [.55,1.1,1.65,2.2])g.box(-3.90,y,0,.04,.075,2.2,'#a3aca6');
 for(const y of [4.1,6.75]){
  for(const z of [-2.45,2.40]){
   windowFront(g,-3.82,y,z,1.55);
   for(const offset of [-.5,0,.5])
    g.box(-3.99,y,z+offset,.08,1.36,.055,'#626f70'); // iron window grille
  }
  g.box(-4.10,y-1.0,0,1.75,.19,10,'#e1c9ab');
  g.box(-4.92,y-.55,0,.12,.95,10,'#697879'); // balcony wall
  for(const z of [-4.3,0,4.3])g.box(-4.92,y-.25,z,.14,1.0,.15,'#8a7569');
 }
 g.box(-3.81,1.4,0,.12,2.5,2.15,'#48636a');
 g.box(-4.75,3.02,0,2.2,.16,9.9,'#aa6652');
 for(const z of [-3.9,-2.4,-.9,.6,2.1,3.6])g.box(-4.75,3.04,z,2.2,.06,.66,z<0?'#e0b58b':'#d39776');
 g.box(0,8.85,0,7.9,.45,10,'#62616a');
 g.cylinder(1.25,10.0,-2.2,.84,1.8,'#a7b2af');
 g.box(1.2,10.93,-2.2,1.75,.10,1.75,'#cad2c7');
 // 四、五十年透天常見的屋頂鐵皮小增建；只占屋頂一角。
 g.box(1.1,9.45,2.15,3.6,1.05,3.6,'#7c8b85');
 g.roof(1.1,10.05,2.15,4.0,3.9,.55,'#718b82');
 for(const z of [.9,1.65,2.4,3.15])g.box(-1.0,9.78,z,.04,.28,.13,'#d1d7c9');
 return g.finish('coast-rural-townhouse');
}
function courtyard(){
 const g=new RuralMesh();
 g.box(0,.08,0,23,.16,34,'#ac9379');
 // Rear ancestral hall, with two low flanking wings enclosing an open court.
 g.box(6.7,2.15,0,7.2,4.3,27,'#bd8068');
 g.box(3.06,.85,0,.13,1.65,27.3,'#995b49'); // brick base course
 g.box(3.00,3.78,0,.12,.30,26.8,'#e8d7bb'); // white lime-wash band
 g.roof(6.7,4.33,0,7.5,28,1.55,'#a54e3f');
 for(const z of [-11,-7,-3,1,5,9])g.box(4.1,5.32,z,.05,.045,3.7,'#c87557');
 g.box(.3,1.86,-13.25,15.0,3.72,6.4,'#be876c');
 g.box(.3,1.86,13.25,15.0,3.72,6.4,'#be876c');
 g.roof(.3,3.75,-13.25,6.7,15.2,1.10,'#a54e3f','z');
 g.roof(.3,3.75,13.25,6.7,15.2,1.10,'#a54e3f','z');
 // Low brick enclosure facing the passing car; leave a true gate opening.
 for(const z of [-10.0,10.0]){
  g.box(-10.1,1.36,z,.54,2.72,13.8,'#aa6c58');
  g.box(-10.2,2.77,z,.75,.22,14.2,'#db9a7d');
  for(const offset of [-4,0,4])g.box(-10.45,1.66,z+offset,.065,.58,.70,'#e3b69a');
 }
 // Gate house and terracotta roof communicate Taiwanese sanheyuan/siheyuan.
 g.box(-9.9,3.38,0,3.35,1.05,6.6,'#b5795f');
 g.roof(-9.9,3.98,0,4.1,8.2,1.52,'#a54e3f');
 g.box(-11.1,1.16,0,.14,2.32,3.9,'#633d36');
 // 紅門對聯用單色面片就足以讓車速下的視線辨識台灣合院。
 for(const z of [-2.25,2.25]){
  g.box(-11.24,1.56,z,.09,2.35,.28,'#a92928');
  g.box(-11.30,1.55,z,.095,1.87,.09,'#d9af60');
 }
 g.box(-11.33,2.64,0,.12,.27,4.60,'#d7ad61');
 for(const z of [-3.1,3.1]){
  g.box(-11.25,2.4,z,.12,.78,.65,'#d6a659');
  g.box(-11.32,2.10,z,.18,.22,.70,'#d6a659');
 }
 // Courtyard floor remains lower than the surrounding tiled wings.
 g.box(-1.5,.18,0,10,.14,15,'#c2a78b');
 g.box(2.9,1.22,0,.12,2.45,2.1,'#724e43');
 for(const z of [-9,-5.5,5.5,9]){
  windowFront(g,2.97,2.40,z,1.1);
  for(const offset of [-.27,.27])g.box(2.88,2.4,z+offset,.055,1.28,.055,'#6c6b62');
 }
 for(const z of [-7.5,7.5])g.box(-4.0,.55,z,2.7,.8,1.6,'#739062');
 g.box(-2.25,.26,1.0,2.5,.18,4,'#bea38a'); // simple courtyard stone bench
 return g.finish('coast-rural-courtyard');
}
/** Called only for the relevant streamed scenery chunk. */
export function buildCoastRuralHouse(kind:RuralHouseKind){
 return kind==='courtyard'?courtyard():kind==='townhouse'?townhouse():farmhouse();
}

/** Ribbon follows the same terrain cut as the road Worker. A single opaque
 * vertex-colored mesh represents dark water, warm glints and two bank stones.
 * This stays in the existing Worker-scene / instancing pipeline. */
export function buildCoastRuralCreek(sample:Sample){
 const g=new RuralMesh();
 const point=(d:number,x:number,raise=0):V=>{
  const frame=sample(d),v=frame.position.clone().addScaledVector(frame.right,x);
  v.y=coastBeachHeight(x,frame.position.y,frame.right.y,d)+raise;
  return [v.x,v.y,v.z];
 };
 const count=Math.ceil((RURAL_CREEK.end-RURAL_CREEK.start)/3.5);
 for(let i=0;i<count;i++){
  const d0=RURAL_CREEK.start+i*(RURAL_CREEK.end-RURAL_CREEK.start)/count;
  const d1=RURAL_CREEK.start+(i+1)*(RURAL_CREEK.end-RURAL_CREEK.start)/count;
  const shade=i%3===0?'#427d82':'#38686f';
  g.quad(point(d0,23,.09),point(d0,29,.09),point(d1,29,.09),point(d1,23,.09),shade,true);
  // Thin warm reflections travel with the water's curve, not across the road.
  if(i%4===0)g.quad(point(d0,24.2,.105),point(d0,24.55,.105),
   point(d1,24.55,.105),point(d1,24.2,.105),'#b89474',true);
  for(const [a,b] of [[19.8,21.2],[31.5,33]] as const){
   g.quad(point(d0,a,.12),point(d0,b,.12),point(d1,b,.12),point(d1,a,.12),'#898578',true);
  }
 }
 return g.finish('coast-rural-irrigation-canal');
}

/** Existing vertex-colour building vocabulary, assembled once per use in the scenery worker.
 * Local -X is the street face. Foundations enter the apron rather than floating over its edge. */
export function inlandFrontage(kind:InlandUse){
 const g=new RuralMesh();
 const teal='#597d7c',timber='#936e4e',masonry='#b9ae93',shadow='#564e47',brick='#ad765d';
 const box=(x:number,y:number,z:number,w:number,h:number,l:number,c:string)=>g.box(x,y,z,w,h,l,c);
 if(kind==='trellis'){
  for(const x of [-2.5,2.5])for(const z of [-6,0,6])box(x,.95,z,.19,2.65,.21,timber);
  for(const x of [-2.5,0,2.5])box(x,2.24,0,.20,.16,13,timber);
  for(const z of [-5.7,-2.3,1.8,5.6]){
   box(0,2.28,z,5.5,.15,.19,timber);box(.4,2.48,z,4.5,.32,1.8,'#6e8055');
  }
 }else if(kind==='pump'){
  box(1,-.08,0,4.8,.63,6.4,masonry);box(1.2,1.3,.4,3.85,2.55,3.7,'#c7b795');
  box(-.78,1.04,.55,.12,1.97,1.15,teal);g.roof(1.2,2.65,.4,4.1,4.3,.72,'#9b6551');
  g.cylinder(1.9,3.95,1.04,.63,1.3,'#8f9b97');box(-1.84,.36,-1.7,2.1,.34,.39,teal);
  for(const z of [-3.8,-1.8])box(-2.2,.34,z,.35,1.02,.36,masonry);
 }else if(kind==='nets'){
  for(const x of [-1.5,1.8])for(const z of [-6,0,6])box(x,1.47,z,.20,3.58,.21,shadow);
  for(const x of [-1.5,1.8])box(x,3.05,0,.16,.19,12.6,timber);
  for(const [a,b,h] of [[-5.9,-2.7,1.15],[-2.5,-.3,.6],[.3,2.3,1.28],[2.5,5.8,.65]]){
   g.quad([-1.5,3.02,a],[-1.5,3.02,b],[-1.13,h+.24,b],[-1.03,h,a],b>0?'#657d78':'#596e77',true);
  }
  for(const z of [-4.8,-3.05,2.7]){box(-3,.36,z,1.12,.78,1.5,teal);box(-3,.73,z,1.19,.14,1.57,'#a1b2a0');}
 }else if(kind==='shelter'){
  for(const z of [-3.8,3.8])for(const x of [-1.4,1.5])box(x,1.38,z,.17,3.22,.17,teal);
  g.roof(0,2.97,0,3.55,8.5,.39,teal);box(1.5,1.35,.2,.17,1.9,6.5,masonry);
  box(.75,.54,.3,.8,.23,5.5,timber);for(const z of [-1.6,2])box(.75,.21,z,.54,.55,.4,shadow);
 }else if(kind==='packing'){
  box(1.5,1.9,0,4.7,4.1,9.3,masonry);g.roof(.3,4.06,0,7.6,10.2,.88,teal);
  box(-.89,1.53,-.6,.12,2.92,6.4,shadow);for(const z of [-4.5,4.5])box(-3.3,1.93,z,.22,4.4,.23,timber);
  for(const [z,h] of [[-2.6,1.05],[-.5,.62],[2.1,.82]]){box(-2.37,h/2,z,1.36,h,1.65,'#b98c57');box(-2.37,h*.74,z,1.39,.11,1.69,'#776345');}
 }else{
  for(const z of [-5.2,3.9]){box(-1,.47,z,.5,1.17,5.2,brick);box(-1,1.06,z,.63,.14,5.3,masonry);}
  for(const z of [-2.62,1.28]){box(-1,1.02,z,.71,2.37,.78,brick);box(-1,2.24,z,.9,.18,.99,masonry);}
  box(.9,.1,-.7,4.3,.37,3.3,masonry);box(2,1,3,.7,.97,2.2,timber);
 }
 return g.finish('coast-inland-'+kind);
}

/** Each cluster is a single vertex-colour mesh in the existing scenery worker. The thick
 * plinths enter the grade; local -X carries the deep eaves and inhabited openings. */
export function landwardBlock(kind:InlandBlock,stagedBoat=false){
 const g=new RuralMesh(),lime='#e2d3ad',brick='#ac6d52',blue='#536d76',roof='#597b78',dark='#424e51',wood='#977558',sun='#edbe7c';
 const box=(x:number,y:number,z:number,w:number,h:number,l:number,c:string)=>g.box(x,y,z,w,h,l,c);
 const plinth=(w:number,l:number)=>box(0,-1.40,0,w,3.35,l,'#9c917b');
 const shed=(x:number,z:number,w:number,l:number,h:number,pitch:number,c:string)=>{
  box(x,h/2,z,w,h,l,c);g.roof(x,h,z,w+.6,l+.8,pitch,roof);
  for(const f of [-.29,0,.29])box(x-w/2-.08,h*.42,z+l*f,.17,h*.74,l*.18,dark);
 };
 if(kind==='rice'){
  plinth(15,33);shed(0,6,10.5,19,6.1,2,brick);
  for(const [z,h] of [[-12,14.2],[-4.7,11.8]]){
   g.cylinder(.4,h/2,z,3.4,h,'#b1afa0');for(const y of [.25,.53,.81])g.cylinder(.4,h*y,z,3.47,.18,'#697777');
   g.roof(.4,h,z,6.8,6.9,1.65,blue);box(-3.04,h*.48,z,.25,h*.89,.34,dark);
  }
  box(4.3,9.2,-8.5,2.9,18.4,2.8,lime);g.roof(4.3,18.4,-8.5,3.7,3.5,1.05,blue);
  box(.5,11.5,-8,3.9,.62,9.3,blue);box(-5,4.5,6,4.6,.36,20,roof);
 }else if(kind==='glasshouse'){
  plinth(17,35);
  for(const x of [-3.9,3.9]){
   box(x,1.46,0,7.5,2.92,33,'#739790');
   g.roof(x,2.95,0,7.5,33,2,'#b9c9b0');
   // Opaque pearl-green film with visible bays, ridge cap and alternating
   // open vent panels. No blended material or extra worker draw.
   for(let z=-14;z<=14;z+=4){
    box(x-3.79,1.81,z,0.17,1.89,3.66,z%8===2?'#799789':'#9eb2a0');
    box(x-3.90,1.67,z-2,.13,2.62,.14,lime);
    box(x-3.90,2.78,z,.12,.13,3.95,lime);
    g.quad([x-3.78,3.00,z-1.9],[x-3.78,3.00,z+1.9],[x-.28,4.87,z+1.87],[x-.28,4.87,z-1.87],
     z%8===2?'#a2b9ae':'#cbd4bb',true);
    g.quad([x-3.83,3.00,z-2],[x-3.83,3.01,z-1.86],[x,5.01,z-1.86],[x,5.0,z-2],lime,true);
   }
   box(x,4.98,0,.24,.12,33.16,lime);
   box(x-3.82,.46,0,.21,.46,33,wood);
   box(x,1.68,-16.55,2.14,2.63,.15,'#546d64');
   box(x,2.98,-16.62,2.39,.18,.19,lime);
  }
  box(-7.82,.67,0,.24,1.33,33,brick);box(0,6,8,.31,12,.34,blue);box(0,11.92,8,2.6,.15,.38,blue);
 }else if(kind==='netdry'){
  plinth(15,34);
  shed(3,4.8,7,18,4.7,1.5,'#baa687');
  // Net-loft drying frames with stepped top cables and scalloped, lifted hems.
  for(const z of [-15,-8,0,8,15]){
   box(-4,5.9,z,.47,11.8,.50,wood);box(-.6,10.6,z,7,.28,.32,wood);
   box(2.4,4.9,z,.32,9.8,.32,blue);
  }
  for(const [z1,z2,h] of [[-15,-8,3.8],[-8,0,2],[0,8,4.5]]){
   // Deliberate open weave reads as a hanging fishing net rather than
   // a painted sheet. Broader bands survive the chase view and mip-free mesh.
   const point=(u:number,v:number):V=>{
    const wave=Math.sin(Math.PI*u),top=10.54-.55*wave,bottom=h+2.14*(1-wave);
    return [-3.83+(.5+.24*Math.sin(u*Math.PI*3))*v,THREE.MathUtils.lerp(top,bottom,v),THREE.MathUtils.lerp(z1,z2,u)];
   };
   const strip=(a:number,b:number,c:number,d:number,tint:string)=>g.quad(point(a,c),point(b,c),point(b,d),point(a,d),tint,true);
   for(let col=0;col<9;col++){
    const a=col/9,b=(col+.26)/9;
    strip(a,b,.015,.985,col%2===0?'#556f67':'#8e9b78');
    for(const v of [.02,.25,.48,.71,.94])strip(a,(col+1)/9,v,v+.038,'#788974');
   }
   for(const x of [-3.75,2.35])box(x,10.45,(z1+z2)/2,.12,.12,z2-z1,blue);
  }
  for(const z of [-13,-6,2]){box(-2.2,.89,z,2.8,1.55,2.1,blue);box(-2.2,1.64,z,2.9,.21,2.23,'#aeb8a7');}
 }else if(kind==='boatworks'){
  plinth(17,34);
  const cladding=stagedBoat?'#838e81':'#9a8e76',beam=stagedBoat?'#536d76':'#5e6458',
   steel=stagedBoat?'#95aaa3':'#ab9d7e',door=stagedBoat?'#466a67':'#665c48';
  box(6.7,4.8,0,2,9.6,33,cladding);
  box(6.62,.66,0,2.05,1.3,33,'#888477');
  for(const z of [-14,-5,5,14]){
   for(const x of [-6.8,6.6]){box(x,5.1,z,.59,10.2,.6,beam);box(x,.42,z,.82,.84,.86,'#999180');}
   box(0,9.65,z,14,.58,.52,beam);
   for(const side of [-1,1]){
    const x=side*6.77;
    g.quad([x,8.05,z],[x,8.65,z],[x,9.61,z+.89],[x,9.61,z+.31],steel,true);
    g.quad([x,8.05,z],[x,8.65,z],[x,9.61,z-.89],[x,9.61,z-.31],steel,true);
   }
  }
  for(const side of [-1,1]){
   box(side*7.56,9.84,0,.24,.43,33.08,steel);
   box(0,9.48,side*16.43,13.93,.64,.23,beam);
   g.quad([-6.93,9.92,side*16.53],[6.93,9.92,side*16.53],[.10,12.18,side*16.53],[-.10,12.18,side*16.53],cladding,true);
   box(0,10.25,side*16.57,3.22,.50,.14,door);
  }
  g.roof(0,9.9,0,15.6,33,2.6,roof);
  for(const z of [-10.6,0,9.5]){
   box(5.64,6.02,z,.12,1.12,3.19,steel);
   box(5.56,6.02,z,.04,.79,2.82,door);
  }
  // Share the production hull source while keeping the two dry-dock boats
  // distinct. No extra materials or draw calls in the worker geometry.
  const fleet=fishingBoatSource(stagedBoat?{hull:'#599b98',trim:'#e0b276'}:{hull:'#92564b',trim:'#e5d8bb'});
  const shift=new THREE.Matrix4().makeTranslation(stagedBoat?-1.6:-.98,1.28,stagedBoat?.65:-.48);
  const fit=new THREE.Matrix4().makeScale(stagedBoat?1.24:1.05,stagedBoat?1.13:1.07,stagedBoat?1.66:1.48);
  const yaw=new THREE.Matrix4().makeRotationY(stagedBoat?.14:-.17);
  const transform=shift.multiply(yaw).multiply(fit);
  for(const child of fleet.children){
   if(child instanceof THREE.Mesh&&child.material instanceof THREE.MeshStandardMaterial){
    g.append(child.geometry,transform,child.material.color);
    child.geometry.dispose();child.material.dispose();
   }
  }
  for(const z of [-5.6,3.9]){
   box(-1.6,.63,z,6.6,.67,.55,wood);
   for(const x of [-3.6,.4])box(x,1.13,z,.63,.5,.79,wood);
  }
  for(const z of [-9.5,8.7,11.2]){box(4.4,.62,z,1.4,1.24,1.68,door);box(4.4,1.23,z,1.47,.14,1.75,steel);}
 }else if(kind==='kiln'){
  plinth(14,31);shed(1.2,1.5,10.2,24,5.5,2.65,brick);
  g.cylinder(4.1,6.7,-11,1.27,13.4,brick);g.cylinder(4.1,14.5,-11,.85,2.6,'#926a55');
  box(-5.6,4.2,2.4,3.35,.39,21.6,wood);for(const z of [-6,3,11])box(-6.8,1.9,z,.23,4.6,.28,dark);
 }else{
  const hotel=kind==='loft',height=hotel?9.2:6.35;
  plinth(15,34);box(1,height/2,2,10.2,height,24,hotel?lime:'#ccb499');
  box(3.7,height*.36,-11,7,height*.72,8,hotel?'#9fa9a1':brick);
  if(hotel){box(2.2,height+1.5,-2,6.7,3,11.9,lime);box(1.6,height+3.1,-2,9,.32,13,blue);}
  else g.roof(1,height,2,11.4,24,2.1,'#ab624d');
  // A driver first sees the gable end at an oblique angle. Give it galleries
  // and landings too, so it reads as a residence before the full frontage passes.
  for(const end of [-1,1]){
   const face=2+end*12;
   for(const y of (hotel?[1.8,4.65,7.55]:[1.8,4.65])){
    for(const x of [-1.75,1.5,4.4]){
     box(x,y,face+end*.07,1.54,1.31,.16,blue);
     box(x,y+.76,face+end*.28,1.83,.13,.58,lime);
    }
    box(-1.75,y-.67,face+end*.65,2.66,.20,1.48,lime);
    box(-1.75,y-.32,face+end*1.29,2.65,.59,.13,'#8e9385');
   }
  }
  for(const z of [-7,-1.5,4.4,10]){
   box(-4.12,1.68,z,.12,2.85,3.65,dark);
   for(const y of (hotel?[4.65,7.55]:[4.7])){box(-4.15,y,z,.14,1.68,3.45,blue);box(-5.2,y-.83,z,2.43,.25,4.22,lime);box(-6.3,y-.37,z,.18,.77,4.19,hotel?'#8b9b94':'#b08b6e');}
   box(-6.3,1.7,z+1.98,.32,3.45,.37,wood);
  }
  box(-5.2,3.4,2,3.55,.40,25.2,'#9d775c');
 }
 return g.finish('coast-parcel-'+kind);
}
