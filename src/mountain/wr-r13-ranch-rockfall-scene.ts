import {h3GroundProbe} from './wr-h3-ground-bake';
import {invalidateGroundIndex,loadGroundHeight} from './wr-load-ground-index';
import * as T from 'three';
import {warningTriangleGeometry} from '../breakdowns';
import {point,sample} from './canyon-road';
import {makeRanchRockfallTrack,RANCH_ROCKFALL_AT,RANCH_ROCKFALL_WARNING,ranchRockfallPose,type RanchRockfallState,type RanchRockfallTrack} from './wr-r13-ranch-rockfall';

type RanchPresentation={track:RanchRockfallTrack;draw:(state:RanchRockfallState,reduced:boolean)=>void};
const instances=new WeakMap<T.Object3D,RanchPresentation>();
export function ranchRockfallPresentation(world:T.Object3D){return instances.get(world);}

const RANCH_CUT_AT=RANCH_ROCKFALL_AT+1.25;
const RANCH_CUT_HALF=1.11;
// Open only the short, already damaged shoulder run where the boulder meets
// the steel. Posts and the driving boundary are untouched; both severed tips
// stay close to their original line and are bent visibly down/out of the lane.
function nickRanchRail(ranch:T.Object3D){
 const row=sample(RANCH_CUT_AT),sin=Math.sin(row.heading),cos=Math.cos(row.heading);
 const axial=(p:T.Vector3)=>(p.x-row.x)*-sin+(p.z-row.z)*cos;
 const lateral=(p:T.Vector3)=>(p.x-row.x)*-cos+(p.z-row.z)*-sin;
 const original=new T.Matrix4(),containing=new T.Matrix4();
 const replacements:{rail:T.InstancedMesh;pieces:{matrix:T.Matrix4;color:T.Color}[]}[]=[];
 ranch.traverse(rail=>{
  if(!(rail instanceof T.InstancedMesh)||rail.name!=='Alpine rail')return;
  const pieces:{matrix:T.Matrix4;color:T.Color}[]=[];
  rail.updateWorldMatrix(true,false);
  for(let i=0;i<rail.count;i++){
   rail.getMatrixAt(i,original);containing.multiplyMatrices(rail.matrixWorld,original);
   const wa=new T.Vector3(0,0,-.5).applyMatrix4(containing),wb=new T.Vector3(0,0,.5).applyMatrix4(containing);
   const sa=axial(wa),sb=axial(wb);
   if(Math.max(sa,sb)<-RANCH_CUT_HALF||Math.min(sa,sb)>RANCH_CUT_HALF||Math.abs(sb-sa)<.05)continue;
   if(Math.abs((lateral(wa)+lateral(wb))*.5-(row.rightHalf+.5))>1.1)continue;
   const tx=new T.Vector3().setFromMatrixColumn(original,0),ty=new T.Vector3().setFromMatrixColumn(original,1);
   const pos=(x:number)=>new T.Vector3(0,0,x-.5).applyMatrix4(original);
   const color=new T.Color(0xffffff);if(rail.instanceColor)rail.getColorAt(i,color);
   const sideA=sa<sb?-1:1;
   // Sort the opening in local beam coordinates, regardless of its heading.
   const ca=(-RANCH_CUT_HALF-sa)/(sb-sa),cb=(RANCH_CUT_HALF-sa)/(sb-sa);
   const lo=Math.max(0,Math.min(1,Math.min(ca,cb))),hi=Math.max(0,Math.min(1,Math.max(ca,cb)));
   const bend=Math.min(.32,.53/Math.abs(sb-sa));
   const emit=(start:number,end:number,bent:0|1|-1)=>{
    if(end-start<.001)return;
    const a=pos(start),b=pos(end);
    const tip=bent===1?b:a;
    if(bent){
     const width=tx.length();
     if(width)tip.addScaledVector(tx,-.13*sideA/width);
     tip.y-=bent===1?.27:.16;
    }
    const matrix=new T.Matrix4().makeBasis(tx,ty,new T.Vector3().subVectors(b,a)).setPosition(a.clone().lerp(b,.5));
    pieces.push({matrix,color});
   };
   if(lo>.004){const lip=Math.max(0,lo-bend);emit(0,lip,0);emit(lip,lo,1);}
   if(hi<.996){const lip=Math.min(1,hi+bend);emit(hi,lip,-1);emit(lip,1,0);}
   rail.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));
  }
  if(pieces.length){rail.instanceMatrix.needsUpdate=true;replacements.push({rail,pieces});}
 });
 for(const {rail,pieces} of replacements){
  const ends=new T.InstancedMesh(rail.geometry,rail.material,pieces.length);
  ends.name='R13 Ranch washout | bent steel ends';
  ends.castShadow=rail.castShadow;ends.receiveShadow=rail.receiveShadow;
  pieces.forEach(({matrix,color},i)=>{ends.setMatrixAt(i,matrix);ends.setColorAt(i,color);});
  ends.computeBoundingSphere();rail.add(ends);
 }
}
export function mountRanchRockfall(world:T.Object3D,parent:T.Group){
 const ranch=world.getObjectByName('Wild Ridge ranch'),cut=ranch?.getObjectByName('D2.1 cleavage 1328');
 const land=ranch?.getObjectByName('Terrain'),pavement=ranch?.getObjectByName('Pavement'),shoulders=ranch?.getObjectByName('Shoulders');
 if(!ranch||!(cut instanceof T.Mesh)||!(land instanceof T.Mesh)||!(pavement instanceof T.Mesh))throw Error('Missing Ranch rock or its support');
 const supports=[cut,land,pavement,...(shoulders instanceof T.Mesh?[shoulders]:[])];
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,100);
 const ground=(s:number,u:number)=>{
  const [x,y,z]=point(s,u);ray.ray.origin.set(x,y+66,z);
  const hit=ray.intersectObjects(supports,false)[0];
  if(!hit)throw Error('Missing surveyed rock support at '+s+'/'+u);
  return hit;
 };
 const q=import.meta.env.DEV&&import.meta.env.VITE_WR_A4_ROUTE==='1'?new URLSearchParams(location.search):null;
 const mode=q?.get('a4RanchGround'),fast=mode==='1'||mode==='verify',compare=mode==='verify';
 if(fast)invalidateGroundIndex(supports);
 let full=0,indexed=0,checked=0,maxDelta=0;
 const begin=performance.now();
 const rollGround=h3GroundProbe('ranchRoll',supports,100,ray=>ray.intersectObjects(supports,false)[0]?.point.y);
 const track=makeRanchRockfallTrack((s,u,start)=>{
  const [x,y,z]=point(s,u);ray.ray.origin.set(x,y+66,z);
  const baked=import.meta.env.PROD&&(import.meta.env.VITE_WR_H3_GROUND_CAPTURE==='1'||import.meta.env.VITE_WR_H3_GROUND_BAKE==='1');
  const height=!start?(baked?rollGround(ray):fast?loadGroundHeight(ray,supports):undefined):undefined;
  if(height!==undefined){indexed++;}
  if(height===undefined||start||compare){
   full++;
   const hit=ray.intersectObjects(supports,false)[0];
   if(!hit)throw Error('Missing surveyed rock support at '+s+'/'+u);
   if(start&&hit.object!==cut)throw Error('Ranch roll lost its surveyed uphill origin');
   if(height!==undefined){
    checked++;maxDelta=Math.max(maxDelta,Math.abs(height-hit.point.y));
    if(maxDelta>1e-6)throw Error('Indexed rock ground changed height at '+s+'/'+u);
   }
   return hit.point.y;
  }
  return height;
 });
 if(q?.get('startupdiag')==='1')console.info('WR_RANCH_GROUND '+JSON.stringify({mode:mode??'original',full,indexed,checked,maxDelta,ms:Math.round(performance.now()-begin),
  track:track.flatMap(row=>row.map(p=>[p.x,p.y,p.z,p.station,p.u]))}));
 if(track.some(line=>line[0].y-line[line.length-1].y<9))throw Error('Ranch roll does not descend from its source');
 nickRanchRail(ranch);
 const root=new T.Group();root.name='R13 Ranch rockfall | route-local test';
 // Reuse the decorative Ranch roll's existing slate geometry and material.
 const rockGeo=new T.IcosahedronGeometry(1,0);
 const rockMat=new T.MeshStandardMaterial({color:0xa8a18d,flatShading:true,roughness:1});
 const rock=new T.InstancedMesh(rockGeo,rockMat,3),dummy=new T.Object3D();
 rock.name='R13 Ranch | one lane stone, two flank fragments';rock.frustumCulled=false;root.add(rock);

 const size=32,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x-15.5)/15.5,v=(y-15.5)/15.5;
  const lobes=.65*Math.exp(-(u*u*3.5+v*v*4.5))+
   .25*Math.exp(-((u+.40)**2*18+(v+.10)**2*9))+
   .35*Math.exp(-((u-.40)**2*12+(v-.20)**2*16));
  const rim=Math.max(0,1-Math.hypot(u,v)**2);
  const i=(y*size+x)*4;
  data[i]=224;data[i+1]=187;data[i+2]=137;data[i+3]=Math.round(Math.min(1,lobes*1.48)*rim*255);
 }
 const dustMap=new T.DataTexture(data,size,size);dustMap.colorSpace=T.SRGBColorSpace;
 dustMap.magFilter=T.LinearFilter;dustMap.minFilter=T.LinearFilter;dustMap.needsUpdate=true;
 // Bake contact anchors from the same timed roll that players see. A low, short
 // ribbon reveals the descending stone, followed by two separate edge impacts.
 const crossing=(margin:number)=>{
  for(let a=1.35;a<2.67;a+=.01){
   const p=ranchRockfallPose(track,a),row=sample(p.station);
   if(p.u<=row.rightHalf+margin)return a;
  }
  return 2.67;
 };
 const shoulderAge=crossing(sample(RANCH_ROCKFALL_AT).shoulder+.32);
 const lipAge=crossing(.32);
 const puffs=[
  [.28,0,1.05,2.5,2.1],[.55,0,.96,3.2,1.95],[.82,0,.92,3.5,1.8],
  [1.10,0,.95,3.2,1.65],[1.36,0,.96,3.6,1.55],[1.65,0,1.09,3.7,1.36],
  [1.32,1,1.26,3.1,1.85],[2.07,2,1.17,3.5,1.45],
  [shoulderAge,0,.78,2.7,1.34],[lipAge,0,.71,2.35,1.05],
  [2.81,1,1.17,3.0,1.08],[3.12,2,1.00,2.9,.95],
 ] as const;
 const dust=puffs.map(([delay,chip,life,width,height],i)=>{
  const p=ranchRockfallPose(track,delay,chip),row=sample(p.station);
  const edge=i===8||i===9;
  const u=Math.max(p.u,row.rightHalf+(edge?.38:1.10));
  const d=new T.Sprite(new T.SpriteMaterial({
   map:dustMap,transparent:true,depthWrite:false,opacity:0,rotation:Math.sin(i*5.31)*.42,
  }));
  d.name='R13 Ranch contact dust '+i;root.add(d);
  return {d,delay,life,width,height,station:p.station,u,y:ground(p.station,u).point.y,edge};
 });
 const signGeo=warningTriangleGeometry(),red=new T.MeshBasicMaterial({color:'#ff321b',side:T.DoubleSide,toneMapped:false});
 for(const lead of [RANCH_ROCKFALL_WARNING,115,44]){
  const s=RANCH_ROCKFALL_AT-lead,row=sample(s),u=row.rightHalf+row.shoulder+.95;
  const pos=ground(s,u).point;
  const sign=new T.Mesh(signGeo,red);
  sign.name='R13 Ranch accident triangle '+lead;
  sign.position.copy(pos);sign.position.y+=.21;
  const [x,,z]=point(s-22,0);sign.lookAt(x,sign.position.y,z);
  root.add(sign);
 }
 let lastAge:number|null|undefined,lastReduced:boolean|undefined;
 function draw(state:RanchRockfallState,reduced:boolean){
  const age=state.age;
  if(age===lastAge&&reduced===lastReduced)return;
  lastAge=age;lastReduced=reduced;
  for(let i=0;i<3;i++){
   const p=ranchRockfallPose(track,age,i);
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.roll*.31,.4*i+p.roll*.07,p.roll*.63);
   if(i===0)dummy.scale.set(.91,.79,.84);else dummy.scale.set(.92-i*.1,.64-i*.07,.75-i*.07);
   dummy.updateMatrix();rock.setMatrixAt(i,dummy.matrix);
  }
  rock.instanceMatrix.needsUpdate=true;

  dust.forEach(({d,delay,life,width,height,station,u,y,edge},i)=>{
   const dt=(age??0)-delay,q=dt/life;
   d.visible=!reduced&&dt>0&&dt<life;
   if(!d.visible)return;
   // Trail expands uphill/outward behind the source and never advances onto the
   // center line. Edge puffs rise quickly on contact then fall away.
   const drift=edge?.40:.63;
   const [x,,z]=point(station+Math.sin(i*2.4)*dt*.70,u+dt*drift);
   const rise=edge?1.20*Math.sin(Math.PI*q):dt*.89;
   d.position.set(x,y+height*.29+rise,z);
   d.scale.set(width*(.80+q*.60),height*(.69+q*.46),1);
   d.material.opacity=(edge?.96:.82)*Math.min(1,dt*(edge?28:13))*(1-q)**.73;
  });
 }
 draw({age:null,contact:false},false);parent.add(root);
 instances.set(world,{track,draw});
}
