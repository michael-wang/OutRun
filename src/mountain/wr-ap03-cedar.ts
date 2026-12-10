import {wildRidgeLocalQuery} from './wr-local-query';
import {h3GroundProbe} from './wr-h3-ground-bake';
import * as T from 'three';
import {halfForSide,integration,point,sample,stationAtZ} from './canyon-road';
import {cedarWildlifeZ} from './wild-ridge-habitat';

const bands=[
 {from:764,to:891,reach:23,plants:75,rocks:20},
 {from:908,to:1058,reach:29,plants:83,rocks:32},
] as const;
const frac=(v:number)=>v-Math.floor(v);
const rnd=(i:number,k:number)=>frac(Math.sin(i*12.9898+k*78.233)*43758.5453);
type Data={p:number[],c:number[]};
const color=(z:number,n:number)=>new T.Color(z).multiplyScalar(n);
function tri(d:Data,c:T.Color,a:T.Vector3,b:T.Vector3,e:T.Vector3,alpha?:readonly [number,number,number]){
 for(const [i,v] of [a,b,e].entries()){
  d.p.push(v.x,v.y,v.z);d.c.push(c.r,c.g,c.b);
  if(alpha)d.c.push(alpha[i]);
 }
}
function batch(name:string,d:Data,root:T.Group,feathered=false){
 if(!d.p.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setAttribute('color',new T.Float32BufferAttribute(d.c,feathered?4:3));g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98,
  transparent:feathered,depthWrite:!feathered,polygonOffset:feathered,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
 m.name=name;root.add(m);
}
/** R04 only, outside the approved structure and physical shoulder. No new collider. */
export function mountAp03Cedar(world:T.Object3D){
 if(!integration)return;
 const cedar=world.getObjectByName('Wild Ridge cedar');
 const region=integration.regions.find(r=>r.id==='cedar');
 const terrain=cedar?.getObjectByName('Terrain');
 if(!terrain||!region)return;
 world.updateWorldMatrix(true,true);
 const land:T.Mesh[]=[];terrain.traverse(o=>{if(o instanceof T.Mesh)land.push(o);});
 if(!land.length)return;
 const root=new T.Group();root.name='AP03 | Cedar outside-gallery woodland floor';
 world.add(root);
 const coord=new T.Vector3(), ray=new T.Raycaster(coord,new T.Vector3(0,-1,0));
 const at=(s:number,u:number,lift=0)=>new T.Vector3(...point(s,u,lift));
 const onGround=h3GroundProbe('ap03Cedar',land,60);
 const hit=(x:number,z:number,y:number)=>{
  ray.ray.origin.set(x,y+32,z);ray.far=60;
  return onGround(ray)??NaN;
 };
 const floor:Data={p:[],c:[]}, leaves:Data={p:[],c:[]}, stone:Data={p:[],c:[]}, fern:Data={p:[],c:[]};
 const wildlife=cedarWildlifeZ();
 const stats={bands:bands.length,groundRays:0,missing:0,ferns:0,leafCuts:0,rockAnchors:0,floorCells:0,minOutsideRoad:Infinity,maxPlantM:0};
 function anchor(s:number,u:number){
  const p=at(s,u);stats.groundRays++;
  const y=hit(p.x,p.z,p.y);
  if(!Number.isFinite(y)){stats.missing++;return null;}
  return p.setY(y);
 }
 // Retain all existing Cedar trees. Treat the actual contiguous, irregular
 // floor below them, not individual point props pinned to an empty gray face.
 for(let ib=0;ib<bands.length;ib++){
  const band=bands[ib],start=stationAtZ(region.entryZ+band.from),end=stationAtZ(region.entryZ+band.to);
  // Edge luminance falls continuously to the underlying rock material;
  // rectangular flashes came from abruptly dropped cells/opaque colors.
  const opacity=(d:number,j:number)=>{
   const longitudinal=Math.min(1,Math.max(0,(d-start-5)/18),Math.max(0,(end-d-3)/14));
   const cross=[0,.50,.76,.45,0][j];
   const phase=.81+.19*Math.sin(d*.072+j*.67);
   return cross*longitudinal*phase;
  };
  let prev:(T.Vector3|null)[]=[];
  for(let d=start;d<=end;d+=2.6){
   const p=sample(d),edge=halfForSide(p,-1)+p.shoulder,t=Math.min(1,(d-start)/14,(end-d)/14);
   if(t<.07){prev=[];continue;}
   const arr=[];
   for(let j=0;j<5;j++){
    const wobble=Math.sin(d*.059+ib)*1.2+Math.sin(d*.128)*.5;
    const offset=edge+.9+j*(band.reach-edge-1.8)/4*t+wobble*(j*.25);
    const v=anchor(d,-offset);if(v)v.y+=.024+j*.003;
    arr.push(v);
   }
   for(let j=1;j<arr.length;j++){
    const a=arr[j-1],b=arr[j],c=prev[j-1],e=prev[j];
    if(!a||!b||!c||!e||Math.max(Math.abs(a.y-b.y),Math.abs(c.y-e.y))>4.6)continue;
    const amount=(x:number,k:number)=>opacity(x,k)*(.83+.17*Math.sin(x*.056-k*.64));
    const a0=amount(d,j-1),b0=amount(d,j),c0=amount(d-2.6,j-1),e0=amount(d-2.6,j);
    const tint=color(0x6e674d,.975+.028*Math.sin(d*.053+j*.77));
    tri(floor,tint,a,b,c,[a0,b0,c0]);tri(floor,tint,b,e,c,[b0,e0,c0]);stats.floorCells++;
   }
   prev=arr;
  }
  const stones=band.rocks;
  for(let i=0;i<band.plants+stones;i++){
   const key=700*ib+i;
   // Concentrate over groups; not an evenly spaced shoulder decoration line.
   const fracAt=rnd(key,1),s=start+10+(end-start-20)*fracAt;
   if(rnd(key,2)+Math.sin(s*.139)*.27<.27)continue;
   const p=sample(s);
   const isRock=i<stones;
   if(wildlife!==null&&Math.abs(p.z-wildlife)<24&&isRock)continue;
   const edge=halfForSide(p,-1)+p.shoulder;
   const gap=(isRock?2.25:1.6)+Math.pow(rnd(key,3),1.3)*Math.min(14,band.reach-edge-1.3);
   const pos=anchor(s,-(edge+gap));if(!pos)continue;
   stats.minOutsideRoad=Math.min(stats.minOutsideRoad,gap);
   if(isRock){
    const rootBlend=typeof location!=='undefined'&&wildRidgeLocalQuery().get('wrAp04')==='1';
    const r=.30+.61*rnd(key,5),h=.18+.51*rnd(key,6),rho=rnd(key,8)*Math.PI;
    const vs=[];const ts=[];
    for(let j=0;j<6;j++){
     const angle=j*Math.PI/3+rho,rx=pos.x+Math.cos(angle)*r,rz=pos.z+Math.sin(angle)*r*.76;
     stats.groundRays++;const foot=hit(rx,rz,pos.y);
     if(!Number.isFinite(foot)||Math.abs(foot-pos.y)>.89){vs.length=0;break;}
     vs.push(new T.Vector3(rx,foot-(rootBlend?(.20+.16*rnd(key,j+23)):.08),rz));
     ts.push(new T.Vector3(T.MathUtils.lerp(pos.x,rx,.66),Math.max(foot+.04,pos.y+h*(.72+.35*rnd(key,j+11))),T.MathUtils.lerp(pos.z,rz,.67)));
    }
    if(vs.length<6)continue;
    stats.rockAnchors++;
    const crown=pos.clone().add(new T.Vector3(r*.12,h*1.07,-r*.09));
    for(let j=0;j<6;j++){
     const a=j,b=(j+1)%6,tint=color(j%3===0?0x857a61:0x665e49,.92+.12*rnd(key,j+18));
     const footTone=rootBlend?color(0x77715b,.93+.07*rnd(key,j+31)):tint;
     tri(stone,footTone,vs[a],vs[b],ts[a]);tri(stone,tint,vs[b],ts[b],ts[a]);
     tri(stone,color(j%3===0?0x7d7b46:0x8d8168,1),ts[a],ts[b],crown);
    }
   }else{
    const h=.32+.38*rnd(key,7);
    stats.maxPlantM=Math.max(h,stats.maxPlantM);stats.ferns++;
    // Tapered fronds with staggered leaflets and an open centre.
    for(let j=0;j<7;j++){
     const a=j*(Math.PI*2/7)+rnd(key,9)*Math.PI,x=Math.cos(a),z=Math.sin(a);
     const l=h*(.59+.51*rnd(key,j+14));
     const frond=(v:number,w:number)=>pos.clone().add(new T.Vector3(x*l*v-z*w,h*(.57*Math.sin(v*Math.PI*.87)+.16*v),z*l*v+x*w));
     const midrib0=frond(0,.0), midrib1=frond(.53,0),midrib2=frond(1,0);
     tri(fern,color(0x687239,.93),midrib0,frond(.48,.015),midrib1);
     tri(fern,color(0x687239,.93),midrib1,frond(.74,.013),midrib2);
     for(let k=0;k<4;k++){
      const v=.21+k*.162,w=(.113-.017*k)*(.77+.37*rnd(key,j+21));
      for(const b of [-1,1]){
       const pigment=color((j+k)%3===0?0x637a34:0x465d28,.84+.22*rnd(key,k+29));
       tri(fern,pigment,frond(v,0),frond(v+.16,w*b),frond(v+.07,0));
      }
     }
    }
    for(let j=0;j<11;j++){
     const x=pos.x+(rnd(key,j+30)-.5)*1.36,z=pos.z+(rnd(key,j+46)-.5)*1.84;
     stats.groundRays++;const base=hit(x,z,pos.y);
     if(!Number.isFinite(base)||Math.abs(base-pos.y)>.82)continue;
     const a=rnd(key,j+17)*Math.PI*2,l=.08+.13*rnd(key,j+29),dx=Math.cos(a)*l,dz=Math.sin(a)*l;
     const leaf=new T.Vector3(x,base+.043,z),tip=new T.Vector3(x+dx,base+.054,z+dz);
     const m=leaf.clone().lerp(tip,.38);m.y+=.027;
     const tint=color(j%3===0?0xaf8855:j%3===1?0x775634:0x8e7550,.86+.18*rnd(key,j+11));
     tri(leaves,tint,leaf,m.clone().add(new T.Vector3(-dz*.30,0,dx*.30)),tip);
     tri(leaves,tint,leaf,tip,m.clone().add(new T.Vector3(dz*.29,0,-dx*.29)));stats.leafCuts++;
    }
   }
  }
 }
 batch('Grounded feathered duff floor under standing Cedar',floor,root,true);
 batch('Dry cedar leaves at frond feet',leaves,root);
 batch('Existing cut-slope wood ferns',fern,root);
 batch('Soil-embedded shale toes',stone,root);
 // Retain exact world so closure/raycast objects can be collected after mounting.
 root.userData.audit={...stats,triangles:(floor.p.length+leaves.p.length+fern.p.length+stone.p.length)/9,
   excludesGallery:true,wildlifeSightOpeningM:24};
}
