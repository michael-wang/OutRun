import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Frame} from './arcade/finish-supporters';
import {COAST_SEA_LEVEL,coastBeachHeight} from './scenery-cross-section';

/** A short, local seaside festival, built into one opaque batch. No road or
 * water geometry is added; the chairs and umbrellas use the active dry shore. */
export function coastFinishFestival(scene:THREE.Scene,finish:number,sample:(d:number)=>Frame){
 const box=new THREE.BoxGeometry(),pole=new THREE.CylinderGeometry(1,1,1,7),sail=new THREE.ConeGeometry(1,1,12);
 const parts:THREE.BufferGeometry[]=[],rgb=new THREE.Color();
 const frame=new THREE.Object3D();
 const ground=(d:number,x:number)=>{const f=sample(finish+d),p=f.position.clone().addScaledVector(f.right,x);
  p.y=Math.max(COAST_SEA_LEVEL+.09,coastBeachHeight(x,f.position.y,f.right.y,finish+d));return {p,yaw:Math.atan2(f.tangent.x,f.tangent.z)};};
 const piece=(g:THREE.BufferGeometry,d:number,x:number,y:number,w:number,h:number,l:number,tint:number,tilt=0,yaw=0)=>{
  const {p,yaw:along}=ground(d,x);frame.position.copy(p);frame.position.y+=y;
  frame.rotation.set(tilt,along+yaw,0);frame.scale.set(w,h,l);frame.updateMatrix();
  const mesh=g.clone().applyMatrix4(frame.matrix),colors=new Float32Array(mesh.getAttribute('position').count*3);
  rgb.setHex(tint);for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
  mesh.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(mesh);
 };
 const palette=[0xe67554,0x39a4a6,0xf4ce70,0xdbe8cc,0xe18390];
 for(const [i,[d,x]] of [[-5,-17],[3,-21.7],[11,-16.5],[19,-21.2],[28,-18],[36,-21.6],[45,-17.2],[52,-22]].entries()){
  const tint=palette[i%palette.length],size=1.06+i%3*.12;
  piece(pole,d,x,1.32,.056,2.64,.056,0xe8dbbd);
  piece(sail,d,x,2.49,size*1.62,.61,size*1.62,tint);
  piece(sail,d,x,2.615,size*.91,.40,size*.91,0xf1dfb9);
  for(const side of [-1,1]){
   piece(box,d+.8,x+side*.91,.19,.56,.10,.93,0x908470,0,side*.25);
   piece(box,d+.8,x+side*.91,.30,.54,.07,1.14,i%2?0xe3d8ba:0xe0ae69,-.31,side*.25);
  }
  if(i%2===1){
   piece(box,d+2.25,x,.06,1.20,.047,1.8,palette[(i+2)%palette.length],0,.33);
   piece(box,d+2.45,x-.49,.16,.29,.30,.39,0xf7ece3);
  }
 }
 // Painted rescue lookout and boards mark the swimming beach near the gate.
 for(const z of [-1,1])for(const side of [-1,1])piece(box,51+z*.62,-16+side*.70,1.19,.14,2.38,.15,0xe8d7b8);
 piece(box,51,-16,1.74,1.66,.16,1.64,0xd4533f);
 piece(box,51,-16,2.89,1.90,.13,1.84,0xe46c52);
 piece(box,50.95,-16,1.98,1.59,.50,.084,0xcd503b);
 for(const [d,x] of [[16,-22.3],[31,-22],[46,-22.1]]) {
  piece(box,d,x,.11,.53,.15,2.32,0xf4cf7d,0,.66);
  piece(box,d,x,.181,.22,.022,2.13,0xeb6754,0,.66);
 }
 // Short wayfinding flags back the queue; don't occupy the roadway or ditch.
 for(const d of [-9,11,26,43]){
  piece(pole,d,17.8,1.63,.055,3.26,.055,0xdddace);
  piece(box,d+.36,17.8,2.70,.035,1.03,.78,0xede0b4);
  piece(box,d+.36,17.8,2.81,.046,.14,.77,0x304a69);
 }
 // Temporary race tents on raised decks, with rice fields still visible behind.
 for(const [d,x,tint] of [[8,20.4,0xf0dbad],[36,20.1,0x307679]]){
  piece(box,d,x,.16,4.6,.3,5.0,0x716554);
  for(const dz of [-2.2,2.2])for(const dx of [-1.94,1.94])
   piece(pole,d+dz,x+dx,1.54,.072,2.46,.072,0xe8e6d7);
  piece(box,d,x,2.96,4.39,.12,5.04,tint);
  for(const side of [-1,1]){
   piece(box,d,x+side*2.19,2.77,.09,.38,5.08,tint);
  }
  piece(box,d-2.5,x,2.79,4.45,.34,.10,tint);
  piece(box,d-2.56,x,2.79,3.1,.105,.06,0xd45c44);
  piece(box,d+.72,x+.77,.89,1.44,.16,2.26,0xe9d3ac);
  for(const dz of [-.16,1.55])
   piece(box,d+dz,x+.77,.56,1.07,.65,.11,0x786454);
 }
 // The race leaves the beach gathering behind and stops beside a timber
 // sunset lookout. Hold one level across the slope so the deck is not wavy.
 const deckD=85,deckX=-23.1,deckY=ground(deckD,deckX).p.y+.95;
 const deck=(d:number,x:number,y:number,w:number,h:number,l:number,c:number)=>
  piece(box,d,x,deckY-ground(d,x).p.y+y,w,h,l,c);
 deck(deckD,deckX,-.15,7.6,.26,14.8,0x77553c);
 for(let i=0;i<24;i++)deck(deckD-7.07+i*.615,deckX,0,7.57,.06,.58,i%5===1?0xae805a:i%3===1?0x986b4b:0x9f7451);
 for(const d of [78.2,82.8,87.2,91.8]){
  for(const x of [-26.68,-19.58]){
   deck(d,x,-.52,.26,1.17,.26,0x584936);
   if(x<-26)deck(d,x,.55,.15,1.1,.15,0xc29a72);
  }
 }
 deck(deckD,-26.68,.99,.17,.11,14.45,0xc49a70);
 deck(deckD,-26.68,.53,.09,.08,14.45,0xa97d58);
 for(const d of [78.25,91.75]){
  deck(d,-24.16,.99,5.1,.11,.14,0xc49a70);
  deck(d,-19.05,.04,1.4,.17,1.04,0x8b694d);
 }
 for(const d of [81.4,88.6]){
  deck(d,-23.8,.41,.59,.11,2.25,0xbe946a);
  deck(d,-23.44,.68,.09,.36,2.25,0xa7764e);
  for(const dz of [-.83,.83])deck(d+dz,-23.8,.18,.47,.32,.11,0x71523a);
  // Warm post reflectors, kept below the horizon.
  deck(d,-26.68,1.11,.20,.14,.20,0xf5c779);
 }
 const geometry=mergeGeometries(parts)!;
 parts.forEach(p=>p.dispose());box.dispose();pole.dispose();sail.dispose();
 const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({vertexColors:true}));
 mesh.name='coast-finish-beach-festival';mesh.visible=false;scene.add(mesh);
 return (distance:number)=>{mesh.visible=distance>=finish-380&&distance<=finish+140;};
}

const bursts=[
 {at:119,x:-19,height:15,start:.62,color:0xffaa65,seed:3},
 {at:139,x: -5,height:19,start:1.03,color:0xffdfad,seed:7},
 {at:149,x:-22,height:24,start:1.56,color:0xffc76b,seed:13},
 {at:150,x:-36,height:18,start:2.28,color:0xff9d80,seed:17},
 {at:168,x:-11,height:23,start:2.63,color:0xb5e7df,seed:22},
 {at:179,x:-33,height:29,start:3.25,color:0xffdd87,seed:31},
] as const;
/** Honor reduced motion and keep the normal chase through the actual sprint. */
export function coastArrivalGlance(time:number,speed:number){
 return THREE.MathUtils.smoothstep(time,.8,3.0)*(1-THREE.MathUtils.smoothstep(speed,3,27));
}
const sparks=52;
export function coastFinishFireworks(scene:THREE.Scene,finish:number,sample:(d:number)=>Frame){
 const count=bursts.length*sparks,positions=new Float32Array(count*3),colors=new Float32Array(count*3);
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
 geo.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
 const mat=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,vertexColors:true,blending:THREE.AdditiveBlending,
  vertexShader:`varying vec3 vColor;
  void main(){vColor=color;vec4 p=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*p;gl_PointSize=clamp(500./max(1.,-p.z),2.4,8.0);}`,
  fragmentShader:`varying vec3 vColor;
  void main(){float radius=length(gl_PointCoord-.5)*2.;
   float bloom=pow(max(0.,1.-radius),1.6);gl_FragColor=vec4(vColor*(.72+.50*bloom),bloom);}`,
 });
 const mesh=new THREE.Points(geo,mat);mesh.name='coast-finish-fireworks';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 const shells=bursts.map(b=>{const f=sample(finish+b.at);
  const p=f.position.clone().addScaledVector(f.right,b.x);p.y+=b.height;
  return {...b,p,rgb:new THREE.Color(b.color)};
 });
 return (time:number)=>{
  mesh.visible=time>0&&time<5.9;if(!mesh.visible)return;
  let n=0;for(const b of shells) {
   const t=time-b.start;
   for(let i=0;i<sparks;i++){
    const angle=(i+b.seed)*2.399963,lat=Math.sqrt(Math.max(0,1-((i+.5)/sparks*2-1)**2));
    const scale=(7.2+3*Math.sin((i+b.seed)*14.79))*(1-Math.exp(-Math.max(0,t)*1.65));
    const flight=t<0&&t>-.43&&(i<5),active=t>=0&&t<2.43;
    const glint=.78+.22*Math.sin(39*t+i*3.13);
    const shade=active?Math.max(0,1-t/2.43)*glint*2.40:flight?.86:0;
    const y=flight?b.p.y-18*(-t+i*.014)**1.24:b.p.y+((i+.5)/sparks*2-1)*scale-t*t*1.33;
    positions[n]=b.p.x+(flight?0:Math.cos(angle)*lat*scale);
    positions[n+1]=y;positions[n+2]=b.p.z+(flight?0:Math.sin(angle)*lat*scale);
    colors[n++]=b.rgb.r*shade;colors[n++]=b.rgb.g*shade;colors[n++]=b.rgb.b*shade;
   }
  }
  geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true;
 };
}
