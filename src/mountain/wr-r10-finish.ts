import * as T from 'three';
import {FINISH,point} from './canyon-road';
import {pine} from './wr-r10-cp4-slope';
// @ts-ignore The shared civilian art library is JavaScript.
import {civilianCar} from '../city/civilian-cars.mjs';

// Metres relative to the finish. Positive across goes outward on the left.
export function mountFinishStop(world:T.Group,signal:AbortSignal,lookAhead=false){
 const gravel=world.getObjectByName('Finish River Turnout | Crest fan terrace gravel');
 if(!(gravel instanceof T.Mesh))throw Error('Finish turnout gravel missing');
 signal.throwIfAborted();
 const surface=gravel;
 surface.updateWorldMatrix(true,false);
 const group=new T.Group();group.name=lookAhead?'R11 | finish overlook ahead':'R10 | finish overlook';
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,4);
 function foot(s:number,d:number){
  const [x,y,z]=point(FINISH+s,-d);
  ray.ray.origin.set(x,y+2,z);
  const h=ray.intersectObject(surface,false)[0];
  if(!h)throw Error('Finish stop off gravel at '+s+','+d);
  return h.point;
 }
 function frame(s:number,d:number,yaw=0){
  const origin=foot(s,d);
  const x=foot(s,d+.1).sub(foot(s,d-.1)).normalize();
  const z=foot(s+.1,d).sub(foot(s-.1,d)).normalize();
  const y=z.clone().cross(x).normalize();z.crossVectors(x,y);
  return new T.Matrix4().makeBasis(x,y,z).setPosition(origin).multiply(new T.Matrix4().makeRotationY(yaw));
 }
 function release(){
  group.removeFromParent();
  const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),maps=new Set<T.Texture>();
  group.traverse(o=>{if(o instanceof T.Mesh){
   geometries.add(o.geometry);
   for(const m of [o.material].flat()){materials.add(m);if(o.name!=='Result lookout crown fringe'&&'map' in m&&m.map instanceof T.Texture)maps.add(m.map);}
   if(o instanceof T.InstancedMesh)o.dispose();
  }});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());maps.forEach(t=>t.dispose());
 }
 try{
  const parts:{matrix:T.Matrix4;color:number}[]=[];
  function block(base:T.Matrix4,x:number,y:number,z:number,w:number,h:number,l:number,color:number,tilt=0){
   const local=new T.Matrix4().makeRotationZ(tilt).scale(new T.Vector3(w,h,l)).setPosition(x,y,z);
   parts.push({matrix:base.clone().multiply(local),color});
  }
  const timber=0x705138,edge=0xba9565,iron=0x485051;
  // A one-way angled row; the centre bay has the same wheel stop and no car.
  for(const [s,kind,color] of (lookAhead?[[63.8,'saloon',0x9db4a6],[68.6,'hatch',0xc5b16f],[73.5,'',0]] as const:[[-73.5,'hatch',0xb5c5b5],[-69.66,'',0],[-65.81,'saloon',0xb45739]] as const)){
   const base=frame(s,13.9,lookAhead?1.05:.61);
   if(lookAhead)for(const x of [-1.38,1.38])block(base,x,.009,0,.09,.018,4.12,0xc2b997);
   block(base,0,.083,1.87,1.66,.166,.24,0xa09a80);
   if(!kind)continue;
   const car=civilianCar(kind,color);car.applyMatrix4(base);group.add(car);
  }

  // Paired path edges follow the terrace triangles. A wider landing touches
  // the open end of the counter; the two outer pockets overlook the valley.
  const edges=lookAhead?[[56,15.82,16.78],[66,15.65,16.77],[72,15.54,16.79],[75,14.84,16.81],[77,15.37,16.81],[80.5,15.50,16.71],[84.1,15.86,16.54]]:[
   [-69.66,15.94,16.86],[-62.6,15.94,16.86],[-55,15.52,16.69],[-41,15.47,16.75],
   [-38.2,14.74,16.70],[-37.1,12.85,16.70],[-36.45,12.88,16.70],[-35.55,15.35,16.73],
   [-23,15.44,16.70],[-19.5,14.54,16.72],[-14,14.55,16.74],[-11,15.42,16.72],
   [-2,15.49,16.67],[.4,14.53,16.72],[5.2,14.48,16.75],[6.3,15.31,16.48],
  ];
  const vertices:number[]=[],indices:number[]=[];
  for(let i=0;i<edges.length;i++){
   const [s,inner,outer]=edges[i],prev=edges[Math.max(0,i-1)];
   const steps=Math.max(1,Math.ceil((s-prev[0])/.9));
   for(let j=1;j<=steps;j++){
    const t=j/steps,at=T.MathUtils.lerp(prev[0],s,t),n=vertices.length/3;
    for(const d of [T.MathUtils.lerp(prev[1],inner,t),T.MathUtils.lerp(prev[2],outer,t)]){
     const v=foot(at,d);vertices.push(v.x,v.y+.009,v.z);
    }
    if(n)indices.push(n-2,n,n-1,n-1,n,n+1);
   }
  }
  const path=new T.BufferGeometry();path.setAttribute('position',new T.Float32BufferAttribute(vertices,3));path.setIndex(indices);path.computeVertexNormals();
  const tread=new T.Mesh(path,new T.MeshStandardMaterial({color:0x9a8d71,roughness:1,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1}));
  tread.name='Compacted walking gravel';group.add(tread);

  // An open timber counter, a dark standing-seam roof and two hot-water urns.
  const hut=frame(lookAhead?79:-33.8,13.75,lookAhead?-.18:0);
  for(const x of [-.96,.96])for(const z of [-1.68,1.68])
   block(hut,x,1.10+.07*x,z,.12,2.24+.14*x,.12,timber);
  block(hut,0,2.30,0,2.72,.15,4.26,0x476261,.075);
  for(const z of [-1.98,-.98,.05,1.06,1.98])
   block(hut,0,2.39,z,2.69,.035,.045,0x687b75,.075);
  block(hut,0,2.17,-2.06,2.66,.14,.08,edge,.075);
  // A small enamel cup on the approach gable identifies the counter at speed.
  block(hut,-.70,1.83,-2.065,.91,.61,.065,0x934a32);
  const enamel=0xf1dfaa;
  block(hut,-.75,1.80,-2.106,.34,.18,.024,enamel);
  block(hut,-.53,1.82,-2.106,.13,.045,.024,enamel);
  block(hut,-.48,1.77,-2.106,.04,.10,.024,enamel);
  block(hut,-.53,1.73,-2.106,.13,.04,.024,enamel);
  block(hut,-.78,1.98,-2.106,.038,.11,.024,enamel,-.22);
  block(hut,0,.56,1.67,2,.91,.09,timber);
  block(hut,.94,.58,.58,.10,1.02,2.12,timber);
  block(hut,0,.49,-1.55,1.96,.92,.66,0x947145);
  block(hut,0,.99,-1.55,2.17,.10,.83,edge);
  for(const x of [-.59,.03]){
   block(hut,x,1.29,-1.55,.35,.50,.31,0x9bada6);
   block(hut,x,1.56,-1.55,.38,.06,.34,iron);
   block(hut,x,1.17,-1.75,.07,.11,.10,iron);
  }
  block(hut,.60,1.13,-1.5,.22,.18,.24,0xe0c99e);

  // A seat and a standing rest face outward. The race-side fence stays clear.
  const seat=frame(lookAhead?83:-16.8,15.93);
  for(const z of [-1.02,1.02])block(seat,0,.22,z,.43,.44,.16,timber);
  block(seat,0,.47,0,.55,.10,2.55,edge);
  for(const z of [-1.0,1.0])block(seat,-.23,.66,z,.08,.53,.10,timber);
  block(seat,-.23,.86,0,.09,.19,2.53,timber);
  const rest=frame(lookAhead?62:2.9,16.34);
  for(const z of [-1.18,1.18])block(rest,0,.46,z,.13,.95,.14,timber);
  block(rest,0,.94,0,.25,.11,2.67,edge);
  // One foreground pocket stays in the stopped-results camera. Place the
  // rest at the edge, behind the terrace visitors and facing the dawn valley.
  const sunrise=frame(lookAhead?84:58.4,16.27);
  for(const z of [-1.55,1.55])block(sunrise,0,.47,z,.11,1.,.12,timber);
  block(sunrise,.02,.97,0,.31,.11,3.40,edge);
  block(sunrise,.04,1.10,.82,.17,.17,.17,0xb56d42);
  block(sunrise,.04,1.206,.82,.13,.060,.13,iron);
  block(sunrise,.04,1.04,1.15,.14,.085,.13,enamel);
  if(lookAhead){
   // A striped textile awning and warm counter edge read from the road.
   for(let i=0;i<7;i++){
    const tint=i%2===0?0xbb633d:0xe7c995;
    block(hut,-1.46,1.99,-1.62+i*.54,.73,.07,.53,tint,.13);
    block(hut,-1.79,1.92,-1.62+i*.54,.068,.16,.53,tint);
   }
   block(hut,-.02,1.47,-1.11,.045,.78,.045,0x754c34);
   block(hut,-.02,1.28,-.68,.055,.32,.79,0xc7a16d);
   block(hut,.54,1.08,-1.26,.18,.17,.21,0x764e38);
  }
  if(lookAhead){
   const lookout=frame(84.1,16.62,-.28);
   for(const z of [-1.65,-.57,.57,1.65])block(lookout,0,.49,z,.14,1.03,.14,timber);
   for(const y of [.57,1.04])block(lookout,0,y,0,.13,.10,3.58,edge);
   const g=pine(true),mat=new T.MeshLambertMaterial({vertexColors:true});
   const row=[[53.4,16.39,6.4],[55.8,16.08,6.1],[58.1,16.59,7.1],
              [84.0,16.57,3.45],[84.5,16.08,2.75],[85.0,16.40,3.8]] as const;
   const grove=new T.InstancedMesh(g,mat,row.length);
   const foliage=world.getObjectByName('AP06 | wind-shaped ridge conifer foliage');
   const sprays=foliage instanceof T.InstancedMesh?new T.InstancedMesh(foliage.geometry,foliage.material,row.length):null;
   const hue=new T.Color();
   row.forEach(([s,d,h],i)=>{
    const f=frame(s,d,.57+i*2.31).scale(new T.Vector3(.82*h,h,.86*h));
    grove.setMatrixAt(i,f);grove.setColorAt(i,hue.setRGB(.88+.025*i,1,.84+.025*i));
    if(sprays){sprays.setMatrixAt(i,f);sprays.setColorAt(i,hue.setRGB(.76+.03*i,.92,.77+.035*i));}
   });
   grove.name='Result lookout canopy | two rooted groups';
   grove.computeBoundingSphere();group.add(grove);
   if(sprays){
    // Keep abort cleanup from disposing the resident production material.
    sprays.geometry=foliage instanceof T.InstancedMesh?foliage.geometry.clone():sprays.geometry;
    sprays.material=(sprays.material as T.Material).clone();
    sprays.name='Result lookout crown fringe';sprays.computeBoundingSphere();group.add(sprays);
   }
  }
  const fittings=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.87}),parts.length);
  const c=new T.Color();parts.forEach(({matrix,color},i)=>{fittings.setMatrixAt(i,matrix);fittings.setColorAt(i,c.setHex(color));});
  fittings.name='Wheel stops, tea counter and overlook furniture';fittings.computeBoundingSphere();group.add(fittings);
  signal.throwIfAborted();world.add(group);signal.addEventListener('abort',release,{once:true});
 }catch(e){release();throw e;}
}
