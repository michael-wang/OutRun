import {playerHalf} from '../player-footprint';
type WorkSlice=()=>Promise<void>|undefined;
import * as T from 'three';
import {roadUse} from '../road-object-use';
import type {RoadProp} from '../civilian-driving';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {inExtraLitter} from './wr-r11-forest-litter';
import {cedarCarpet,carpetStart,carpetEnd,integration,r8Art,leafCoverAt,point,roadSurface,sample,stationAtZ} from './canyon-road';
import {ridgeKite,ridgeWingPose} from './wild-ridge-flight';
import {WildRidgeSlough} from './wild-ridge-slough';
import {bakeGroundPath, cedarWildlifeZ, groundSampler,groundSamplerSliced, ridgePolish, type GroundPath} from './wild-ridge-habitat';

type GroundData={approach:number[][];banks:{at:number;u:number;side:number;kind:'deer'|'egret';actor:number;values:number[]}[]};
const bakedGround:GroundData|undefined={"approach":[[199.898929811097,199.72732416933843,199.6124585242274,199.53471998345884,199.51772451828867,199.6592681886712,199.46443991082015,199.4354353224835,199.40670171484908,199.3777727179296,199.34891404288436,199.32012570551763,199.29140031788268,199.26274487158162,199.23415976867136,199.20567408456185,199.17688457624212,199.1484725885793,199.28597068158484,199.0948359930706,199.11856421652413,199.1180552240968,199.06624928646374,198.4996854366554,197.6466303073247],[199.44277710192404,199.2721643394571,199.15789591824773,199.0809026388356,199.06379458102072,199.20469611844106,199.0091643811241,198.9793468884048,198.94995957806088,198.92022316702128,198.89055112787668,198.8609434745111,198.83155806762778,198.80201976003582,198.77254560336428,198.7431448519493,198.7137938551815,198.68451572195687,198.82121043173163,198.62912730762446,198.65262103510418,198.6518784530847,198.60035963809634,198.03188202922462,197.17453041231255]],"banks":[{"at":4782.85936845218,"u":-11.249999999999998,"side":-1,"kind":"deer","actor":0,"values":[89.33325626631184,89.38857997900621,89.44853686185238,89.51055005268279,89.30810203197913,89.38797648130468,89.24811977491493,89.23958064693089,89.17914844022721,89.17456581267051,89.15462388021508,89.14912725314382,89.14249406526343,89.14285756125504,89.14163042108785,89.14704719836786,89.14834565075066,89.15568115495188,89.1701838275236,89.18423755233628,89.2125749587903,89.24043111057313,89.28944769687845,89.33634850050528,89.3941000523822]},{"at":5031.522372246978,"u":11.249999999999998,"side":1,"kind":"egret","actor":0,"values":[87.99225529501155,88.03434821652742,88.07394265498564,88.1174546350307,88.00765297323356,87.95151092850503,87.92798387636691,87.93295191648899,87.93009256689426,87.92907444439301,87.92991924387574,87.93117582528308,87.93283593271204,87.94124041389742,87.9502442390584,87.95947847281099,87.97206380154489,87.98189994890717,87.98620587958047,87.99511919944244,88.01113008293038,88.02160640188947,88.03163769535355,88.0460387612819,88.05950535081315]},{"at":5275.52103794011,"u":-13.049999999999999,"side":-1,"kind":"deer","actor":1,"values":[86.79747286283771,86.76595341330909,86.7110091078428,86.77727186204608,86.74287440737251,86.847711254131,86.78275521573111,86.87950479365978,86.88792435474522,86.90072475782463,86.9113343353043,86.91852938927673,86.92735995706337,86.93503142151752,86.9445628094399,86.95317235639465,86.97757855353926,86.99622935955651,87.03046955365585,87.06686589249509,87.11284260839349,87.16537361065033,87.22161995621704,87.2943144454525,87.36520174339485]}]};
const interpGround=(values:number[],from:number,to:number):GroundPath=>p=>{const a=Math.max(0,Math.min(values.length-1,(p-from)/(to-from)*(values.length-1))),i=Math.floor(a);return values[i]+((values[i+1]??values[i])-values[i])*(a-i);};
const LEAF_CAP=132,WATER_CAP=184,NEAR_LEAF_CAP=15;
const leaves=[0xe4ad53,0xb86e3a,0x9f9e43,0xf4bb59,0xc6884a];
const pose=new T.Object3D(),color=new T.Color();
const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
const unit=(i:number)=>{const n=Math.sin(i*91.331+37.13)*43658.5453;return n-Math.floor(n);};
type Particle={x:number;y:number;z:number;u:number;v:number;w:number;born:number;ttl:number;seed:number};
type Reaction={time:number;d:number;x:number;vForward:number;vAcross:number;vUp:number;flight:number;side:-1|1};
type Encounter={at:number;direction:number;born:number;triggered:boolean;reactions:[Reaction|null,Reaction|null]};
const GRAVITY=9.81;
const DEER_AHEAD=137, PREP=.48, CROSS=2.85, STAGGER=.37, BIRD_AHEAD=430;
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const progressAt=(elapsed:number,i:number)=>clamp((elapsed-PREP-i*STAGGER)/CROSS);
const deerX=(progress:number,dir:number,half:number)=>dir*(progress*2-1)*half;
const deerD=(at:number,i:number,progress:number)=>at-i*5+progress*2.4;
const deerSites=integration?[[cedarWildlifeZ()!,1]] as const:[[1335,1],[3665,-1],[7525,1]] as const;
const flockSites=integration?[[r8Art?1120:910,1],[integration.regions[2].entryZ+470,-1],[integration.regions[4].entryZ+(r8Art?350:505),1]] as const:[[852,1],[3320,-1],[5650,1],[7940,-1]] as const;
const encounters=(values:ReadonlyArray<readonly [number,number]>):Encounter[]=>
 values.map(([z,direction])=>({at:stationAtZ(z),direction,born:0,triggered:false,reactions:[null,null]}));

const ranchFlight=r8Art?stationAtZ(1120):-1;
const crestFlight=r8Art&&integration?stationAtZ(integration.regions[4].entryZ+350):-1;
function flightPath(ranch:boolean,t:number,row:number,wing:number):readonly [number,number,number]{
 if(ranch){
  // Begin in the lee of the surveyed 10.7 m pine at (-429, 276, 1035).
  // Gain height over the open bank and traverse the distant saddle in the chase view.
  return [-429+163*t+wing*row*1.4,287+39*t+12*Math.sin(Math.PI*t)+row*.7,1035+135*t-43*t*t-row*4.1];
 }
 return point(8318+212*t-row*4.1,22-48*t+wing*row*1.5,22+22*t+row*.70);
}
function deerModel(){
 const root=new T.Group(),parts:T.BufferGeometry[]=[],p=new T.Object3D(),c=new T.Color();
 const orb=new T.SphereGeometry(.5,8,5),ear=new T.ConeGeometry(.5,1,6),segment=new T.CapsuleGeometry(.5,.45,2,5);
 let headStart=0;
 const tint=0xc17f43,back=0xa36838,cream=0xe9d8ac,hoof=0x553c2d;
 function style(g:T.BufferGeometry,tint:number){const copy=g.clone().deleteAttribute('uv'),colors=new Float32Array(copy.attributes.position.count*3);c.setHex(tint);for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);copy.setAttribute('color',new T.BufferAttribute(colors,3));return copy;}
 function piece(g:T.BufferGeometry,tint:number,x:number,y:number,z:number,w:number,h:number,l:number,rx=0,rz=0){
  p.position.set(x,y,z);p.rotation.set(rx,0,rz);p.scale.set(w,h,l);p.updateMatrix();
  parts.push(style(g,tint).applyMatrix4(p.matrix));
 }
 // Sika: long muzzle and ears, light throat/rump, and visible summer spots.
 piece(orb,back,0,1.05,-.10,.57,.61,1.48);
 headStart=parts.length;
 piece(orb,tint,0,1.25,.37,.45,.85,.47,.39);
 piece(orb,cream,0,1.30,.51,.30,.51,.20,.26);
 piece(orb,tint,0,1.65,.57,.36,.355,.52,.18);
 piece(orb,cream,0,1.53,.81,.25,.21,.40,.25);
 piece(orb,hoof,0,1.54,.987,.19,.14,.15);

 for(const side of [-1,1]){
  piece(ear,back,side*.206,1.80,.52,.22,.425,.14,.28,-side*.59);
  piece(ear,cream,side*.208,1.806,.557,.132,.343,.10,.27,-side*.59);
  piece(orb,hoof,side*.151,1.688,.696,.059,.071,.064);
 }
 const headPieces=parts.splice(headStart);
 piece(orb,cream,0,1.06,-.74,.41,.40,.27);
 piece(orb,back,0,1.19,-.85,.16,.29,.17,-.55);
 for(const side of [-1,1])for(let i=0;i<5;i++)piece(orb,cream,side*(.265-(i%2)*.016),1.15+(i%2)*.097,-.55+i*.17,.05,.115,.10);
 const body=new T.Mesh(mergeGeometries(parts)!,new T.MeshLambertMaterial({vertexColors:true,alphaHash:true}));root.add(body);
 const head=new T.Mesh(mergeGeometries(headPieces)!.translate(0,-1.08,-.39),body.material);
 head.position.set(0,1.08,.39);root.add(head);
 [...parts,...headPieces].forEach(g=>g.dispose());
 const legs:T.Group[]=[];
 const legMat=new T.MeshLambertMaterial({vertexColors:true,alphaHash:true});
 for(const z of [.365,-.56])for(const side of [-1,1]){
  const pivot=new T.Group();pivot.position.set(side*.181,1.0,z);root.add(pivot);legs.push(pivot);
  const upper=style(segment,tint).scale(.156,.34,.18).translate(0,-.247,0);
  const lower=style(segment,back).scale(.105,.358,.11).translate(0,-.674,-.042);
  const shoe=style(orb,hoof).scale(.11,.135,.21).translate(0,-.922,.024);
  pivot.add(new T.Mesh(mergeGeometries([upper,lower,shoe])!,legMat));
  upper.dispose();lower.dispose();shoe.dispose();
 }
 orb.dispose();ear.dispose();segment.dispose();
 root.name='wild-ridge-sika';root.visible=false;return {root,legs,head,bodyMat:body.material,legMat,airborne:false};
}

function bankEgret(){
 const root=new T.Group();root.name='Wild Ridge creek egret';root.visible=false;
 const white=new T.MeshLambertMaterial({color:0xf4eee0}),charcoal=new T.MeshLambertMaterial({color:0x605247}),bill=new T.MeshLambertMaterial({color:0xc48c32});
 function shape(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number,parent:T.Object3D=root){
  const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
 }
 const ball=new T.SphereGeometry(1,8,5);
 shape(ball,white,0,.46,-.09,.15,.15,.34);
 shape(ball,white,0,.66,.16,.058,.23,.075).rotation.x=.30;
 shape(ball,white,0,.88,.23,.084,.08,.11);
 shape(new T.ConeGeometry(.04,.24,5),bill,0,.87,.418,1,1,1).rotation.x=Math.PI*.5;
 for(const s of [-1,1])shape(new T.CylinderGeometry(.012,.013,1,5),charcoal,s*.054,.19,-.08,1,.43,1).rotation.x=.12;
 const wings=[-1,1].map(s=>{
  const wing=new T.Group();wing.position.set(s*.1,.47,-.08);root.add(wing);
  shape(ball,white,s*.26,0,-.07,.34,.046,.17,wing);
  shape(ball,white,s*.53,0,-.14,.19,.023,.095,wing);
  return wing;
 });
 return {root,wings};
}

class RidgeSpray {
 readonly mesh:T.InstancedMesh;
 readonly items:Particle[];
 private next=0;
 constructor(geometry:T.BufferGeometry,material:T.Material,cap:number,name:string){
  this.mesh=new T.InstancedMesh(geometry,material,cap);this.mesh.name=name;this.mesh.frustumCulled=false;
  this.mesh.visible=false;this.mesh.count=0;this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  this.items=Array.from({length:cap},()=>({x:0,y:0,z:0,u:0,v:0,w:0,born:-999,ttl:0,seed:0}));
 }
 claim(time:number,ttl:number,seed:number){
  const p=this.items[this.next];this.next=(this.next+1)%this.items.length;p.born=time;p.ttl=ttl;p.seed=seed;return p;
 }
 reset(){for(const p of this.items)p.ttl=0;this.next=0;this.mesh.visible=false;this.mesh.count=0;}
 draw(now:number,water:boolean){
  let k=0;
  for(const p of this.items){
   const t=now-p.born;
   if(t<0||t>=p.ttl)continue;
   const y=p.y+p.v*t-(water?15.5:5.4)*t*t;
   if(y<p.y-.14)continue;
   const fade=Math.min(1,(1-t/p.ttl)*4),r=unit(p.seed+20);
   const travel=water?t:t/(1+t*.64),gust=water?0:Math.sin(t*(8+r*4)+p.seed)*t*.82;
   pose.position.set(p.x+p.u*travel+gust,y,p.z+p.w*travel+gust*.56);
   pose.rotation.set(p.seed*.07+t*(6+5*r),p.seed*.15+t*5,p.seed*.03+t*(4+3*r));
   if(water){
    const size=(.069+r*.083)*fade;pose.scale.set(size*.60,size*.60,size*(2.0+r*1.5));
    pose.rotation.set(0,0,0);pose.lookAt(pose.position.x+p.u,pose.position.y+p.v-31*t,pose.position.z+p.w);
    color.setHex(r>.60?0xe8f5f2:0xa2d2db);
   }else{
    const size=(.17+r*.21)*fade;pose.scale.set(size,size*.51,size*.9);color.setHex(leaves[p.seed%leaves.length]);
   }
   pose.updateMatrix();this.mesh.setMatrixAt(k,pose.matrix);this.mesh.setColorAt(k,color);k++;
  }
  this.mesh.count=k;this.mesh.visible=k>0;
  if(k){this.mesh.instanceMatrix.needsUpdate=true;if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;}
 }
}

export class WildRidgeEvents{
 readonly root=new T.Group();
 private readonly deer=[deerModel(),deerModel()];
 private readonly banks=ridgePolish()?[deerModel(),deerModel()]:[];
 private readonly egret=ridgePolish()?bankEgret():null;
 private readonly bankPaths:{at:number;u:number;side:number;ground:GroundPath;born:number|null;kind:'deer'|'egret';actor:number}[]=[];
 private readonly approachHeights:GroundPath[]=[];
 private readonly animals=encounters(deerSites);
 private readonly flock=encounters(flockSites);
 private readonly birds:T.InstancedMesh;
 private readonly slough:WildRidgeSlough;
 private readonly leafSpray:RidgeSpray;
 private readonly nearLeaves:T.InstancedMesh;
 private forestBed?:T.Object3D;
 hasForestLitter(){return Boolean(this.forestBed);}
 private bed?:T.Object3D;
 private nearDepth=0;
 private nearAt=-Infinity;
 private nearSide=1;
 private nearNow=0;
 private nearSeed=0;
 private readonly fordSpray:RidgeSpray;
 private stamp=0;
 private last=-Infinity;
 private previous=0;
 private nextWater=-Infinity;
 private encounterTime=0;
 constructor(scene:T.Scene){
  this.root.name='wild-ridge-events';scene.add(this.root);
  this.slough=new WildRidgeSlough(scene);
  for(const row of [...this.deer,...this.banks])this.root.add(row.root);
  if(this.egret)this.root.add(this.egret.root);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(ridgeKite.positions.slice(),3));
  geo.setAttribute('color',new T.BufferAttribute(ridgeKite.colors,3));
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,color:0xd8d9c1});
  // Each instance has an independent wing phase; the centre line never deforms.
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec3 wingPose;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat reach=max(abs(position.x)-.13,0.); float joint=smoothstep(.40,.90,abs(position.x)); float bend=wingPose.x+joint*wingPose.y; transformed.x=sign(position.x)*(abs(position.x)-reach*(1.-cos(bend))); transformed.y+=reach*sin(bend); transformed.z-=reach*wingPose.z;');
  };
  geo.setAttribute('wingPose',new T.InstancedBufferAttribute(new Float32Array(27),3).setUsage(T.DynamicDrawUsage));
  this.birds=new T.InstancedMesh(geo,mat,9);this.birds.count=0;this.birds.visible=false;this.birds.frustumCulled=false;this.birds.name='wild-ridge-flock';
  this.birds.instanceMatrix.setUsage(T.DynamicDrawUsage);this.root.add(this.birds);
  const leaf=new T.BufferGeometry();
  leaf.setAttribute('position',new T.Float32BufferAttribute([-.36,-.06,0,-.30,.03,-.30,-.12,-.02,-.55,.04,-.01,-.69,.23,.04,-.43,.35,-.07,-.10,.31,.04,.19,.11,.03,.49,-.025,-.03,.68,-.22,.04,.34,0,.14,.04],3));
  leaf.setIndex([0,1,10,1,2,10,2,3,10,3,4,10,4,5,10,5,6,10,6,7,10,7,8,10,8,9,10,9,0,10]);leaf.computeVertexNormals();
  this.leafSpray=new RidgeSpray(leaf,new T.MeshLambertMaterial({side:T.DoubleSide}),LEAF_CAP,'wild-ridge-leaf-blast');
  this.nearLeaves=new T.InstancedMesh(leaf,new T.MeshBasicMaterial({side:T.DoubleSide,depthTest:false,depthWrite:false}),cedarCarpet?30:NEAR_LEAF_CAP);
  this.nearLeaves.name='wild-ridge-leaves-near-view';this.nearLeaves.visible=false;this.nearLeaves.count=0;
  this.nearLeaves.matrixAutoUpdate=false;this.nearLeaves.frustumCulled=false;this.nearLeaves.renderOrder=50;
  this.nearLeaves.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<NEAR_LEAF_CAP;i++)this.nearLeaves.setColorAt(i,color.setHex(leaves[i%leaves.length]));
  this.root.add(this.nearLeaves);
  // Two softly feathered ribbons crossed along the direction of travel.
  // From the chase camera a drop reads as a streak, not an opaque diamond.
  const dropSize=32,pixels=new Uint8Array(dropSize*dropSize*4);
  for(let row=0;row<dropSize;row++)for(let col=0;col<dropSize;col++){
   const x=(col+.5)/dropSize*2-1,y=(row+.5)/dropSize*2-1;
   const edge=Math.sqrt((x/(.60+.27*(y+1)*.5))**2+(y*.99)**2);
   const at=(row*dropSize+col)*4,alpha=(1-smooth((edge-.28)/.72))*(.33+.67*smooth((y+.72)/1.42));
   pixels[at]=pixels[at+1]=pixels[at+2]=255;pixels[at+3]=Math.round(alpha*255);
  }
  const sprayMap=new T.DataTexture(pixels,dropSize,dropSize);
  sprayMap.minFilter=sprayMap.magFilter=T.LinearFilter;sprayMap.needsUpdate=true;
  const blade=new T.PlaneGeometry(.94,1.55).rotateX(Math.PI*.5),cross=blade.clone().rotateZ(Math.PI*.5);
  const spray=mergeGeometries([blade,cross])!;
  blade.dispose();cross.dispose();
  this.fordSpray=new RidgeSpray(spray,new T.MeshBasicMaterial({map:sprayMap,side:T.DoubleSide,opacity:.54,transparent:true,depthWrite:false}),WATER_CAP,'wild-ridge-ford-spray');
  this.root.add(this.leafSpray.mesh,this.fordSpray.mesh);
 }
 bindOpeningLitter(world:T.Object3D){this.forestBed=world.getObjectByName('R11 | additional grounded forest litter');}
 async installTerrain(world:T.Object3D,slice?:WorkSlice){
  this.forestBed=world.getObjectByName('R11 | additional grounded forest litter');
  if(cedarCarpet)this.bed=world.getObjectByName('Cedar exit leaf carpet');
  if(!ridgePolish()||!integration)return;
  if(slice&&bakedGround){
   this.approachHeights.push(...bakedGround.approach.map(values=>interpGround(values,-.19,1.23)));
   this.bankPaths.push(...bakedGround.banks.map(({values,...site})=>({...site,born:null,ground:interpGround(values,0,1)})));
   performance.mark('wr-wildlife-prebaked');
   Object.assign(globalThis,{__wrWildlifeBaked:bakedGround});
   return;
  }
  const collected:GroundData={approach:[],banks:[]};
  performance.mark('wr-wildlife-sampling');
  const ground=slice?groundSamplerSliced(world,slice):groundSampler(world),e=this.animals[0],half=sample(e.at).half+2.8;
  const path=async (at:(p:number)=>readonly[number,number],from:number,to:number):Promise<number[]>=>{
   const count=25,values:number[]=[];
   for(let i=0;i<count;i++){const budget=slice?.();if(budget)await budget;const [d,u]=at(from+(to-from)*i/(count-1));values.push(await ground(d,u));}
   return values;
  };
  for(let i=0;i<this.deer.length;i++){const values=await path(p=>[deerD(e.at,i,p),deerX(p,e.direction,half)],-.19,1.23);collected.approach.push(values);this.approachHeights.push(interpGround(values,-.19,1.23));}
  const c=integration.ford;
  // Find a gently sloped, actual wetted bank outside the maximum tire envelope.
  // Run away farther toward the bank, never across the marked rally line.
  const targets=c.creek.crossingWidth!.centers;
  for(const [i,z0] of targets.entries()){
   let choice:{at:number;u:number;side:number;score:number}|undefined;
   for(let dz=-14;dz<=16;dz+=3){
    const at=stationAtZ(c.z+z0+dz),r=sample(at);
    const water=c.y+c.creek.waterHead-c.creek.waterDrop*(r.z-c.z);
    for(const side of [-1,1]){
     const edge=(side<0?r.leftHalf:r.rightHalf)+r.shoulder;
     for(const extra of [1.6,2.5,3.4]){
      const u=side*(edge+extra);const budget=slice?.();if(budget)await budget;const y=await ground(at,u);
      const dy=y-water;
      if(dy<-.08||dy>.80||Math.abs(await ground(at+2,u+side*2)-y)>1.3)continue;
      const worldPoint=point(at,u);
      const lx=worldPoint[0]-c.x,lz=worldPoint[2]-c.z;
      const center=c.creek.base+c.creek.bend*Math.sin(lz/c.creek.length)+.38*c.creek.bend*Math.sin(lz/(c.creek.length*.55));
      const cw=c.creek.width*(1+.13*Math.sin(lz*.024)+.1*Math.sin(lz*.013))+2.25;
      const bank=Math.abs(Math.abs(lx-center)-cw);
      const score=bank+3*Math.abs(dy-.18)+extra*.22+Math.abs(dz)*.035+Number(side===(i===0?-1:1))*.12;
      if(bank<2.45&&(!choice||score<choice.score))choice={at,u,side,score};
     }
    }
   }
   if(choice){
    const {at,u,side}=choice;
    const values=await path(p=>[at+p*5.6,u+side*p*11],0,1);
    const site={at,u,side,kind:i===1?'egret' as const:'deer' as const,actor:i===2?1:0};
    collected.banks.push({...site,values});this.bankPaths.push({...site,born:null,ground:interpGround(values,0,1)});
   }
  }
  if(slice)Object.assign(globalThis,{__wrWildlifeCapture:collected});
 }
 private updateBanks(d:number,time:number){
  if(this.egret)this.egret.root.visible=false;
  for(const site of this.bankPaths){
   const i=site.actor;
   if(d<site.at-145||d>site.at+42)continue;
   if(d>site.at-(site.kind==='egret'?25:38)&&site.born===null)site.born=time;
   const age=site.born===null?0:Math.max(0,time-site.born), travel=clamp((age-.34)/1.52);
   if(site.kind==='egret'){
    if(!this.egret||age>2.65)continue;
    const flight=Math.max(0,age-.17),p=point(site.at+flight*6,site.u+site.side*flight*6);
    const look=point(site.at+4+flight*6,site.u+site.side*(2+flight*6));
    this.egret.root.position.set(p[0],site.ground(0)+.016+flight*(1.2+flight*.65),p[2]);
    this.egret.root.rotation.set(-.11*smooth(flight/.5),Math.atan2(look[0]-p[0],look[2]-p[2]),Math.sin(flight*3)*.13);
    for(const [side,wing] of this.egret.wings.entries())wing.rotation.z=(side?1:-1)*(flight>0?Math.sin(flight*28)*.56:1.38);
    this.egret.root.visible=true;
    continue;
   }
   if(travel>=1)continue;
   const actor=this.banks[i];
   const p=point(site.at+travel*5.6,site.u+site.side*travel*11);
   const drink=(.87+.09*Math.sin(time*2.3+i))*(1-smooth(age/.28));
   actor.head.rotation.x=drink*.97;
   const q=point(site.at-.2+travel*5.6,site.u+site.side*(travel*11-1+2.6*smooth(age/.36)));
   const stride=travel>0?time*24:0;
   actor.root.position.set(p[0],site.ground(travel)+.014+Math.abs(Math.sin(stride))*.105,p[2]);
   actor.root.rotation.set(0,Math.atan2(q[0]-p[0],q[2]-p[2]),0);
   actor.root.scale.setScalar(i?.74:.87);
   actor.bodyMat.opacity=actor.legMat.opacity=1-smooth((travel-.80)/.2);
   actor.root.visible=true;
   for(let leg=0;leg<4;leg++)actor.legs[leg].rotation.x=travel>0?Math.sin(stride+Math.PI*(leg===1||leg===2?1:0))*.77:0;
  }
 }
 reset(){
  this.nearDepth=0;if(this.bed)this.bed.visible=false;
  for(const b of this.bankPaths)b.born=null;
  if(this.egret)this.egret.root.visible=false;
  this.stamp=0;this.last=-Infinity;this.previous=0;this.nextWater=-Infinity;this.encounterTime=0;
  for(const e of [...this.animals,...this.flock]){e.triggered=false;e.reactions.fill(null);}
  for(const row of [...this.deer,...this.banks]){row.root.visible=false;row.airborne=false;}
  this.birds.visible=false;this.birds.count=0;this.nearLeaves.visible=false;this.nearLeaves.count=0;this.nearAt=-Infinity;this.nearNow=0;this.nearSeed=0;this.leafSpray.reset();this.fordSpray.reset();this.slough.clear();
 }
 private trigger(e:Encounter,d:number,time:number,ahead:number){
  if(!e.triggered&&d>=e.at-ahead&&d<e.at-42){
   e.triggered=true;e.born=time;
  }
 }
 update(d:number,x:number,speed:number,time:number,reducedMotion=false,
        loads?:readonly number[],contacts?:readonly {surface:number[]|null}[]){
  if(d+15<this.previous||time<this.last)this.reset();
  if(this.bed)this.bed.visible=d>carpetStart-150&&d<carpetEnd+32;
  this.slough.update(d,time,reducedMotion);
  this.encounterTime=time;this.nearNow=time;
  this.birds.visible=false;this.birds.count=0;
  for(const row of [...this.deer,...this.banks]){row.root.visible=false;row.airborne=false;}
  const level=sample(d),dx=-Math.cos(level.heading),dz=-Math.sin(level.heading);
  const forwardX=-Math.sin(level.heading),forwardZ=Math.cos(level.heading);
  const advance=Math.max(0,d-this.previous);
  if(speed>6&&advance>.12){
   if((this.bed?.visible || (this.forestBed&&inExtraLitter(d))) && loads && contacts && advance<12){
    const peak=Math.max(...loads);
    if(peak>0 && time-this.last>=.078){
     this.last=time;
     for(let i=0;i<loads.length;i++){
      const at=contacts[i].surface;
      if(at && loads[i]>0)this.blast(false,d,x,speed,time,dx,dz,forwardX,forwardZ,i%2?1:-1,loads[i],at);
     }
    }
    const wheelLoad=(loads[0]+loads[1]+loads[2]+loads[3])*.25;
    if(speed>=30 && wheelLoad>.50 && time-this.nearAt>(this.nearDepth?1.30:.49)){
     this.nearAt=time;this.nearSeed++;this.nearDepth=wheelLoad;
     this.nearSide=Math.max(loads[0],loads[2])>Math.max(loads[1],loads[3])?-1:1;
    }
   }
   const leafA=leafCoverAt(level.z,x-.88),leafB=leafCoverAt(level.z,x+.88);
   if((leafA||leafB)&&speed>=45&&time-this.nearAt>.49){
    this.nearDepth=0;this.nearAt=time;this.nearSeed++;this.nearSide=leafA&&leafB?(this.nearSeed%2?1:-1):leafA?-1:1;
   }
   if((leafA||leafB)&&time-this.last>=.070){
    this.last=time;
    if(leafA)this.blast(false,d,x,speed,time,dx,dz,forwardX,forwardZ,-1);
    if(leafB)this.blast(false,d,x,speed,time,dx,dz,forwardX,forwardZ,1);
   }
   // Tire footprints determine spray; the dry riverbed bypass stays dry.
   if(time>=this.nextWater){
    const sideA=roadSurface(level.z,x-.88).audio===4,sideB=roadSurface(level.z,x+.88).audio===4;
    if(sideA||sideB){
     this.nextWater=time+.057;
     if(sideA)this.blast(true,d,x,speed,time,dx,dz,forwardX,forwardZ,-1);
     if(sideB)this.blast(true,d,x,speed,time,dx,dz,forwardX,forwardZ,1);
    }
   }
  }
  this.previous=d;
  this.updateBanks(d,time);
  loop:for(const e of this.animals){
   this.trigger(e,d,time,DEER_AHEAD);
   const lastReaction=Math.max(e.reactions[0]?.time??-Infinity,e.reactions[1]?.time??-Infinity);
   if(!e.triggered||d>e.at+(Number.isFinite(lastReaction)?115:20)||
    (time-e.born>PREP+CROSS*(ridgePolish()?1.23:1)+STAGGER&&time-lastReaction>3.3))continue;
   const elapsed=time-e.born;
   const half=sample(e.at).half+2.8;
   for(let i=0;i<this.deer.length;i++){
    const reaction=e.reactions[i],actor=this.deer[i];
    if(reaction){this.animateContact(actor,reaction,time,i);continue;}
    const staged=this.approachHeights.at(i);
    const progress=staged?(elapsed-PREP-i*STAGGER)/CROSS:progressAt(elapsed,i);
    if(progress>=(staged?1.23:1)||progress<-.19)continue;
    const walk=progress>0||staged?elapsed*17+i*.47:0;
    const offset=deerX(progress,e.direction,half),along=deerD(e.at,i,progress);
    const lift=.05+Math.abs(Math.sin(walk))*.12;
    const p=point(along,offset,lift);
    const shoulderBlend=staged?smooth((Math.abs(offset)-sample(along).half)/3):0;
    actor.head.rotation.x=0;
    const ground=p[1]+((staged?.(progress)??(p[1]-lift))-(p[1]-lift))*shoulderBlend;
    const q=point(along+.6,offset+e.direction*.9,.05);
    actor.root.position.set(p[0],ground,p[2]);
    actor.root.rotation.set(Math.sin(walk)*.05,Math.atan2(q[0]-p[0],q[2]-p[2]),0);
    actor.root.scale.setScalar(i?.88:1.04);actor.bodyMat.opacity=actor.legMat.opacity=staged?smooth((progress+.19)/.12)*smooth((1.23-progress)/.12):1;
    actor.root.visible=true;
    for(let leg=0;leg<4;leg++)actor.legs[leg].rotation.x=Math.sin(walk+Math.PI*(leg===1||leg===2?1:0))*.80;
   }
   break loop;
  }
  for(const e of this.flock){
   const ranch=e.at===ranchFlight,crest=e.at===crestFlight,authored=ranch||crest;
   const ahead=ranch?285:crest?Math.min(360,e.at-8125):BIRD_AHEAD;
   this.trigger(e,d,time,ahead);
   const rel=d-e.at,elapsed=time-e.born;
   // Reveal gradually while the flock is small and distant; clear smoothly off to the side.
   const reveal=smooth((rel+ahead)/(authored?95:145))*smooth((116-rel)/100);
   if(!e.triggered||reveal<=1e-6)continue;
   const approach=authored?clamp((rel+ahead)/(ahead+116)):clamp((rel+BIRD_AHEAD)/(BIRD_AHEAD+116)*.75+elapsed*.036);
   const waves=this.birds.geometry.getAttribute('wingPose') as T.InstancedBufferAttribute;
   for(let i=0;i<9;i++){
    const row=Math.floor((i+1)/2),side=i%2===1?-1:1;
    // Track the open road/valley ribbon instead of crossing the steep walls.
    const at=e.at-45+approach*171-row*6;
    const u=e.direction*Math.sin(approach*Math.PI*2)*2.15+side*row*1.18;
    const lift=16+approach*8+Math.sin(i*3)*1.85+row*.54;
    const p=authored?flightPath(ranch,approach,row,side):point(at,u,lift);
    const q=authored?flightPath(ranch,approach+.003,row,side):point(at+3,u+e.direction*Math.cos(approach*Math.PI*2)*.23,lift);
    pose.position.set(...p);
    const pitch=authored?-Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2])):.12;
    pose.rotation.set(pitch,Math.atan2(q[0]-p[0],q[2]-p[2]),e.direction*.18,authored?'YXZ':'XYZ');
    pose.scale.setScalar((1.26+unit(i+46)*.73)*reveal);pose.updateMatrix();this.birds.setMatrixAt(i,pose.matrix);
    waves.setXYZ(i,...ridgeWingPose(elapsed,i,reducedMotion));
   }
   this.birds.count=9;this.birds.visible=true;this.birds.instanceMatrix.needsUpdate=true;waves.needsUpdate=true;break;
  }
  this.leafSpray.draw(time,false);this.fordSpray.draw(time,true);
 }
 trafficAnimals(time:number,out:RoadProp[]){
  for(const e of this.animals){
   if(!e.triggered||time<e.born||time-e.born>PREP+CROSS+STAGGER)continue;
   const half=sample(e.at).half+2.8;
   for(let i=0;i<this.deer.length;i++){
    const p=progressAt(time-e.born,i);
    if(p<=0||p>=1||e.reactions[i])continue;
    out.push({...roadUse.animal,s:deerD(e.at,i,p),x:deerX(p,e.direction,half),
     speed:2.4/CROSS,vx:2*half*e.direction/CROSS,halfX:.446,halfZ:.048});
   }
  }
 }
 visitCollisionAnimals(add:(x:number,y:number,z:number)=>void){
  const live=this.animals.find(e=>e.triggered&&this.encounterTime-e.born>=0&&this.encounterTime-e.born<PREP+CROSS*1.23+STAGGER);
  if(!live)return;
  for(let i=0;i<this.deer.length;i++){
   const a=this.deer[i];
   if(live.reactions[i]||!a.root.visible)continue;
   add(a.root.position.x,a.root.position.y,a.root.position.z);
  }
 }
 /** Continuous test of the player bumper and a moving animal against their
  * combined width, over the complete physics step. A contacted animal
  * visibly carries momentum into a brief airborne pose, then gets away.
  */
 hitPlayer(fromD:number,fromX:number,d:number,x:number,time:number,speed?:number,fromTime=this.encounterTime){
  let chosen:Encounter|undefined,best=Infinity,index=0,atP=0,side:-1|1=1;
  for(const e of this.animals){
   if(!e.triggered||fromD>e.at+8||d<e.at-9)continue;
   const half=sample(e.at).half+2.8;
   for(let i=0;i<this.deer.length;i++){
    if(e.reactions[i])continue;
    const p0=progressAt(Math.max(fromTime,e.born)-e.born,i);
    const p1=progressAt(time-e.born,i);
    if(p0>=1||p1<=0)continue;
    const x0=deerX(p0,e.direction,half),x1=deerX(p1,e.direction,half);
    const gap0=fromD-deerD(e.at,i,p0),gap1=d-deerD(e.at,i,p1);
    const u0=fromX-x0,u1=x-x1;
    // Slab clipping in the relative-motion frame; both dimensions must overlap at the same instant.
    let lo=0,hi=1;
    for(let axis=0;axis<2;axis++){
     const a=axis?u0:gap0, b=axis?u1:gap1, limit=axis?playerHalf.x+.446:playerHalf.z+.048, delta=b-a;
     if(Math.abs(delta)<1e-7){if(Math.abs(a)>limit){lo=1;hi=0;break;}continue;}
     const enter=(-limit-a)/delta,exit=(limit-a)/delta;
     lo=Math.max(lo,Math.min(enter,exit));hi=Math.min(hi,Math.max(enter,exit));
    }
    if(lo>hi||lo>=best)continue;
    chosen=e;best=lo;index=i;atP=p0+(p1-p0)*lo;
    side=(x0+(x1-x0)*lo)-(fromX+(x-fromX)*lo)<0?-1:1;
   }
  }
  if(!chosen)return null;
  const d0=deerD(chosen.at,index,atP),half=sample(chosen.at).half+2.8;
  const x0=deerX(atP,chosen.direction,half);
  const approach=speed??Math.max(0,d-fromD)/Math.max(.01,time-fromTime);
  const force=clamp((approach-.85)/82);
  const vForward=3.2+force*23,vUp=2.18+force*3.36,flight=2*vUp/GRAVITY;
  const edge=sample(d0+vForward*flight).half+.65;
  const x1=clamp(x0+side*(1.3+force*4.2),Math.min(-edge,x0-.15),Math.max(edge,x0+.15));
  chosen.reactions[index]={time:fromTime+(time-fromTime)*best,d:d0,x:x0,vForward,
   vAcross:(x1-x0)/flight,vUp,flight,side};
  return {side,distance:fromD+(d-fromD)*best};
 }
 private animateContact(actor:ReturnType<typeof deerModel>,r:Reaction,time:number,index:number){
  const age=time-r.time;
  if(age<0)return;
  const air=Math.min(age,r.flight),recover=Math.max(0,age-r.flight);
  const airborne=age<r.flight;
  // Initial velocity is carried through the collision. Ground speeds
  // decelerate smoothly on landing before the deer regains its stride.
  const coast=(1-Math.exp(-recover*4.8))/4.8;
  const run=Math.max(0,recover-.19);
  const d=r.d+r.vForward*air+r.vForward*.31*coast+run*.7;
  const x=r.x+r.vAcross*air+r.vAcross*.15*coast+r.side*run*4.5;
  const fade=1-smooth((Math.abs(x)-sample(d).half-1.9)/2.3);
  if(fade<=.001)return;
  const a=point(r.d,r.x,.05),b=point(r.d+r.vForward*r.flight,r.x+r.vAcross*r.flight,.05);
  const arc=air*r.vUp-.5*GRAVITY*air*air;
  const q=point(d,x,.05);
  const cat=air/r.flight,walk=run*21+index*.65;
  // The vertical arc interpolates between two true surface anchors,
  // then the feet track the road grade continuously during the run-out.
  const ground=airborne?a[1]+(b[1]-a[1])*cat:q[1];
  const bound=airborne?0:Math.abs(Math.sin(walk))*.08*smooth(run/.18);
  actor.root.position.set(q[0],Math.max(q[1],ground+arc)+bound,q[2]);
  const turn=smooth(recover/.48);
  const heading=point(d+1-.85*turn,x+(.75*r.vAcross/Math.max(5,r.vForward))*(1-turn)+.75*r.side*turn);
  const lean=airborne?Math.sin(Math.PI*cat):0;
  actor.root.rotation.set(-.48*lean,Math.atan2(heading[0]-q[0],heading[2]-q[2]),r.side*.92*lean);
  actor.root.scale.setScalar(index?.88:1.04);actor.bodyMat.opacity=actor.legMat.opacity=fade;actor.airborne=airborne;
  actor.root.visible=true;
  for(let leg=0;leg<4;leg++)actor.legs[leg].rotation.x=airborne?
   (leg<2?-.83:.73)*lean:Math.sin(walk+Math.PI*(leg===1||leg===2?1:0))*.8*smooth(run/.16);
 }
 rockfallImpact(z:number,at:number,time:number,speed:number){this.slough.impact(z,at,time,speed);}
 /** Optional forecast for yielding traffic. */
 avoidanceSpeed(d:number,x:number,speed=0){
  let limit=Infinity;
  for(const e of this.animals){
   if(!e.triggered||d<e.at-110||d>e.at+5)continue;
   const half=sample(e.at).half+2.8,elapsed=this.encounterTime-e.born;
   for(let i=0;i<this.deer.length;i++){
    const progress=progressAt(elapsed,i);
    if(progress>=1||e.reactions[i])continue;
    const gap=deerD(e.at,i,progress)-d;
    if(gap< -2.4)continue;
    const t=Math.max(0,gap)/Math.max(16,speed);
    if(t>2.2)continue;
    const a=deerX(progress,e.direction,half);
    const b=deerX(progressAt(elapsed+t+.25,i),e.direction,half);
    const c=deerX(progressAt(elapsed+Math.max(0,t-.55),i),e.direction,half);
    const occupied=(Math.abs(x-a)<2&&gap<19)
      ||(x>=Math.min(b,c)-2&&x<=Math.max(b,c)+2);
    if(occupied)limit=Math.min(limit,Math.sqrt(2*15*Math.max(0,gap-5)));
   }
  }
  return limit;
 }
 /** A brief near-lens pass complements actual wheel spray. Leaves cross
  * mostly from the lower flanks; nothing is drawn over the HTML HUD. */
 presentNearLeaves(camera:T.PerspectiveCamera,enabled=true){
  const age=this.nearNow-this.nearAt,mesh=this.nearLeaves;
  mesh.visible=false;mesh.count=0;
  const load=this.nearDepth,duration=load?1.30:.49;
  if(!enabled||age<0||age>duration)return;
  camera.updateMatrixWorld();mesh.matrix.copy(camera.matrixWorld);mesh.matrixWorldNeedsUpdate=true;
  let count=0;
  const limit=load?Math.round(9+21*load):NEAR_LEAF_CAP;
  for(let i=0;i<limit;i++){
   const scatter=unit(i*13+this.nearSeed*31);
   const phase=load?(age-i*.014)/(.75+.18*scatter):(age-i*.006)/(.34+.064*scatter);
   if(phase<=0||phase>=1)continue;
   const inward=load?i%3===0:i%7===0;
   const side=(i%4===0?-1:1)*this.nearSide;
   const depth=2.52-phase*1.16,halfH=Math.tan(camera.fov*Math.PI/360)*depth,halfW=halfH*camera.aspect;
   const x=side*((.48+.61*scatter)*(1-phase)+phase*(inward?-.32:.86+scatter*.44));
   const y=load?-1.08+Math.sin(phase*Math.PI)*(.44+.53*scatter):-1.14+phase*(inward?2.26:1.65+scatter*1.1);
   pose.position.set(x*halfW,y*halfH,-depth);
   pose.rotation.set(1.4+phase*6+i*.31,scatter*6+phase*3.4,scatter*11+phase*4.2);
   const envelope=smooth(phase/.17)*smooth((1-phase)/.21);
   const size=(.065+scatter*.083)*envelope*(load?1+.95*load:1);
   pose.scale.setScalar(size);pose.updateMatrix();mesh.setMatrixAt(count,pose.matrix);
   mesh.setColorAt(count,color.setHex(leaves[i%leaves.length]));
   count++;
  }
  mesh.count=count;mesh.visible=count>0;
  if(count){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
 }
 private blast(water:boolean,d:number,x:number,speed:number,time:number,dx:number,dz:number,fx:number,fz:number,wetSide:number,load?:number,origin?:readonly number[]){
  const pool=water?this.fordSpray:this.leafSpray;
  const p=origin??point(d-1.05,x+wetSide*.87,water?.105:.16),strength=clamp(speed/35,.3,1.2);
  const count=load===undefined?(water?12:13):Math.ceil(5*load*clamp(speed/38,.2,1));
  for(let i=0;i<count;i++){
   const a=++this.stamp,r=unit(a),q=unit(a+1),side=wetSide||(r>.5?-1:1);
   const v=(water?4.4+q*6.2:3.4+q*5.9)*strength;
   const across=side*(water?3.0+r*7.6:1.1+r*5.6)*strength;
   const along=speed*((water?.64:.72)+unit(a+13)*(water?.25:.21));
   const particle=pool.claim(time,water?.79+r*.23:.86+r*.46,a);
   particle.x=p[0]+dx*(r-.5)*.75;particle.y=p[1]+(origin?0.10:0);particle.z=p[2]+dz*(r-.5)*.75;
   particle.u=dx*across+fx*along;particle.w=dz*across+fz*along;particle.v=v;
  }
 }
 inspect(){return {bankWildlife:this.banks.filter(a=>a.root.visible).length,bankBird:this.egret?.root.visible??false,bankSites:this.bankPaths.map(s=>({at:s.at,u:s.u,kind:s.kind})),animals:this.deer.filter(d=>d.root.visible).length,airborne:this.deer.filter(d=>d.airborne).length,birds:this.birds.count,leaves:this.leafSpray.mesh.count,nearLeaves:this.nearLeaves.count,water:this.fordSpray.mesh.count,rockfall:this.slough.count};}
}
