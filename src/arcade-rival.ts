import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TIRE_RADIUS,wheelRoll} from './wheels';
import {createWheelBrow} from './hero-body';
import {addRidgeCoachwork, ridgeRivals} from './arcade-rival-coachwork';
import type {BrakeLightController} from './car';

export const arcadeRivalPaints=[0x55dfef,0xffd34f] as const;
type P=readonly [number,number,number];
type BodyRing=readonly [z:number,half:number,belt:number,crown:number];
// Compact 1970s-style fastback. Road-relative chassis and wheel coordinates
// stay in the same envelope as the former rivals; this mesh is visual only.
const rings:readonly BodyRing[]=[
 [-2.37,.87,.61,.74],[-2.26,1.01,.76,.84],[-1.92,1.08,.84,.914],[-1.55,1.075,.86,.916],
 [-1.07,1.015,.82,.877],[-.41,1.006,.78,.855],[.37,1.032,.781,.864],
 [1.36,1.071,.79,.846],[1.94,1.052,.706,.79],[2.27,.94,.58,.68],[2.36,.86,.53,.61],
];
function meshOf(faces:readonly (readonly P[])[]){
 const points:number[]=[],indices:number[]=[];
 for(const face of faces){const n=points.length/3;for(const p of face)points.push(...p);
  for(let i=1;i<face.length-1;i++)indices.push(n,n+i,n+i+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setIndex(indices);g.computeVertexNormals();return g;
}
function shell(){
 // Looking along local +Z. The shoulder and rocker read flush with the wheels.
 const rows=rings.map(([z,w,b,t])=>[[-.82*w,.265,z],[-w,.48,z],[-.995*w,b,z],[-.74*w,t,z],
  [0,t+.022,z],[.74*w,t,z],[.995*w,b,z],[w,.48,z],[.82*w,.265,z]] as P[]);
 const faces:P[][]=[];
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<rows[i].length-1;j++)faces.push([rows[i][j],rows[i][j+1],rows[i+1][j+1],rows[i+1][j]]);
 faces.push([...rows[0]].reverse(),rows.at(-1)!);
 return meshOf(faces.map(f=>[...f].reverse()));
}
const box=(x:number,y:number,z:number,w:number,h:number,d:number)=>new T.BoxGeometry(w,h,d).translate(x,y,z);

/** A shared hardtop rival for Coast and City. No seat, driver, passenger,
 * skeleton, hair, transparent interior or player-car construction at any LOD. */
export function createArcadeRival(color:number,ridgeVariant?:number){
 const spec=ridgeVariant===undefined?undefined:ridgeRivals[ridgeVariant]; if(spec)color=spec.paint;
 const model=new T.Group();model.name=spec?.id??'arcade-rival-fastback';model.userData.bodyType=spec?.id??'hardtop-coupe';
  // A faint matching fill keeps liveries readable in sunset shadows without a glowing outline.
 const paint=new T.MeshStandardMaterial({color,roughness:.36,metalness:.19,emissive:color,emissiveIntensity:spec?.22:.10});
 const rubber=new T.MeshStandardMaterial({color:0x1d252b,roughness:.86});
 const alloy=new T.MeshStandardMaterial({color:0x9ca9af,roughness:.4,metalness:.63});
 const glass=new T.MeshStandardMaterial({color:0x273d4a,roughness:.28,metalness:.30,side:T.DoubleSide});
 const rear=new T.MeshStandardMaterial({color:0x7b2726,emissive:0xb83029,emissiveIntensity:.14,roughness:.39});
 const front=new T.MeshStandardMaterial({color:0xf2e5c6,emissive:0xe9cb92,emissiveIntensity:.68,roughness:.38});
 const put=(name:string,geometry:T.BufferGeometry,material:T.Material,parent:T.Group=model)=>{
  const child=new T.Mesh(geometry,material);child.name=name;child.castShadow=true;child.receiveShadow=true;parent.add(child);
 };
 function batch(name:string,parts:T.BufferGeometry[],material:T.Material){
  for(const geo of parts)if(geo.hasAttribute('uv'))geo.deleteAttribute('uv');
  const g=mergeGeometries(parts)!;for(const geo of parts)geo.dispose();
  put(name,g,material);
 }
 // The side windows meet the headers. Rear pillar and chamfered roof make the
 // silhouette unmistakably a fixed-roof coupe even at traffic distance.
 if(spec){addRidgeCoachwork(model,spec,paint,rubber,rear,front,glass,alloy);}else{
 const windshield=(side:number):P=>[side*.81,.875,.98];
 const header=(side:number):P=>[side*.647,1.360,.41];
 const shoulder=(side:number):P=>[side*.672,1.348,-.82];
 const tailGlass=(side:number):P=>[side*.726,.946,-1.48];
 const sill=(side:number):P=>[side*.895,.873,-1.40];
 const crownFront=(side:number):P=>[side*.575,1.433,.37];
 const crownRear=(side:number):P=>[side*.586,1.420,-.80];
 const roofSurfaces:P[][]=[
  [crownRear(-1),crownRear(1),crownFront(1),crownFront(-1)],
  [header(-1),crownFront(-1),crownFront(1),header(1)],
  [shoulder(1),crownRear(1),crownRear(-1),shoulder(-1)],
  [sill(-1),shoulder(-1),header(-1),windshield(-1)],
  [windshield(1),header(1),shoulder(1),sill(1)],
  [tailGlass(1),shoulder(1),sill(1)],[sill(-1),shoulder(-1),tailGlass(-1)],
 ];
 const bodyParts=[shell(),meshOf(roofSurfaces.map(f=>[...f].reverse()))];
 for(const side of [-1,1]){
  bodyParts.push(box(side*.976,1.002,.57,.24,.096,.18));
  for(const z of [-1.45,1.38])bodyParts.push(createWheelBrow(side).translate(0,TIRE_RADIUS,z));
 }
 bodyParts.push(box(0,.951,-2.06,1.74,.056,.12)); // rear ducktail
 batch('rival-fastback-body-and-roof',bodyParts,paint);
 const sideFront=(side:number):P=>[side*.836,.906,.808];
 const sideTop=(side:number):P=>[side*.682,1.327,.372];
 const sideBackTop=(side:number):P=>[side*.691,1.309,-.631];
 const sideBack=(side:number):P=>[side*.902,.908,-1.203];
 batch('rival-opaque-cabin-glass',[meshOf([
  [windshield(1),header(1),header(-1),windshield(-1)],
  [tailGlass(-1),shoulder(-1),shoulder(1),tailGlass(1)],
  // Slightly lift the inset side glass clear of the painted pillar panel.
  [sideFront(1),sideTop(1),sideBackTop(1),sideBack(1)],
  [sideBack(-1),sideBackTop(-1),sideTop(-1),sideFront(-1)],
 ])],glass);
 batch('rival-bumpers-and-grille',[
  box(0,.417,2.331,1.79,.116,.070),box(0,.56,2.357,1.09,.096,.047),
  box(0,.402,-2.36,1.75,.139,.07),box(0,.655,-2.36,1.69,.122,.055),
  box(0,.315,-2.26,1.35,.084,.33),
 ],rubber);
 batch('rival-brake-lamps',[-1,1].map(side=>box(side*.59,.663,-2.398,.462,.066,.034)),rear);
 batch('rival-head-lamps',[-1,1].map(side=>box(side*.63,.626,2.354,.37,.071,.036)),front);
 batch('rival-exhaust-and-plate',[
  box(-.65,.331,-2.404,.205,.076,.083),box(.65,.331,-2.404,.205,.076,.083),box(0,.572,-2.410,.34,.104,.020),
 ],alloy);

 }
 const tireR=spec?.tireR??TIRE_RADIUS, wheelProfile=tireR/TIRE_RADIUS;
 const tire=new T.CylinderGeometry(tireR,tireR,spec?.tireW??.26,16).rotateZ(Math.PI/2);
 const rim=new T.CylinderGeometry(.29,.29,(spec?.tireW??.26)+.012,12).rotateZ(Math.PI/2).scale(1,wheelProfile,wheelProfile);
 const hubParts:T.BufferGeometry[]=[new T.CylinderGeometry(.127,.127,.292,8).rotateZ(Math.PI/2)];
 for(const sign of [-1,1])for(let i=0;i<5;i++)hubParts.push(box(sign*.146,.177,0,.01,.145,.046).rotateX(i*Math.PI*2/5));
 const disk=mergeGeometries(hubParts)!.scale(1,wheelProfile,wheelProfile);for(const g of hubParts)g.dispose();
 const wheels:{pivot:T.Group;rotor:T.Group;steering:boolean}[]=[];
 for(const side of [-1,1])for(const z of spec?[-spec.axle,spec.axle]:[-1.45,1.38]){
  const pivot=new T.Group(),rotor=new T.Group();
  pivot.name=(z>0?'front':'rear')+'-wheel-'+side;pivot.position.set(side*(spec?.wheelX??1.055),tireR,z);
  pivot.add(rotor);model.add(pivot);
  put('rival-tire',tire,rubber,rotor);put('rival-rim',rim,alloy,rotor);put('rival-wheel-hub',disk,rubber,rotor);
  wheels.push({pivot,rotor,steering:z>0});
 }
 let braking=false,angle=0,steering=0;
 const brakeLights:BrakeLightController={
  set(active){if(braking!==active){braking=active;rear.emissiveIntensity=active?1:.14;}},
  reset(){braking=false;rear.emissiveIntensity=.14;},
  inspect:()=>({braking,emissiveIntensity:rear.emissiveIntensity}),
 };
 model.userData.brakeLights=brakeLights;
 model.userData.motion={
  advance(ds:number,steer:number,dt:number){
   angle=(spec?angle+ds/tireR:wheelRoll(angle,ds))%(2*Math.PI);
   steering+=(-T.MathUtils.clamp(steer,-1,1)*.3-steering)*(1-Math.exp(-Math.max(0,dt)/.07));
   for(const {pivot,rotor,steering:front} of wheels){rotor.rotation.x=angle;if(front)pivot.rotation.y=steering;}
  },
  reset(){angle=steering=0;for(const {pivot,rotor} of wheels)pivot.rotation.y=rotor.rotation.x=0;brakeLights.reset();},
  dispose(){}, // Scene disposal owns the GPU meshes; no occupant simulation.
 };
 return {model,paints:new Set([paint]),setPaint(hex:number){paint.color.setHex(hex);paint.emissive.setHex(hex);}};
}

/** The recognizable opponent roster shared by all three stages. */
export function createCompetitionRival(slot=0){return createArcadeRival(0,((slot%ridgeRivals.length)+ridgeRivals.length)%ridgeRivals.length);}

/** Capture both poses before attaching the nameplate or shared shadow caster.
 * Keep one opaque pass, including during a distant handoff. */
export function rivalBodyFade(model:T.Group,distant:T.Group|null){
 const materials=new Set<T.Material>();
 function collect(o:T.Object3D){
  if(o instanceof T.Mesh)materials.add(o.material);
 }
 model.traverse(collect);
 distant?.traverse(collect);
 for(const m of materials)m.alphaHash=true;
 let last=1;
 return (opacity:number)=>{
  if(opacity===last)return;
  for(const m of materials)m.opacity=opacity;
  last=opacity;
 };
}
