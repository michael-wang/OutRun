import * as T from 'three';
import {canopy} from './cedars';
import type {Land} from './land';
import {plot} from './plots';
import {point,rim,sample} from './route';
import type {Daybreak} from './daybreak';
import {cedarAtlas} from './cedar-atlas';
import {cedarShapes} from './cedar-shapes';
import {forestMaterials} from './cedar-light';
import {Faces} from './mesh';

const {cos,sin,PI}=Math;
const {smoothstep}=T.MathUtils;
const V=T.Vector3;
const noise=(v:number)=>.5+.5*sin(v*17.1+2*sin(71*v));

// Use the same gaps, row spacing and stand heights as the approved forest.
// Set the boughs reaching over the road above the line from the chase camera
// to the three sets of braking boards. Keep a low lip on the open sides.
export function cedarRows(land:Land,s:number,side:number){
 const cover=canopy(s,side),dense=smoothstep(cover,.35,.89);
 const trees=[];
 for(let row=0;row<5;row++){
  const k=s*2.952+row*128+side*12,n=noise(k),bias=noise(k+12);
  const at=s+3.6*n,d=5.6+row*10+4.7*bias+1.36*sin(.092*s+.46*row);
  if(cover<.14||n>cover+.09)continue;
  const v=plot(land,at,side,d);
  if(row>0&&!land.clear(v,3))continue;
  const young=row>1&&bias<.3;
  const h=(young?12:18)+9*dense+10.7*noise(k+70)+3*cos(at*.17);
  const scale=(young?4.2:6.4)+3.1*n+2.4*dense;
  const limb=row===0&&dense>.5&&s<7800&&noise(k-12)<.38;
  const dir=limb?sample(at).h+(side>0?PI:0)+1.74*(bias-.5):k;
  const treeY=row===0?Math.max(.72,h/32*(.86+.29*noise(k-2))):h/32;
  // The last branch attaches at 24 m on the 30 m trunk. Keep it
  // attached even on short trees with high, road-facing branches.
  const high=Math.min(1.23*treeY,limb?1.21+.41*noise(k+22):Math.max(.86,treeY)*(.92+.33*noise(k-5)));
  trees.push({row,k,at,d,v,dir,h,scale,limb,treeY,high});
 }
 return trees;
}

// A shallow collecting channel in the unpaved strip behind the barrier.
// Both sides follow the same bank and gravel apron as the road. The rim
// is never crossed, even in the two metres between neighbouring samples.
function drains(scene:T.Scene){
 const f=new Faces();
 for(let s=5000;s<7892;s+=2){
  for(const side of [-1,1]){
   const corner=(t:number,d:number,y:number)=>point(t,side*(rim(t,side)+d),y);
   const color=s%8?0x7c8578:0x6c766a;
   const section=[[.21,.02],[.34,.063],[.42,-.013],[.82,-.06],[.93,.027],[1.17,.036],[1.72,-.135],[2.34,-.29]];
   const tint=[color,0x565949,0x343732,0x495249,color,0x62452b,0x424626];
   for(let i=0;i<7;i++){
    const [u,y]=section[i],[v,z]=section[i+1];
    const k=.61+sin(s*.39+i)*.09;
    f.quad(corner(s,u,y),corner(s,v,z),corner(s+2,u,y),corner(s+2,v,z),tint[i],k,k*.91);
   }
   // Needles collect in damp pockets just beyond the concrete.
   for(let i=0;i<12;i++){
    const t=s+1.67*noise(s+7*i),a=1.17+.46*noise(t+16*i);
    const u=corner(t,a,.057-.31*(a-1.17)),w=corner(t+.18,a+.13*cos(i*3),.054-.31*(a-1.17));
    const off=new V(.04*side,0,.047);
    f.quad(u,w,u.clone().add(off),w.clone().add(off),i%2?0x856336:0xbf8633,.65);
   }
  }
  if(s%240===0)f.flush(scene);
 }
 f.flush(scene);
}

type Item={transform:T.Matrix4,tint:T.Color};
type Layer={g:T.BufferGeometry,m:T.Material,range:number,cast:boolean,items:Item[]};
export function forestKit(light:Daybreak,grain:T.Texture){
 return {art:cedarShapes(),ink:forestMaterials(light,cedarAtlas(),grain)};
}
export type ForestKit=ReturnType<typeof forestKit>;
export function cedarForest(scene:T.Scene,land:Land,{art,ink}:ForestKit,handset=false){
 drains(scene);
 const layers:Layer[]=[],forest=new T.Group();
 forest.name='杉林見光';scene.add(forest);
 const details:{mesh:T.InstancedMesh,range:number}[]=[];
 const obj=new T.Object3D();
 function layer(g:T.BufferGeometry,m:T.Material,range=0,cast=false){
  const items:Item[]=[];
  layers.push({g,m,range,cast,items});
  return (v:T.Vector3,a:number,x:number,y:number,z:number,tint:number,value=1)=>{
   obj.position.copy(v);obj.scale.set(x,y,z);obj.rotation.set(0,-a,0);obj.updateMatrix();
   items.push({transform:obj.matrix.clone(),tint:new T.Color(tint).multiplyScalar(value)});
  };
 }
 const stem=layer(art.stem,ink.wood,0,true),farStem=layer(art.farStem,ink.wood);
 const spires=art.spires.map(g=>layer(g,ink.green,0,true));
 const boughs=layer(art.boughs,ink.green,335),branches=layer(art.branches,ink.wood,335);
 const fern=layer(art.fern,ink.green,210),shrub=layer(art.shrub,ink.green,445);
 const grass=layer(art.grass,ink.green,156),rock=layer(art.rock,ink.wood,470);
 const ridge=layer(art.spires[1],ink.green);
 function flush(detailOnly=false){
  for(const {g,m,range,cast,items} of layers){
   if(!items.length||detailOnly&&!range)continue;
   const mesh=new T.InstancedMesh(g,m,items.length);
   for(let i=0;i<items.length;i++){
    mesh.setMatrixAt(i,items[i].transform);
    mesh.setColorAt(i,items[i].tint);
   }
   items.length=0;mesh.computeBoundingSphere();mesh.castShadow=cast;
   forest.add(mesh);
   if(range)details.push({mesh,range});
  }
 }
 for(let s=5000;s<8420;s+=5){
  if(s%205===0)flush();
  else if(handset&&s%70===0)flush(true);
  for(const side of [-1,1]){
   const cd=canopy(s,side);
   if(s>=7890&&cd<.12)continue;
   for(const {row,k,v,h,scale,dir,limb,treeY,high} of cedarRows(land,s,side)){
    const w=scale/10,tint=noise(k+35)<.42?0xbaeaf1:0xfffbc4;
    const caliper=.59+.63*noise(k+11)+.07*h/32;
    const tone=.51+.51*noise(k+44);
    (row===0?stem:farStem)(v,dir,caliper,treeY,caliper,0xfff2e2,tone);
    spires[+(noise(k+7)>.5)](v,dir,w,treeY,w,tint,tone);
    if(row===0){
     const width=limb?1.63*w:(.64+.48*noise(k+12))*w;
     boughs(v,dir,width,high,width,tint,tone);
     branches(v,dir,width,high,width,0xf5e5cf,tone);
    }
   }
   // Grouped ground cover. Taller tree ferns punctuate the inside of the
   // shaded bends. Leave both lookouts, the chevrons and boards uncovered.
   const pocket=sin(.053*s+side*1.11)+.47*cos(.119*s+side*2.17);
   for(let j=0;j<4;j++){
    const k=s*2.41+side+11*j;
    if(cd<.30||noise(k+19)>cd+.22)continue;
    const d=8.6+5.8*j+noise(k+8)*4.3;
    const v=plot(land,s+4*noise(k),side,d);
    if(d>12&&!land.clear(v,3))continue;
    const h=(2.1+j*1.51+noise(k+2)*5.8)*(.75+.28*pocket);
    shrub(v,k,4.1+3.3*noise(k-3),h,4.4,0x9ad6bf,.37+.49*noise(k+33));
   }
   if(s>7890&&side>0)continue;
   const dense=smoothstep(cd,.12,.74);
   for(let i=0;i<4;i++){
    const k=s*.327+7.8*i+side*423;
    const at=s+1.25*i+.63*noise(k);
    const d=2.7+2.8*noise(2*k+17);
    const scale=.47+.46*dense+.21*pocket;
    const outcrop=dense*smoothstep(sin(s*.073+side*3.95)+.62*cos(s*.137),.22,1.14);
    if(i%2===0&&noise(89+k)>.20){
     const r=(1.46+noise(k+9)*1.24)*(.42+.41*dense+.42*outcrop);
     // Leave the full red frame of the third bend's outside chevron
     // visible even from the far right of the approach.
     const setback=side>0?1.5*(1-smoothstep(Math.abs(at-7616),3,11)):0;
     const p=plot(land,at,side,Math.max(3.3+r*.74,d)+setback);
     p.y-=r*.17;
     rock(p,k,r*1.03,r*(1.08+.71*outcrop),r,0xf4f5ee);
    }
    if(cd>.09&&noise(k+12)>.14){
     const h=(.7+1.36*noise(k+4))*scale*(1-.41*outcrop);
     const p=plot(land,at,side,Math.max(d,1+2.2*h));p.y-=.25;
     fern(p,k,.83*h,h,.83*h,noise(k+5)<.54?0x9de2d2:0xecffbb,.61+.46*noise(k+11));
    }
    const b=plot(land,at,side,2.39+.31*noise(k));b.y-=.13;
    grass(b,k,1.58,scale*(.72+.88*noise(k-15)),1.62,0xccc88f,.63+.39*noise(k-8));
   }
  }
 }
 flush();
 // The east slope framed by the break after the second hairpin. Continue
 // the narrow silhouettes up the folds among H2's round broadleaf groves.
 // Seat the crown skirts in the distant soil, leaving the saddle in light.
 for(let x=3450;x<4340;x+=13){
  if((x-3450)%312===0)flush();
  for(let z=930;z<2210;z+=13){
   const k=x*4.72+z*.27,u=x+6*sin(k),v=z+6*cos(17*k),y=land.at(u,v);
   const cover=sin(u*.019+v*.031+1.41*sin(.024*u))+.76*cos(.044*y-.013*v)+.45*sin(.067*v-.083*u);
   if(y<784||cover+.68*noise(k-23)<1.07)continue;
   const w=.68+.79*noise(k+13),h=.56+.62*noise(k+43);
   ridge(new V(u,y-h*12,v),k,w,h,w,0x91b7ae,.72);
  }
 }
 flush();
 // The silhouette and shadow casters remain in world space for the
 // cross-valley view. Detail bounds include the full width of each bend.
 return (camera:T.Camera)=>{
  for(const {mesh,range} of details){
   const b=mesh.boundingSphere!;
   mesh.visible=b.center.distanceToSquared(camera.position)<(range+b.radius)**2;
  }
 };
}
