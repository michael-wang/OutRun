import {stripAt} from './shoulder-zones';
import {accessHalf} from './network';
import {requiredAsset} from './required-asset';
import {dressGround} from './shoulder-ground';
import {visible as showBlock} from './d12/spacing.js'
import {present,castBlock} from './d12/blocks'
import {shoulder as margin,taper} from './d12/island.js'
import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {highlands} from './highlands';
import {twinCreeks} from './twin-creeks';
import {harbourScene} from './harbour';
import {hillside,type Hillside} from './hillside';
import {alignBark,alignBasalt,featherCrown,smoothOrb} from './scenery-lod';
import {meadow} from './meadow';
import {camphor,type Camphor} from './camphor';
import {slopes,windbreak} from './windbreak';
import {mountainStation} from './mountain-station';
import {streetAtlas} from './tiles';
import {nightPier} from './night-pier';
import {strait} from './strait';
import type {Afterglow} from './afterglow';
import {streetPower} from './day';
import {kites} from './kites';
import {reflectionLayer} from './shower';
import type {Headlamps} from './headlamps';
import {stationRamps} from './places';
import {GAME_VERSION} from '../build-info';
import {Kit,onRoad,type Label} from './kit';
import {checkpoints,finish,laneWidth,opening,point,sample,turns} from './route';
import {lanes,guard,rim,guideOffset,gateFoot,frontage,localEdges,driveway,bridgePath,pathWidth,pathHeight,bridgeCycle,access,canopy,cycleway,bikeway,cycleWidth,crossingOpen,urbano} from './network';

const base=import.meta.env.BASE_URL+(import.meta.env.DEV?'content/homeward-d12/':'homeward-data/'+GAME_VERSION+'/');
const box=new T.BoxGeometry(1,1,1);
const flag=new T.BufferGeometry();
flag.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));flag.computeVertexNormals();
// Thousands of crowd and street instances share this smooth shape. Index
// matching vertices once, preserving the normals and UV seams of every face.
const orb=mergeVertices(new T.IcosahedronGeometry(.52,1));
// At the pier the distant heads and coats subtend only a few pixels.
// Keep every spectator and the same cell bounds in all three detail levels.
const distantSpectator=smoothOrb(new T.OctahedronGeometry(.65));
const solids=[box,new T.CylinderGeometry(.5,.5,1,9),orb,new T.ConeGeometry(.5,1,9),flag,box,new T.IcosahedronGeometry(.56,0),box];
// Small light boxes share one unlit instance batch per tile.
const lit=new T.MeshBasicMaterial(),evening=new T.MeshBasicMaterial();
const clay=new T.MeshLambertMaterial(),sail=new T.MeshLambertMaterial({side:T.DoubleSide});
const surfaces=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const color=new T.Color(),position=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4();
export function batches(parts:ArrayLike<number>,grove?:ReturnType<typeof windbreak>,trees?:Camphor,wild?:Hillside,compact=false){
 const geometry=grove?[...solids,grove.near]:[...solids];
 if(grove&&trees)geometry.push(trees.branches,trees.bush,trees.trunk);
 if(wild)geometry.push(...wild.near);
 // The bake also contains gold lanterns, boulders and boats in the orb batch.
 const type=(i:number)=>{
  const custom=trees?.type(parts,i);if(custom)return custom;
  const nature=wild?.type(parts,i);if(nature)return nature;
  if(!grove||parts[i]!==2||parts[i+5]<3||parts[i+2]>=-890||parts[i+2]<=-1750||
    parts[i+4]>=-2180||parts[i+4]<=-3220)return parts[i];
  const rgb=parts[i+1],green=(rgb>>8)&255;
  return green>(rgb>>16)&&green>(rgb&255)?8:2;
 };
 const root=new T.Group();
 const counts=geometry.map(()=>0),types=new Uint8Array(parts.length/12);
 const baseCount=geometry.length;
 let foundation=-1;
 for(let i=0;i<parts.length;i+=12){
  let id=type(i);
  // waterMain's wide approach girders and end piers sit below the asphalt.
  // The virtual camera travels inside them, crossing a solid face every 8 m.
  // Keep the boxes on the main camera and in shadows, out of the puddle pass.
  if(id===0&&parts[i+5]>20&&(parts[i+1]===0x948e83||parts[i+1]===0xbcb7a9)){
   if(foundation<0){foundation=geometry.length;geometry.push(box);counts.push(0)}
   id=foundation;
  }
  types[i/12]=id;counts[id]++;
 }
 // Dense crowds used to straddle the whole 400 m tile, including behind
 // the camera. Split only their small details for spatial culling and LOD.
 const cells=new Map<number,number>();
 if(compact&&counts[2]>=150){
  for(let j=0;j<types.length;j++){
   const i=j*12;
   if(types[j]!==2||Math.max(parts[i+5],parts[i+6],parts[i+7])>1.9)continue;
   const key=Math.floor(parts[i+2]/64)*1024+Math.floor(parts[i+4]/64);
   let slot=cells.get(key);
   if(slot===undefined){
    slot=geometry.length;cells.set(key,slot);geometry.push(orb);counts.push(0);
   }
   types[j]=slot;counts[slot]++;counts[2]--;
  }
 }
 const meshes=geometry.map((g,i)=>{
  if(!counts[i])return;
  const paint=i>=baseCount?clay:i>=12?wild!.materials[i-12]:i===11?trees!.timber:i>=9?trees!.leaf:i===8?grove!.material:
   i===4?sail:i===5?lit:i===7?evening:clay;
  const m=new T.InstancedMesh(g,paint,counts[i]);
  m.castShadow=m.receiveShadow=i===foundation||i!==5&&i!==7&&i<9;
  // At 224 × 128, individual heads and hands cost more than the entire
  // reflected street. Keep bodies, stalls, light boxes and vehicles.
  if(i===foundation)m.name='bridge-foundation';
  else if(i>=baseCount)m.name='small-crowd';
  else m.layers.enable(reflectionLayer);
  root.add(m);counts[i]=0;return m;
 });
 for(let i=0;i<parts.length;i+=12){
  const slot=types[i/12],id=slot===foundation?0:slot>=baseCount?2:slot,m=meshes[slot]!,j=counts[slot]++;
  position.fromArray(parts,i+2);scale.fromArray(parts,i+5);rotation.fromArray(parts,i+8);
  m.setMatrixAt(j,matrix.compose(position,rotation,scale));
  const rgb=parts[i+1];
  m.setColorAt(j,id>=12?wild!.stain(color,id,position.x,position.z,rgb):id>=9?trees!.tint(color,rgb,id):id===8?color.setHex(rgb<0x600000?0xa2c4db:0xffe6aa):color.setHex(rgb));
 }
 return root;
}
export function model(draw:(k:Kit)=>void){
 const parts:number[]=[];draw(new Kit(v=>parts.push(...v)));return batches(parts);
}
const faces=new Map<string,T.MeshBasicMaterial>();
const panel=new T.PlaneGeometry(1,1);
function label(a:Label){
 const vertical=a.h>a.w,key=a.text+a.color+vertical;
 let m=faces.get(key);
 if(!m){
  const c=document.createElement('canvas');c.width=vertical?112:512;c.height=vertical?440:112;
  const ctx=c.getContext('2d')!;
  ctx.fillStyle='#'+a.color.toString(16).padStart(6,'0');ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle='#fff3d9';ctx.lineWidth=4;ctx.strokeRect(6,6,c.width-12,c.height-12);
  ctx.fillStyle='#fff8e6';ctx.font='bold 72px "Microsoft JhengHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  if(vertical)[...a.text].forEach((v,i)=>ctx.fillText(v,56,14+(i+.5)*412/a.text.length,91));
  else ctx.fillText(a.text,256,60,470);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  m=new T.MeshBasicMaterial({map});faces.set(key,m);
 }
 const mesh=new T.Mesh(panel,m);mesh.position.set(a.x,a.y,a.z);mesh.scale.set(a.w,a.h,1);mesh.rotation.y=-a.angle;mesh.layers.enable(reflectionLayer);
 return mesh;
}
export class Surface{
 p:number[]=[];c:number[]=[];t:number[]=[];
 v(v:T.Vector3,col:number,m=1){
  this.p.push(v.x,v.y,v.z);color.setHex(col);this.c.push(color.r*m,color.g*m,color.b*m);
 }
 strip(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,col:number,m=1){
  const i=this.p.length/3;
  this.v(a,col,m);this.v(b,col,m);this.v(c,col,m);this.v(d,col,m);
  this.t.push(i,i+1,i+2,i+2,i+1,i+3);
 }
 build(material:T.Material=surfaces,uv?:number[]){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(this.t);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;return mesh;
 }
}
// Continue the auxiliary lane across the valley on a swept deck. Evaluate both
// edges in the same frame, including the backwards-built return ramp.
function stationFeeder(scene:T.Scene,root:Kit,asphalt:T.MeshLambertMaterial){
 const slab=new Surface(),wet=new Surface(),uv:number[]=[];
 for(const {at,dir,curve} of stationRamps()){
  const length=curve.getLength(),steps=Math.ceil(length/2.6);
  const cross=(t:number)=>{
   const center=curve.getPointAt(t),v=curve.getTangentAt(t);
   const right=new T.Vector3(-v.z,0,v.x).normalize().multiplyScalar(dir);
   const mix=T.MathUtils.smoothstep(t,.16,.94),w=2.37+1.28*mix;
   const edge=(x:number,y=0)=>{
    const p=center.clone().addScaledVector(right,x);p.y+=y;return p;
   };
   return {center,edge,w,mark:w-.15-.08*mix,s:at+dir*t*length};
  };
  let a=cross(0);
  for(let i=1;i<=steps;i++){
   const b=cross(i/steps);
   wet.strip(a.edge(-a.w),a.edge(a.w),b.edge(-b.w),b.edge(b.w),0x626970);
   const d=access(at,1)!;
   uv.push(a.s,d-a.w,a.s,d+a.w,b.s,d-b.w,b.s,d+b.w);
   for(const side of [-1,1]){
    const x=a.mark*side,y=b.mark*side;
    slab.strip(a.edge(x-.071,.04),a.edge(x+.071,.04),b.edge(y-.071,.04),b.edge(y+.071,.04),0xf3eace);
    slab.strip(a.edge(a.w*side,-.86),a.edge(a.w*side),b.edge(b.w*side,-.86),b.edge(b.w*side),0xa19c8d);
    if(side<0&&i<5)continue;
    root.beam(0x697a7d,a.edge(x,.71),b.edge(y,.71),.24);
    if(i%2===0||i===steps){
     const p=b.edge(y,.36);root.pole(0x657376,p.x,p.y,p.z,.17,.73);
    }
   }
   if(i%8===4){
    const p=b.center;root.pole(0xb1ac9c,p.x,p.y-5.44,p.z,1.54,9.44);
   }
   a=b;
  }
 }
 scene.add(slab.build(),wet.build(asphalt,uv));
}
type TurnOpening={from:number;to:number};
function roadway(scene:T.Scene,asphalt:T.MeshLambertMaterial,lamps:Headlamps,art:Afterglow|undefined,trees?:Camphor,compact=false,turn?:TurnOpening){
 const hardware=surfaces.clone(),boards=clay.clone();
 trees?.shade(hardware);
 lamps.receive(hardware,'hardware');lamps.receive(boards,'signs');
 const signs:Label[]=[],props:number[]=[];
 const root=new Kit(v=>props.push(...v),undefined,0,t=>signs.push(t));
 // Only the tiny roadside posts are local. Keep the road, continuous rails,
 // large signs and bridge structures available from every viewpoint.
 const clusters:T.InstancedMesh[]=[];
 function install(parts:number[],local=false){
  const group=batches(parts);
  for(const mesh of group.children)if(mesh instanceof T.InstancedMesh){
   if(mesh.material===clay)mesh.material=boards;
   if(local){mesh.computeBoundingSphere();clusters.push(mesh)}
  }
  scene.add(group);
 }
 const posts:number[]=[],small=new Kit(v=>posts.push(...v));
 const startOfRoad=-80;
 for(let lo=startOfRoad;lo<finish+120;lo+=400){
  if((lo-startOfRoad)%800===0&&posts.length){install(posts,true);posts.length=0}
  const surface=new Surface(),wet=new Surface(),uv:number[]=[];
  for(let s=lo;s<Math.min(finish+120,lo+400);s+=4){
   const e=s+4;
   const deck=opening(s),town=urbano(s),node=crossingOpen(s);
   const rightTurn=turn&&s>=turn.from&&s<turn.to;
   const from=lanes(s),to=lanes(e),r=from.edge,q=to.edge;
   const under=s>2524&&s<2552||s>=12960&&s<13230||s>=3896&&s<3920;
   const shade=under?.53:1;
   const strip=(a:number,b:number,c:number,d:number,y:number,col:number,dim=shade,z=y)=>{
    const paved=(s>=12000||art?.journey&&(s<2520||s>5180)||art?.harbour&&s>=2160&&s<4560)&&(col===0x535960||col===0x666868||col===0x666970||col===0x626970&&a!==b);
    if(paved)uv.push(s,a,s,b,e,c,e,d);
    (paved?wet:surface).strip(point(s,a,y),point(s,b,z),point(e,c,y),point(e,d,z),col,dim);
   };
   const line=(d:number,f:number,w:number,c:number,y=.028)=>strip(d-w,d+w,f-w,f+w,y,c);
   const tree=canopy(s);
   if(tree>0&&!trees){
    // Sample in world metres and share corner colours. No shadow maps are needed on touch devices.
    const width=42,base=surface.p.length/3;
    for(let z=0;z<=8;z++)for(let j=0;j<=width;j++){
     const x=(j/width*2-1)*r,u=s+z/2;
     const a=Math.sin(u*.54+x*1.1)+Math.cos(u*1.24-x*.5)+.86*Math.cos(u*2.6+x*1.8)+.7*Math.sin(u*.9+x*3.6);
     surface.v(point(u,x),0x535960,1-tree*(.245+.21*Math.tanh(a)));
     if(j===width||z===8)continue;
     const i=base+z*(width+1)+j;
     surface.t.push(i,i+1,i+width+1,i+width+1,i+1,i+width+2);
    }
   }else{
    // Keep the mesh seams on the painted lines through a twisting cross section.
    const bands=sample(s).bank||sample(e).bank?4:1;
    const a=r-margin(s),b=q-margin(e);
    for(let j=0;j<bands;j++){
     const x=j*2/bands-1,y=(j+1)*2/bands-1;
     strip(x*a,y*a,x*b,y*b,0,0x535960);
    }
   }
   for(const d of [-laneWidth,0,laneWidth]){
    const outside=from.branch&&d*from.branch.side>0;
    if(node||rightTurn&&d>=0||outside&&from.t>.99||d!==0&&taper(s)>.76)continue;
    if(s%12===0||outside&&from.t>.24)line(d+from.shift,d+to.shift,.087,taper(s)>.76?0xe6daba:0xfff8db);
   }
   for(const side of [-1,1]){
    const v=(a:number,b:number,c:number,d:number,y:number,col:number,z=y)=>strip(side*a,side*b,side*c,side*d,y,col,shade,z);
    const ramp=access(s,side),next=access(e,side);
    const mouth=ramp!==undefined&&next!==undefined;
    const stop=side>0&&s>=836&&s<1012;
    const service=side>0&&s>=14616&&s<14744;
    const local=frontage(s,side),lot=driveway(s,side);
    const school=side>0&&s>=bikeway.start&&s<bikeway.end;
    const shoulder=r-margin(s),target=q-margin(e);
    const limit=rim(s,side),endLimit=rim(e,side);
    if(from.extra>.1&&s%12===0)line(2*laneWidth*side,2*laneWidth*side,.087,0xfff8db);
    if(tree>0)dressGround(surface,s,side,true);
    if(limit>r||endLimit>q){
     dressGround(surface,s,side);
     // A continuous low lip makes the sand's edge legible between bollards.
     if(present(s,side)&&stripAt(s+2,side)?.kind==='sand')
      v(limit,limit+.18,endLimit,endLimit+.18,.046,0xab9876,.076);
     v(limit,limit,endLimit,endLimit,-1.2,0x90704a,0);
    }
    if(side===1&&s>=bridgePath.start&&s<bridgePath.end){
     const a=bridgeCycle(s),b=bridgeCycle(e),y=pathHeight(s),z=pathHeight(e);
     const start=pathWidth(s),end=pathWidth(e);
     const path=(i:number,j:number,u:number,w:number,c:number)=>surface.strip(
      point(s,a+i*start,y+u),point(s,a+j*start,y+w),point(e,b+i*end,z+u),point(e,b+j*end,z+w),c);
     if(s<15496)v(r,a+2.2*start,q,b+2.2*end,-.045,0xa49c89);
     path(-2.78,2.2,0,0,0xbbb9a7);
     path(-2.08,2.08,.02,.02,0x278d92);
     path(2.2,2.2,-1.7,0,0xb5ada1);
     for(const x of [-1.94,1.94])path(x-.07,x+.07,.04,.04,0xf6f2d7);
     if(s%8===0)path(-.07,.07,.04,.04,0xffcb53);
     for(const h of [.52,1.21])path(2.11,2.11,h,h+.12,0xf1ebd2);
     onRoad(small,s,a+2.11*start,y).pole(0x356a78,0,.66,0,.14,1.36);
    }
    v(shoulder,r,target,q,.005,0x666868);
    if(!node&&!(rightTurn&&side>0)&&(!mouth||from.t>.42)){
     line((shoulder-.12)*side,(target-.12)*side,.087,side<0?0xffb740:0xfffce2,.038);
    }
    v(r,r,q,q,-.44,0x989688,0);
    if(town||school){
     const width=side<0?(s<2112?16.8:14.1):school?cycleway(s)+2:16.2;
     const end=school?cycleway(e)+2:width;
     v(r,width,q,end,-.05,0xc4bca9);
     v(width,width,end,end,-.05,0x988c7b,-2.66);
     if(school){
      const a=cycleWidth(s),b=cycleWidth(e);
      v(width-.61-2.76*a,width-.61,end-.61-2.76*b,end-.61,.014,0x588e85);
      if(a>.18)line(width-.66-2.66*a,end-.66-2.66*b,.073,0xe1e3c7);
     }
    }else if(!deck&&s<finish+120)v(limit,limit+3,endLimit,endLimit+3,-.06,0xa39d81,-.73);
    if(mouth){
     const w=accessHalf;
     v(ramp-w,ramp-w,next-w,next-w,-1.12,0x8c8376,.015);
     v(ramp+w,ramp+w,next+w,next+w,-1.12,0x8c8376,.015);
     v(ramp-w,ramp+w,next-w,next+w,.016,0x626970);
     if(from.t>.54&&!node&&!rightTurn){
      line((ramp-w+.15)*side,(next-w+.15)*side,.071,0xe9e3cd);
      line((ramp+w-.15)*side,(next+w-.15)*side,.071,0xf3eace);
      if(from.branch?.drop===14744){
       // Chevron hatching opens towards the fork and points into the merge.
       const join=s>=from.branch.join;
       if(s%8===0&&ramp-w-shoulder>1.15){
        const x=shoulder+.24,y=next-w-.24;
        const a=join?e-1:s,b=join?s:e-1;
        surface.strip(point(a,x,.057),point(a+.52,x,.057),point(b,y,.057),point(b+.52,y,.057),0xefe7d6);
       }
      }else if(s%16===0&&from.t<.995)v(shoulder+.32,ramp-w-.24,target+.32,next-w-.24,.046,0xeae5ce);
     }
     if(from.t>.8&&!node&&s%20===0&&!guard(s,side)&&!rightTurn){
      const a=onRoad(small,s,side*(r+.26));
      a.pole(0xe79544,0,.42,0,.135,.82);
      a.pole(0xfff5d4,0,.63,0,.142,.16);
     }
    }
    if(stop){
     const w=(u:number)=>14.9+3.85*(T.MathUtils.smoothstep(u,836,899)-T.MathUtils.smoothstep(u,949,1012));
     v(14.8,w(s),14.8,w(e),.017,0x737371);
     if(s%8===0)line(15,15,.09,0xffd458,.045);
    }
    if(node){
     v(r,side>0?21:16,q,side>0?21:16,.024,0x666970);
    }
    if(local){
     const a=localEdges(s,local),b=localEdges(e,local);
     const {start,end,shops}=local;
     // The entry is flush with the shoulder. A short island separates through
     // traffic from the house fronts while still leaving both ends open.
     v(a.inner,a.outer,b.inner,b.outer,.013,0x626970);
     v(a.outer,a.outer,b.outer,b.outer,-2.15,0x968a79,.013);
     if(a.inner>r||b.inner>q){
      v(r,a.inner,q,b.inner,.015,shops?0x968f81:0x81904a);
      if(s>=start+44&&e<=end-44){
       v(r,r+.18,q,q+.18,.015,0xddd7be,.107);
       v(a.inner-.16,a.inner,b.inner-.16,b.inner,.116,0xede0be,.016);
      }
     }
     if(a.outer-a.inner>1){
      line(side*(a.outer-.17),side*(b.outer-.17),.062,0xefe7d8,.035);
      if(s>=start+44&&e<=end-44&&s%12===0){
       line(side*(a.inner+a.outer)/2,side*(b.inner+b.outer)/2,.06,0xe9ce88,.035);
      }
     }
     if(s===start+40||e===end-40){
      const tip=onRoad(small,s,side*(r+.12));
      tip.pole(0xe68430,0,.48,0,.18,.92);
      tip.pole(0xffefcf,0,.64,0,.19,.19);
     }
    }else if(lot){
     // Sweep the mouth out round the two corners of the private entrance.
     const reach=(u:number)=>.1+3.6*T.MathUtils.smoothstep(lot.width-Math.abs(u-lot.s),0,lot.width*.5);
     const reach0=reach(s)+5.5*taper(s),reach1=reach(e)+5.5*taper(e);
     v(r,r+reach0,q,q+reach1,.014,taper(s)>.02?0xab9c82:0x666970);
     v(r+reach0,r+reach0,q+reach1,q+reach1,-1.52,0xb29d84,.014);
    }else if(present(s,side)){
     if(showBlock(s))castBlock(surface,s,side)
    }else if(guard(s,side)){
     const rail=limit+.1,rail2=endLimit+.1,h=deck?.31:.53;
     v(rail,rail,rail2,rail2,.03,deck?0x898987:0xa3a8a4,h);
     v(rail,rail,rail2,rail2,deck?.87:.53,deck?0xc24834:0xd5d2bd,deck?1:.71);
     v(rail,rail+.28,rail2,rail2+.28,deck?1:.71,0xeee0c8);
     if(s%12===0){
      const post=onRoad(small,s,rail*side);
      post.box(0x746858,0,.52,0,.13,.96,.15);
      if(s>11800&&s<15240){
       post.box(0x425057,0,.98,0,.29,.48,.14);
       post.box(side>0?0xfff2d1:0xffb523,0,.99,.084,.24,.32,.048);
      }else if(s%36===0)post.box(0xf0ca5b,0,1.04,0,.21,.27,.17);
     }
    }else if(!node&&!mouth&&!service&&!deck&&s<finish){
     // Flush kerb cuts at the arcades, garages and temple forecourt.
     if(town&&((side>0&&!school)||(side<0&&s>=17796&&s<17824)))continue;
     v(r,r+.26,q,q+.26,.016,0xddd8c5,.124);
    }
   }
   if(Math.abs(s-finish)<4||s===0||!art&&checkpoints.some(d=>Math.abs(d-s)<2)){
    const w=r-laneWidth;
    for(let i=0;i<30;i++)strip(-w+i*w/15,-w+(i+1)*w/15,-w+i*w/15,-w+(i+1)*w/15,.055,i%2?0xfaf5d8:0x38404b);
   }
  }
  scene.add(surface.build(hardware));
  if(uv.length)scene.add(wet.build(asphalt,uv));
 }
 for(const s of [...checkpoints,finish]){
  const a=onRoad(root,s),last=s===finish;
  if(art?.journey&&last)continue;
  if(art&&!last){
   const grid=new Surface(),w=lanes(s).edge-laneWidth;
   const edge=(i:number,j:number)=>point(s+(j-1)*.68,(i/24*2-1)*w,.056);
   for(let j=0;j<2;j++)for(let i=0;i<24;i++)
    grid.strip(edge(i,j),edge(i+1,j),edge(i,j+1),edge(i+1,j+1),(i+j)%2?0xfff5d7:0x133654);
   scene.add(grid.build(hardware));continue;
  }
  const left=gateFoot(s,-1),right=gateFoot(s,1);
  for(const x of [-left,right]){
   const foot=onRoad(root,s,x);
   const height=8.48+a.p.y-foot.p.y;
   foot.box(0x20565b,0,height/2,0,.72,height,.95);
  }
  a.box(last?0xb63d32:0x176352,(right-left)/2,8.3,0,left+right+.72,2.18,1.22);
  a.sign(last?'白燈港　FINISH':'通過點　'+(checkpoints.indexOf(s)+1),last?0xb63d32:0x176352,0,8.31,.63,10,2.08);
 }
 for(const [s,len,deg] of turns){
  if(Math.abs(deg)/len<.185)continue;
  const side=deg>0?-1:1;
  for(let j=-1;j<=3;j++){
   const station=s+j*len*.122;
   if(driveway(station,side))continue;
   const a=onRoad(root,station,guideOffset(station,side),0,-.19*side);
   a.box(0x63655d,0,1.3,0,.16,2.6,.15);
   a.box(0xfac044,0,2.24,0,1.74,1.65,.1);
   for(const v of [-1,1])a.beam(0x2b3234,a.at(side*.38,2.24+.63*v,.086),a.at(-side*.38,2.24,.086),.26,.07);
  }
 }
 for(const [s,msg] of [[6840,'連續急彎'],[7335,'右髮夾彎'],[9040,'右急彎　↱'],[10460,'右急彎　↱'],[11840,'下坡急彎'],[13514,'左急彎　↰'],[18480,'右急彎　↱'],[19030,'連續左彎'],[19450,'左髮夾彎']] as const){
  const a=onRoad(root,s,rim(s,1)+2.91);
  a.box(0x526463,0,2.02,0,.15,4.02,.18);a.sign(msg,0xa04024,0,4.34,.18,6.9,1.75);
 }
 stationFeeder(scene,root,asphalt);
 if(posts.length)install(posts,true);
 install(props);
 for(const a of signs){
  const face=label(a);lamps.receive(face.material,'panel');scene.add(face);
 }
 return (p:T.Vector3)=>{
  // Only reflector posts and driveway bollards. Even the widest one
  // covers less than half a pixel from 650 m on the phone.
  for(const mesh of clusters)mesh.visible=mesh.boundingSphere!.distanceToPoint(p)<(compact?650:1500);
 };
}
interface Tile{key:string;offset:number;art?:number;x:number;z:number;count:number}
export function tileIndex(tiles:Tile[],survey:Float32Array){
 const index=new Map<string,Float32Array>();
 let end=0;
 for(const {key,offset,count,art=0} of tiles){
  if(offset!==end||!Number.isInteger(count)||count<0||art%12||art<0||index.has(key))
   throw Error('回帆線地圖與景物索引不符，請重新烘焙');
  end+=count*12+art;
  index.set(key,survey.subarray(offset,end));
 }
 if(!end||end!==survey.length)throw Error('回帆線景物資料不完整，請重新載入');
 return index;
}
interface Atlas{wheelStart?:number;fleetStart?:number;lettering?:Label[];tiles:Tile[];labels:Label[];river:number[][];rotors:number[][];anchors:number[];gzip?:Record<string,number>}
function turbines(scene:T.Scene,rotors:number[][]){
 const hubs=rotors.map(([x,y,z,angle,r])=>{
  const frame=new T.Group();frame.position.set(x,y,z);frame.rotation.y=-angle;
  const hub=model(k=>{
   k.orb(0xf5efdd,0,0,0,5.8,5.8,5.8);
   for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3;
    const pt=(v:number)=>k.at(-r*Math.sin(a)*v,r*Math.cos(a)*v,.6*v);
    k.beam(0xf4f3e8,pt(0),pt(.43),2.7,1.32);
    k.beam(0xfbfbf2,pt(.42),pt(.91),1.75,.8);
    k.beam(0xef633c,pt(.9),pt(1),1.32,.66);
   }
  });
  frame.add(hub);scene.add(frame);return hub;
 });
 return (elapsed:number)=>hubs.forEach((hub,i)=>{hub.rotation.z=1.44*i-elapsed*(.81+.043*i)});
}
async function load(file:string,signal?:AbortSignal){
 const r=await fetch(base+file,{cache:'no-store',signal});
 if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('回帆線地圖載入失敗 '+file+' (HTTP '+r.status+')');
 return r;
}
export function loadAtlas(signal:AbortSignal):Promise<Atlas>{
 return requiredAsset(signal,async()=>{
  const atlas=await (await load('atlas.json',signal)).json();
  if(!Array.isArray(atlas?.tiles)||!atlas.tiles.length||!Array.isArray(atlas.labels)||
     !Array.isArray(atlas.lettering)||!Array.isArray(atlas.river)||
     !Array.isArray(atlas.rotors)||!Array.isArray(atlas.anchors))throw Error('回帆線地圖索引不完整');
  return atlas;
 });
}
async function binary(name:string,bytes?:number,signal?:AbortSignal){
 if(bytes){
  try{
   const response=await load(name+'.bin.gz',signal);
   // Vite serves .gz with Content-Encoding, so fetch already decoded it.
   // A plain static file server may instead send the gzip stream unchanged.
   const decoded=response.headers.get('content-encoding')==='gzip'
    ?response:new Response(response.body!.pipeThrough(new DecompressionStream('gzip')));
   const buffer=await decoded.arrayBuffer();
   if(buffer.byteLength!==bytes)throw Error('Unexpected survey length');
   return new Float32Array(buffer);
  }catch(e){
   signal?.throwIfAborted();
   // A partial bake or a browser without stream support can still use raw data.
   console.warn('回帆線改用未壓縮資料',name,e);
  }
 }
 const buffer=await (await load(name+'.bin',signal)).arrayBuffer();
 if(bytes&&buffer.byteLength!==bytes)throw Error('回帆線資料長度不符 '+name);
 return new Float32Array(buffer);
}
export async function loadWorldData(atlas:Atlas,journey:boolean,signal:AbortSignal){
 const gzip=journey?atlas.gzip:undefined;
 const [raw,far,survey]=await Promise.all([
  binary(journey?'journey-land':'land',gzip?.['journey-land'],signal),
  binary('far',gzip?.far,signal),
  journey?binary('journey',gzip?.journey,signal):null
 ]);
 return {atlas,raw,far,packed:survey?tileIndex(atlas.tiles,survey):undefined};
}
export function world(scene:T.Scene,asphalt:T.MeshLambertMaterial,lamps:Headlamps,data:Awaited<ReturnType<typeof loadWorldData>>,look?:Afterglow,turn?:TurnOpening){
 const {atlas,raw,far,packed}=data;
 const pier=look?.journey?nightPier(scene,model):undefined;
 const detail=look?strait(scene,model):undefined;
 if(look?.journey){
  if(!atlas.lettering)throw new Error('請重新執行 npm run dev:homeward 載入全線美術');
  atlas.labels.push(...atlas.lettering);
 }else atlas.tiles=atlas.tiles.filter(t=>t.count>0);
 const station=look?.station?mountainStation(scene,model,atlas.labels,label):undefined;
 const compact=!!look&&matchMedia('(pointer: coarse)').matches;
 const grove=look?windbreak(scene,raw,compact):undefined;
 const faces=look?.journey?streetAtlas(atlas.labels,compact):undefined;
 const terrain=look?slopes(look):surfaces;
 const trees=look?.canopy?camphor(scene,look,compact):undefined;
 trees?.shade(terrain);
 const wild=trees&&look?.journey?hillside(trees,compact,look.uniforms.grit.value):undefined;
 const herbs=trees?meadow(scene,raw,trees,compact):undefined;
 // Switch shared geometry on distant scenery batches. Instance transforms, tint
 // and bounds remain valid, and the tile still owns and recycles its buffers.
 const proxies=look?new Map([
  [solids[2],smoothOrb(new T.IcosahedronGeometry(.56,0))],
  [grove!.near,grove!.far],
  [solids[1],new T.CylinderGeometry(.5,.5,1,5)],
  [solids[3],new T.ConeGeometry(.5,1,5)],
 ]):undefined;
 if(trees){
  proxies?.set(trees.branches,trees.distantLeaves.clone());
  proxies?.set(trees.bush,trees.distantLeaves);
  proxies?.set(trees.trunk,trees.distantTrunk);
 }
 wild?.near.forEach((g,i)=>proxies?.set(g,wild.far[i]));
 const treeLimit=compact?490:755;
 if(grove)featherCrown(grove.material,grove.far,treeLimit);
 if(trees){
  featherCrown(trees.leaf,trees.distantLeaves,treeLimit);
  alignBark(trees.trunk,trees.distantTrunk,trees.timber,treeLimit);
 }
 if(wild){
  featherCrown(wild.materials[0],wild.far[0],treeLimit);
  alignBasalt(wild.near[3],wild.far[3],wild.materials[3],treeLimit);
 }
 const originals=new Map(proxies&&Array.from(proxies,([from,to])=>[to,from]));
 const farmModel=(draw:(k:Kit)=>void)=>{
  // Share the verge foliage and rice materials with the existing field tiles.
  const parts:number[]=[];draw(new Kit(v=>parts.push(...v)));
  return batches(parts,grove,trees,wild,compact);
 };
 const farms=look?.journey?twinCreeks(scene,farmModel,label,compact):undefined;
 const ridge=look?.journey?highlands(scene,farmModel,atlas.labels,compact):undefined;
 const wind=turbines(scene,atlas.rotors),festival=kites(scene,atlas.anchors);
 let quay:ReturnType<typeof harbourScene>|undefined;
 if(look?.harbour&&atlas.fleetStart!==undefined){
  const fleet=batches(far.subarray(atlas.fleetStart));scene.add(fleet);
  quay=harbourScene(scene,fleet,atlas.labels,model,label);
 }
 const skyline=batches(quay?far.subarray(0,look?.journey?atlas.wheelStart:atlas.fleetStart):far,wild?grove:undefined,wild?trees:undefined,wild);skyline.traverse(m=>m.layers.disable(reflectionLayer));
 scene.add(skyline);
 const roadside=roadway(scene,asphalt,lamps,look,trees,compact&&!!look?.journey,turn);
 const river=new Surface();
 for(let j=1;j<atlas.river.length;j++){
  const [x,y,z,w]=atlas.river[j-1],[u,v,k,r]=atlas.river[j];
  river.strip(new T.Vector3(x,y,z+w),new T.Vector3(x,y,z-w),new T.Vector3(u,v,k+r),new T.Vector3(u,v,k-r),0x4f9b98);
 }
 scene.add(river.build());
 // Low resolution horizon tiles are almost always seen together. Keep the
 // detailed cuttings separate so the frustum can still reject the next valley.
 const horizonTiles=new Map<number,Surface>();
 for(let i=0;i<raw.length;){
  const nv=raw[i++],ni=raw[i++];
  const group=look?.journey&&nv<930;
  const key=100*Math.floor(raw[i]/1200)+Math.floor(raw[i+2]/1200);
  const a=group?horizonTiles.get(key)??new Surface():new Surface();
  const first=a.p.length/3;
  for(let j=0;j<nv;j++,i+=4)a.v(position.fromArray(raw,i),raw[i+3]);
  for(let j=0;j<ni;j++)a.t.push(first+raw[i++]);
  if(group)horizonTiles.set(key,a);else scene.add(a.build(terrain));
 }
 for(const tile of horizonTiles.values())scene.add(tile.build(terrain));
 horizonTiles.clear();
 const live=new Map<string,T.Group>(),loading=new Map<string,Promise<void>>();
 let failures=0;
 const dist=(t:Tile,p:T.Vector3)=>Math.hypot(t.x-p.x,t.z-p.z);
 function request(t:Tile){
  if(live.has(t.key))return Promise.resolve();
  if(loading.has(t.key))return loading.get(t.key)!;
  const promise=(packed?Promise.resolve(packed.get(t.key)!):binary(t.key)).then(v=>{
   const g=batches(v,grove,trees,wild,compact&&!!look?.journey);g.name=t.key;
   if(t.x>0&&t.x<1280&&t.z< -4000&&t.z> -4800)trees?.plant(v,g);
   const writing=atlas.labels.filter(a=>Math.abs(a.x-t.x)<=200&&Math.abs(a.z-t.z)<=200);
   if(faces&&writing.length)g.add(faces(writing));
   else for(const a of writing)g.add(label(a));
   scene.add(g);live.set(t.key,g);
  }).catch(e=>{failures++;throw e}).finally(()=>loading.delete(t.key));
  loading.set(t.key,promise);return promise;
 }
 let last=-1000;
 const lastPosition=new T.Vector3();
 return {
  farmModel,
  async warmTimber(renderer:T.WebGLRenderer,camera:T.Camera){
   if(!trees)return;
   // Starts above the camphor grove first see this instanced shader beyond
   // the gallery. Match the tile's per-instance colours without loading it.
   const trunk=new T.InstancedMesh(trees.distantTrunk,trees.timber,1),verge=trees.vergeSample();
   trunk.setColorAt(0,new T.Color());
   try{await renderer.compileAsync(new T.Group().add(trunk,verge),camera,scene)}
   finally{trunk.dispose();verge.dispose()}
  },
  async warmReflections(compile:(group:T.Group)=>Promise<unknown>){
   // Reuse the real materials without pulling the tea hills or pier tiles into memory.
   const group=new T.Group(),seen=new Set<T.Material>();
   function instance(geometry:T.BufferGeometry,material:T.Material){
    const mesh=new T.InstancedMesh(geometry,material,1);
    mesh.setColorAt(0,new T.Color());group.add(mesh);seen.add(material);
   }
   if(wild)instance(wild.near[1],wild.materials[1]);
   instance(flag,sail);
   scene.traverse(o=>{
    if(!(o instanceof T.Mesh)||!o.layers.isEnabled(reflectionLayer)||
       !(o.material instanceof T.MeshBasicMaterial)||seen.has(o.material))return;
    if(o instanceof T.InstancedMesh&&o.instanceColor)instance(o.geometry,o.material);
    else if(o.material.map){group.add(new T.Mesh(o.geometry,o.material));seen.add(o.material);}
   });
   try{await compile(group)}
   finally{for(const m of group.children)if(m instanceof T.InstancedMesh)m.dispose()}
  },
  shadeFoliage(material:T.Material){trees?.shade(material);},
  shadeCar(car:T.Group){
   if(!trees)return;
   const seen=new Set<T.Material>();
   car.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
     if(seen.has(m)||!(m instanceof T.MeshStandardMaterial))continue;
     seen.add(m);trees.shade(m,true);
    }
   });
  },
  async ready(s:number,required?:T.Vector3){
   const p=point(s);
   await Promise.all(atlas.tiles.filter(t=>dist(t,p)<960||required&&dist(t,required)<720).map(request));last=-1000;
  },
  update(s:number,elapsed:number,showers:boolean,position?:T.Vector3){
   wild?.dusk(T.MathUtils.smoothstep(s,18750,21100));
   evening.color.setScalar(.15+1.35*streetPower(s,showers));
   pier?.(s,elapsed);wind(elapsed);festival(elapsed,s);herbs?.(s,elapsed);
   detail?.(s,elapsed);
   if(Math.abs(s-last)<30&&(!position||position.distanceToSquared(lastPosition)<900))return;
   quay?.(s);farms?.(s);ridge?.(s);grove?.update(s);trees?.update(s);station?.(s);
   last=s;const p=position??point(s),ahead=point(s+410);
   if(position)lastPosition.copy(position);
   roadside(p);
   for(const t of atlas.tiles){
    const d=dist(t,p),g=live.get(t.key);
    const pierTile=t.key==='-4_5'||t.key==='-3_5';
    if(!g||!g.parent){
     if(d<840||dist(t,ahead)<890){
      if(g)scene.add(g);
      else void request(t).catch(console.error);
     }
     if(!g)continue;
    }
    if(d>1480||!g.parent){
     // The hairpin briefly faces away from the finish pier. Keep only its
     // two dense batches detached if the road will return to view shortly.
     // They still count towards live memory and rejoin at the usual range.
     g.removeFromParent();
     if(pierTile&&dist(t,point(Math.min(finish,s+1850)))<890)continue;
     g.traverse(o=>{
      if(o instanceof T.InstancedMesh)o.dispose();
      if(o instanceof T.Mesh&&o.name==='街屋題字')o.geometry.dispose();
     });
     live.delete(t.key);
     continue;
    }
    if(proxies){
     // Hide detail only behind effectively opaque forest mist. The nearest
     // corner of a 400 m tile must still be more than 600 m away.
     if(trees)g.visible=s<4680||s>5410||d<910;
     const table=d>treeLimit?proxies:originals;
     const pierCrowd=compact&&pierTile;
     for(const m of g.children)if(m instanceof T.InstancedMesh){
      if(m.name==='camphor-verge')m.visible=d<(compact?430:535);
      if(m.name==='small-crowd'){
       if(!m.boundingSphere)m.computeBoundingSphere();
       const gap=m.boundingSphere!.distanceToPoint(p);
       m.geometry=pierCrowd&&gap>125?distantSpectator:gap>65?proxies.get(orb)!:orb;
      }else m.geometry=table.get(m.geometry)??m.geometry;
     }
    }
   }
  },
  inspect:()=>({loaded:live.size,loading:loading.size,failures,keys:[...live.keys()]})
 };
}
