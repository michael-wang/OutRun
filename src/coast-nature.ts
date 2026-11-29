import {inlandPoint} from './coast-inland-projection';
import {COAST_COCONUT_GROUPS,COCONUT_DRAW_DISTANCE,coconutPalm} from './coast-coconut-palms';
import {coastSeaGuardClearance} from './coast-runoff';
import {INLAND_GROVES} from './coast-rural-layout';
import {coastTreeClearance,coastTreeModelRadius} from './coast-tree-clearance';
import {coastalFold,kentingCut,inlandSpur} from './coast-folds';
import {coastBeachX} from './coast-layout';
import {heroDeferred,COAST_WOODS_INLAND_SITES,COAST_WOODS_SHORE_CENTERS} from './content/kenting-neighbours';
import {kentingReference,KENTING_INSTALLATION} from './kenting-installation';
import {beach2VillageClearing} from './beach2-composition-layout';
import * as THREE from 'three';
import {beachMacro} from './beach-macro';
import {markCoastShadowCaster} from './coast-shadow-layers';
import {natureGeometry,roadsideTrees,TREE_DRAW_DISTANCE,type NaturePart} from './tree-models';
import {farmClearing,FARM_YARDS,FARM_PLOTS} from './coast-farm-layout';
import {coastWildness,COAST_HILL_STRIPS} from './coast-terrain';
import {coastVegetationDensity} from './coast-journey-layout';
import {COAST_SEA_LEVEL,coastBeachHeight} from './scenery-cross-section';
import {roadOffset,shoulderProfile} from './road-profile';
import type {createTrack} from './track';

export interface NatureBatch {texture?:string;leafCutout?:boolean;verge?:boolean;center:number;near:number;far:number}
type Model={parts:NaturePart[]};
let assets:Record<string,Model>|undefined,loading:Promise<void>|undefined;
export function loadCoastNature(){
 return loading??=Promise.all(['models.json','headland-grove.json'].map(async file=>{
  const response=await fetch(`${import.meta.env.BASE_URL}assets/coast-nature/${file}`);
  if(!response.ok)throw Error(`Coast nature download failed: ${file} (${response.status})`);
  return await response.json() as Record<string,Model>;
 })).then(([rocks,trees])=>{assets={...rocks,...trees,...roadsideTrees,CoconutPalm:coconutPalm};})
 .catch(e=>{loading=undefined;throw e;});
}
const random=(n:number)=>{const x=Math.sin(n*127.1+804)*43758.5453;return x-Math.floor(x);};
// Broken beds have a broad inclined top, a chipped rim and independent joint faces.
function fractureBed(key:number):Model{
 const polygon=[[-1,-.34],[-.64,-.79],[.22,-.74],[.89,-.43],[.94,.18],[.43,.65],[-.37,.78],[-.93,.42]];
 const data:NaturePart={position:[],normal:[],uv:[],color:[]};
 const top=polygon.map(([x,z],i)=>new THREE.Vector3(x*(.8+.35*random(key+i)),.53+.23*x+.16*z+.12*random(key+i*9),z*(.75+.4*random(key+i+23))));
 const lip=top.map((v,i)=>new THREE.Vector3(v.x*1.09,v.y-.12-.12*random(i+key),v.z*1.08));
 const foot=lip.map(v=>new THREE.Vector3(v.x*.96,-1.6,v.z*.98));
 const face=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,tone:number)=>{
  const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  for(const v of [a,b,c]){data.position.push(v.x,v.y,v.z);data.normal.push(n.x,n.y,n.z);data.color!.push(tone,tone*.96,tone*.84);}
 };
 for(let i=0;i<top.length;i++){
  const j=(i+1)%top.length,t=.29+.13*random(i+key);
  if(i>0&&i<top.length-1)face(top[0],top[j],top[i],.27+.025*random(key));
  face(top[i],top[j],lip[i],t+.04);face(top[j],lip[j],lip[i],t+.04);
  face(lip[i],lip[j],foot[i],t);face(lip[j],foot[j],foot[i],t);
 }
 return {parts:[data]};
}
const jointedBeds=[fractureBed(13),fractureBed(57),fractureBed(96)];
const GROVE_START=2800,GROVE_END=3000;
const inGrove=(d:number)=>d>=GROVE_START&&d<GROVE_END;
export const COAST_HERO_TREE_SITES=[
 {d:1008,x:76,h:8.6},{d:1020,x:152,h:10.4},
 {d:1065,x:104,h:12.0},{d:1092,x:86,h:8.5},
 {d:1075,x:160,h:9.5},
] as const;
const authoredTrees=[
 ...COAST_HERO_TREE_SITES,
 {d:148,x:72,h:8.5},{d:460,x:267,h:11},{d:760,x:266,h:9.5},
 {d:1310,x:265,h:10.5},{d:1660,x:268,h:9},
 ...FARM_YARDS.map((site,i)=>({d:site.d+5,x:site.x+4.7,h:5.9+(i%3)*.85})),
 {d:391,x:53,h:6.8},{d:687,x:99,h:8.1},{d:3219,x:100,h:6.5},
 {d:7535,x:53,h:7.4},{d:8781,x:99,h:7.3},{d:9036,x:53,h:6.2},
];
/** Intersect the same two triangles as the terrain ribbons. Analytic noise
 * alone can leave roots floating between coarse cross-slope stations. */
export function coastNatureGround(sample:ReturnType<typeof createTrack>['sample'],d:number,x:number,start:number,end:number){
 const p=sample(d),target=inlandPoint(sample,d,x,p);
 const physical=(raw:number,at:number)=>roadOffset(raw,7,shoulderProfile(at,804));
 const col=Math.max(1,COAST_HILL_STRIPS.findIndex(raw=>physical(raw,d)>=x));
 for(let i=Math.max(1,col-1);i<=Math.min(COAST_HILL_STRIPS.length-1,col+1);i++){
  const a=COAST_HILL_STRIPS[i-1],b=COAST_HILL_STRIPS[i],step=(end-start)/Math.ceil((end-start)/(b<140?5:20)),from=start+Math.floor((d-start)/step)*step;
  const vertex=(at:number,raw:number)=>{const q=sample(at),offset=physical(raw,at),v=inlandPoint(sample,at,offset,q);v.y=coastBeachHeight(offset,q.position.y,q.right.y,at);return v;};
  for(const row of [from,from-step,from+step]){
   const v=[vertex(row,a),vertex(row,b),vertex(row+step,a),vertex(row+step,b)];
   for(const [ia,ib,ic] of [[0,1,2],[1,3,2]]){
    const A=v[ia],B=v[ib],C=v[ic],den=(B.z-C.z)*(A.x-C.x)+(C.x-B.x)*(A.z-C.z);
    const u=((B.z-C.z)*(target.x-C.x)+(C.x-B.x)*(target.z-C.z))/den;
    const w=((C.z-A.z)*(target.x-C.x)+(A.x-C.x)*(target.z-C.z))/den,t=1-u-w;
    if(u>=-.0001&&w>=-.0001&&t>=-.0001)return u*A.y+w*B.y+t*C.y;
   }
  }
 }
 return coastBeachHeight(x,p.position.y,p.right.y,d);
}
/** Fixed 200m batches with shared source meshes/materials. Placement and LOD
 * never depend on worker request order. The streamer culls whole batches. */
export function addCoastNature(scene:THREE.Scene,sample:ReturnType<typeof createTrack>['sample'],start:number,end:number){
 if(!assets)throw Error('Coast nature must load before scenery preparation');
 const buildingClearance=coastTreeClearance(sample);
 const buckets=new Map<string,{g:THREE.BufferGeometry;m:THREE.MeshStandardMaterial;matrices:THREE.Matrix4[];nature:NatureBatch;shadowGroup:'rocks'|'vegetation'}>();
 const geometries=new Map<string,THREE.BufferGeometry>(),materials=new Map<string,THREE.MeshStandardMaterial>(),dummy=new THREE.Object3D();
 function plant(name:string,d:number,x:number,height:number,key:number,far:number,authored=false,bed?:{variant:number;length:number;width:number;yaw:number}){
  if(!name.startsWith('Rock_')&&beach2VillageClearing(d,x))return;
  const ref=kentingReference(d);
  if(x<0&&beachMacro()==='right'&&name!=='CoconutPalm'&&!name.startsWith('Rock_')&&
     ((d>=4000&&d<=KENTING_INSTALLATION.tutorialExit)||(ref>=4000&&ref<=6550)))return;
  if(!authored&&farmClearing(d,x))return;
  if(x>0&&!name.startsWith('Rock_')&&(coastalFold(x,d,true)>.34||(beachMacro()==='right'&&kentingCut(x,ref,true)>.34)))return;
  const p=sample(d),model=bed?jointedBeds[bed.variant]:assets![name];
  // Loose stones rest on benches, never on a steep bedrock face.
  if(name==='Rock_Medium_2'&&x>0&&(inlandSpur(x,d)>0||coastalFold(x,d,true)>.04)){
   const height=(side:number)=>coastBeachHeight(side,p.position.y,p.right.y,d);
   if(Math.abs(height(x+2)-height(x-2))>2.2)return;
  }
  if(!model)throw Error('Missing coast nature model '+name);
  dummy.position.copy(inlandPoint(sample,d,x,p));
  const ground=x<0?coastBeachHeight(x,p.position.y,p.right.y,d):coastNatureGround(sample,d,x,start,end);
  if(!bed&&x<0&&ground<COAST_SEA_LEVEL+1.1)return;
  dummy.position.y=ground-.06;
  const width=height*(.82+random(key+7)*.3);
  if(!name.startsWith('Rock_')&&buildingClearance.hit(dummy.position,height,coastTreeModelRadius(model.parts)*width))return;
  dummy.rotation.set(0,random(key+32)*Math.PI*2,0);dummy.scale.set(width,height,width);if(bed){dummy.position.y-=height*.49;dummy.scale.set(bed.length,height,bed.width);dummy.rotation.y=Math.atan2(-p.right.z,p.right.x)+bed.yaw;dummy.rotation.z=.22*(random(key+16)-.5);}dummy.updateMatrix();
  const center=Math.floor(d/200)*200+100;
  for(const [i,part] of model.parts.entries()){
   const id=name+':'+i;
   let g=geometries.get(id);if(!g){g=natureGeometry(part);geometries.set(id,g);}
   const matKey=part.texture??'plain';let m=materials.get(matKey);
   if(!m){m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:!!part.color?.length});materials.set(matKey,m);}
   const bucketKey=id+':'+center+':'+far;
   let bucket=buckets.get(bucketKey);
   if(!bucket){bucket={g,m,matrices:[],nature:{texture:part.texture,leafCutout:part.leafCutout,center,near:0,
     far},
    shadowGroup:name.startsWith('Rock_')?'rocks':'vegetation'};buckets.set(bucketKey,bucket);}
   bucket.matrices.push(dummy.matrix.clone());
  }
 }
 // Share the same compact crowns within a copse. Seeds and offsets are absolute
 // so a copse straddling a worker boundary is planted once on each side.
 function copse(d:number,x:number,h:number,key:number,count:number,radius:number,fieldEdge=false){
  if(d+radius<start||d-radius>=end)return;
  for(let j=0;j<count;j++){
   const k=key+j*97,angle=j*2.4+random(key+5)*6.28+random(k)*.55;
   const r=j===0?0:radius*Math.sqrt((j-.4)/count);
   const at=d+r*Math.cos(angle),inland=x+r*Math.sin(angle)*.74;
   if(at<start||at>=end||inGrove(at)||inland<24)continue;
   // Authored windbreaks can occupy the strip between two planted terraces.
   if(fieldEdge&&FARM_PLOTS.some(p=>at>p.start-3&&at<p.end+3&&inland>p.left-3&&inland<p.right+3))continue;
   const palm=!fieldEdge&&inland<61&&random(k+85)<.10;
   plant(palm?'CoconutPalm':random(k+16)<(x>160?.64:.22)?'RoadPine':'RoadOak',at,inland,
    h*(.68+random(k+4)*.48),k,palm?COCONUT_DRAW_DISTANCE:TREE_DRAW_DISTANCE,fieldEdge);
  }
 }
 // Smaller dry-land groves outside the actual roadway/guard. Let the existing
 // structure clearance reject crowns by beach buildings, not just tree roots.
 for(const [centre,count] of COAST_COCONUT_GROUPS){
  if(centre+55<start||centre-55>=end)continue;
  for(let i=0;i<count;i++){
   const key=58000+centre*37+i*17,at=centre+(i-(count-1)*.5)*12+(random(key)-.5)*8;
   if(at<start||at>=end)continue;
   const h=7.5+random(key+2)*3.6,frame=sample(at),guard=8.75+coastSeaGuardClearance(at);
   const near=-(guard+.72*h),far=coastBeachX(-26,at)+8;
   const x=Math.min(near,Math.max(near-3-random(key+1)*11,far));
   if(coastBeachHeight(x,frame.position.y,frame.right.y,at)<COAST_SEA_LEVEL+1.45)continue;
   plant('CoconutPalm',at,x,h,key,COCONUT_DRAW_DISTANCE,true);
  }
 }
 for(const [d,x,height,count] of INLAND_GROVES)copse(d,x,height,91400+d,count,8+count);
 for(const [i,tree] of authoredTrees.entries()){
  if(tree.x>200){
   copse(tree.d,tree.x,tree.h,90000+i*97,7,18,true);
  }else if(tree.d>=start&&tree.d<end){
   plant('GroveOak',tree.d,tree.x,tree.h,90000+i*97,TREE_DRAW_DISTANCE,true);
  }
 }
 // Bring the canopy to the verge at each end. Through town the taller row
 // sits behind the roofs and leaves the side street open.
 if(!heroDeferred('coastal-woods'))for(const [d,x,h] of COAST_WOODS_INLAND_SITES)
  copse(d,x,h,d*23,9,16);
 // The sandy headland carries the windbreak across the driver's view for
 // a few seconds, then opens onto the bathing beach.
 if(!heroDeferred('coastal-woods'))for(const centre of COAST_WOODS_SHORE_CENTERS){
  if(centre+16<start||centre-16>=end)continue;
  for(let i=0;i<9;i++){
   const key=centre*19+i*43,at=centre+(random(key)-.5)*32;
   if(at<start||at>=end)continue;
   plant(i%4?'RoadPine':'RoadOak',at,-23-random(key+1)*16,7+random(key+2)*6,key,TREE_DRAW_DISTANCE);
  }
 }
 // Windbreaks on the uncultivated slopes behind the rice and flower benches.
 for(const [d,x,h] of [[7008,104,9],[7082,176,12],[7890,286,12],[7980,312,14],[8108,277,10]])
  copse(d,x,h,d*19,9,23);
 // Five stands at unequal depths: open grass windows between the oak edge
 // and the taller pines tucked up against the hill. All fit one 200 m batch.
 if(start<GROVE_END&&end>GROVE_START){
  const stands=[[2828,48,9],[2860,94,8],[2908,41,10],[2940,127,8],[2973,61,9]];
  for(const [stand,[along,inland,count]] of stands.entries()){
   for(let j=0;j<count;j++){
    const key=8729+97*stand+13*j;
    const angle=j*2.4+random(key)*.55,radius=Math.sqrt((j+.4)/count);
    const d=along+radius*22*Math.cos(angle),x=inland+radius*23*Math.sin(angle);
    if(d<start||d>=end)continue;
    const pine=random(key+4)<(inland>75?.80:.32);
    plant(pine?'GrovePine':'GroveOak',d,x,(pine?11:7)+random(key+8)*6,key,TREE_DRAW_DISTANCE);
   }
  }
 }
 // Five separate exposures leave channels open between their water-facing toes.
 if(start<7010&&end>6060){
  for(const [group,station] of [6074,6091,6132,6153,6178,6192,6233,6251,6267,6309,6323,6348,6362,6388,6421,6447,6484,6502,6517,6549,6573,6608,6621,6660,6678,6710,6745,6773,6788,6820,6859,6873,6907,6931,6968,6993].entries()){
   for(let i=0;i<37;i++){
    const key=group*139+i*19,large=i<3,medium=i<13;
    const at=station+(random(key+3)-.5)*(large?14:21);
    if(at<start||at>=end)continue;
    const shore=coastBeachX(-26,at),landward=random(key+6);
    const x=shore+(-15-shore)*(.04+.93*landward)+(large?-4:0);
    const scale=large?1.3+random(key+4)*2:medium?.9+random(key+4)*1.7:.28+random(key+4)*.62;
    const variant=i%3;
    plant('Rock_Fracture'+variant,at,x,scale*(.53+.38*random(key+20)),key,510,true,
     {variant,length:scale*(1.15+.53*random(key+10)),width:scale*(.7+.4*random(key+12)),yaw:.47+(random(key+11)-.5)*1.1});
   }
  }
 } // Concentrate mature trees around fewer seed sites, leaving open views between groups.
 for(let i=Math.ceil((start-40)/22);i*22<end+22;i++){
  const d=i*22;
  if(coastWildness(d)<.3||random(i*67+231)>coastVegetationDensity(d))continue;
  if(i%3===0&&d>=start&&d<end)
   plant('Rock_Medium_2',d,23+random(i+19)*53,1+random(i+24)*2.2,i,650);
  if(i%2!==0)continue;
  for(let j=0;j<2;j++){
   const key=i*37+j*131,at=d+random(key)*18;
   if(inGrove(at)||coastWildness(at)<.3)continue;
   const upland=j===1,x=upland?158+random(key+9)*147:37+random(key+9)*44;
   if(farmClearing(at,x))continue;
   copse(at,x,(upland?9:6)+random(key+2)*4,key,upland?7:4,upland?20:13);
  }
 }
 for(const b of buckets.values()){
  const mesh=new THREE.InstancedMesh(b.g,b.m,b.matrices.length);
  b.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.userData.nature=b.nature;
  mesh.name='coast-nature';mesh.userData.coastShadowGroup=b.shadowGroup;
  markCoastShadowCaster(mesh,'static',b.shadowGroup);
  mesh.castShadow=false;mesh.receiveShadow=false;scene.add(mesh);
 }
 return {instances:[...buckets.values()].reduce((n,b)=>n+b.matrices.length,0),draws:buckets.size};
}
