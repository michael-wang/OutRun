import * as T from 'three';
import {halfForSide,point,sample,stationAtZ} from './canyon-road';
import {sample as previousSample} from './canyon-road-baseline';
import {cedarGrassExtra} from './cedar-grass-shoulder';
import {loadGroundHeight} from './wr-load-ground-index';

type PilotRole='canopy'|'mid'|'low';
type PilotPoint={s:number;margin:number;x:number;y:number;z:number;role:PilotRole;yaw:number;scale:number};
const midstoryEnabled=import.meta.env.DEV&&(import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1')&&typeof location!=='undefined'&&
 new URLSearchParams(location.search).get('a5CedarForest')==='2';
const pilotEnabled=import.meta.env.DEV&&(midstoryEnabled||import.meta.env.VITE_WR_R13_SCENIC_PILOT==='1');
const pilotData=pilotEnabled?Object.values(import.meta.glob<unknown>('../../content/stages/mountain/r13-scenic-right-bank.json',{eager:true,import:'default'}))[0]:undefined;
const pilotRoles=['canopy','mid','low'] as const;
const pilotLimits={canopy:3,mid:14,low:34};

function isPilotPoint(value:unknown):value is PilotPoint{
 if(!value||typeof value!=='object')return false;
 const p=value as PilotPoint;
 return pilotRoles.includes(p.role)&&[p.s,p.margin,p.x,p.y,p.z,p.yaw,p.scale].every(Number.isFinite)&&
  p.s>=7594&&p.s<=7784&&p.margin>=2.5&&p.margin<=19&&p.scale>=.45&&p.scale<=1.65;
}

// The generator's station and margin are nearest control samples. Recover the
// actual right-hand distance before creating an instance, including shoulders.
function projectPilotPoint(p:PilotPoint,rebase:(s:number)=>number){
 let lo=rebase(p.s)-10,hi=rebase(p.s)+10;
 const dist=(s:number)=>{const r=sample(s);return (p.x-r.x)**2+(p.z-r.z)**2;};
 for(let i=0;i<16;i++){
  const a=(2*lo+hi)/3,b=(lo+2*hi)/3;
  if(dist(a)<dist(b))hi=b;else lo=a;
 }
 const s=(lo+hi)/2,r=sample(s),asphalt=halfForSide(r,1);
 const lateral=-(p.x-r.x)*Math.cos(r.heading)-(p.z-r.z)*Math.sin(r.heading);
 const margin=lateral-asphalt-r.shoulder-cedarGrassExtra(r.z,1);
 return {s,r,asphalt,lateral,margin};
}

function mountCedarScenicPilot(world:T.Group,cedar:T.Object3D,parts:readonly T.InstancedMesh[],upper:T.BufferGeometry,soils:T.Mesh[],otherRoots:readonly T.Vector3[], midstory=false){
 const a4Mode=import.meta.env.VITE_WR_A4_ROUTE==='1'&&typeof location!=='undefined' ?
  new URLSearchParams(location.search).get('a4CedarAB') : null;
 const anchored=midstory||a4Mode==='B'||a4Mode==='C'||a4Mode==='D',extended=a4Mode==='C';
 const rebase=(s:number)=>anchored ? stationAtZ(previousSample(s).z) : s;
 const limits=[7600,7783,7680,7767].map(rebase);
 const source=pilotData as {points?:unknown}|undefined,points=Array.isArray(source?.points)?source.points.filter(isPilotPoint):[];
 const budgets=midstory?{canopy:0,mid:12,low:22}:pilotLimits;
 const stats={input:points.length,placed:{canopy:0,mid:0,low:0},overhead:0,faces:0,rejected:{} as Record<string,number>};
 const reject=(reason:string)=>{stats.rejected[reason]=(stats.rejected[reason]??0)+1;};
 if(!points.length){reject('missing or empty scene card');return stats;}
 const [bark,foliage]=parts,box=upper.boundingBox!;
 const radius=Math.hypot(Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),Math.max(Math.abs(box.min.z),Math.abs(box.max.z)));
 type Planted=ReturnType<typeof projectPilotPoint>&{p:PilotPoint;y:number;width:number;height:number};
 const placed:Planted[]=[];
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,35);
 const ground=(x:number,y:number,z:number)=>{ray.ray.origin.set(x,y+14,z);return loadGroundHeight(ray,soils);};
 for(const kind of pilotRoles){
  // Visit 16 m pockets in round-robin order so a dense generator pocket
  // cannot use the whole budget. Different offsets and scales stay authored.
  type Row=ReturnType<typeof projectPilotPoint>&{p:PilotPoint};
  const bins=new Map<number,Row[]>();
  for(const p of points){
   if(p.role!==kind)continue;
   const r=projectPilotPoint(p,rebase);
   if(r.s<limits[0]||r.s>limits[1]||r.margin<3.05||Math.abs(r.margin-p.margin)>4){reject('right verge envelope');continue;}
   const key=Math.floor((r.s-limits[0])/16),rows=bins.get(key)??[];
   rows.push({...r,p});bins.set(key,rows);
  }
  const clusters=[...bins.entries()].sort((a,b)=>a[0]-b[0]).map(([,rows])=>rows);
  const focus=(r:Row)=>Math.abs(r.s-limits[2]);
  for(const rows of clusters)rows.sort((a,b)=>focus(a)-focus(b)||b.p.scale-a.p.scale);
  let layer=0;
  while(stats.placed[kind]<budgets[kind]&&clusters.some(c=>c.length>layer)){
   for(const cluster of clusters){
    const q=cluster[layer];
    if(!q||stats.placed[kind]>=budgets[kind])continue;
    const {p,margin,r}=q;
    const clearance=kind==='canopy'?3.65:kind==='mid'?2.55:1.1;
    if(otherRoots.some(e=>Math.hypot(p.x-e.x,p.z-e.z)<clearance)||
       placed.some(e=>Math.hypot(p.x-e.p.x,p.z-e.p.z)<(kind==='low'?1.43:kind==='mid'?3.1:4.9))){reject('root spacing');continue;}
    const y=ground(p.x,p.y,p.z);
    if(y===undefined||Math.abs(y-p.y)>1.45||Math.abs(y-r.y)>13){reject('terrain support');continue;}
    const pad=kind==='canopy'?1.08:kind==='mid'?.72:.46;
    const surface=[ground(p.x-pad,y,p.z),ground(p.x+pad,y,p.z),ground(p.x,y,p.z-pad),ground(p.x,y,p.z+pad)];
    if(surface.some(h=>h===undefined||Math.abs(h-y)>.85*pad+.35)){reject('footprint slope');continue;}
    const width=Math.min((margin-.82)/radius,(kind==='canopy'?15.8:kind==='mid'?10.2:6.15)*p.scale);
    const height=(kind==='canopy'?15.3:kind==='mid'?4.0:1.2)*p.scale;
    if(width<(kind==='canopy'?8:2)){reject('foliage clearance');continue;}
    placed.push({...q,y:y-.075,width,height});stats.placed[kind]++;
   }
   layer++;
  }
 }
 if(!placed.length)return stats;
 const root=new T.Group();root.name='R13 scenic pilot | right woodland';
 world.add(root);cedar.attach(root);
 const src=foliage.material as T.MeshLambertMaterial;
 const leaf=new T.MeshLambertMaterial({map:src.map,color:0x829373,alphaTest:.43,side:T.DoubleSide});
 const barkSource=bark.material as T.MeshLambertMaterial;
 const stem=new T.MeshLambertMaterial({map:barkSource.map,color:0x91806b});
 type Pose={x:number;y:number;z:number;yaw:number;width:number;height:number;tone:number};
 const poses=(roles:readonly PilotRole[])=>placed.filter(e=>roles.includes(e.p.role)).map(e=>({
  x:e.p.x,y:e.y,z:e.p.z,yaw:e.p.yaw,width:e.width,height:e.height,
  tone:.77+.18*T.MathUtils.clamp((e.p.scale-.62)/.7,0,1),
 }));
 function batch(geometry:T.BufferGeometry,material:T.Material,name:string,rows:Pose[]){
  if(!rows.length)return;
  const out=new T.InstancedMesh(geometry,material,rows.length),pose=new T.Object3D(),color=new T.Color();
  rows.forEach((r,i)=>{
   pose.position.set(r.x,r.y,r.z);pose.rotation.y=r.yaw;pose.scale.set(r.width,r.height,r.width);
   pose.updateMatrix();out.setMatrixAt(i,pose.matrix);out.setColorAt(i,color.setRGB(r.tone,r.tone*1.04,r.tone*.95));
  });
  out.computeBoundingSphere();out.raycast=()=>{};out.name=name;root.add(out);
  stats.faces+=rows.length*(geometry.index?.count??geometry.attributes.position.count)/3;
 }
 batch(upper,leaf,'R13 scenic pilot | fern-height ground layer',poses(['low']));
 batch(upper,leaf,'R13 scenic pilot midstory | budget crowns',poses(['mid']));
 batch(bark.geometry,stem,'R13 scenic pilot | rooted high trees',poses(['canopy']));
 batch(foliage.geometry,leaf,'R13 scenic pilot high tree | budget crowns',poses(['canopy']));
 const high:Pose[]=[];
 for(const q of placed){
  if(q.p.role!=='canopy'||q.s>=limits[3])continue;
  const inset=Math.min(extended?5.5:4.25,q.margin*(extended?.49:.36));
  const width=Math.min(23,(q.lateral-inset-q.asphalt+(extended?3.7:1.9))/radius);
  const size=radius*width;
  const roadTop=Math.max(...[-size,-size*.5,0,size*.5,size].map(d=>sample(q.s+d).y));
  const y=Math.max(roadTop+8.9,q.y+q.height*.52);
  if(y>q.y+q.height*.90||size<q.lateral-inset-q.asphalt-.4)continue;
  const [x0,,z0]=point(q.s,0),[x1,,z1]=point(q.s,1);
  high.push({x:q.p.x-(x1-x0)*inset,y,z:q.p.z-(z1-z0)*inset,
   yaw:q.p.yaw+1.3,width,height:4.8*q.p.scale,tone:.86});
 }
 batch(upper,leaf,'R13 scenic pilot high limbs | budget crowns',high);
 stats.overhead=high.length;return stats;
}

// Reinstance the Wild Ridge pine already in memory. Trunks never enter
// recovery space; only high limbs can reach over the edge of the pavement.
export function mountCedarEnclosure(world:T.Group,cedar:T.Object3D){
 const bark=cedar.getObjectByName('AP06 | clear-stem forest conifer bark');
 const foliage=cedar.getObjectByName('AP06 | clear-stem forest conifer foliage');
 if(!(bark instanceof T.InstancedMesh)||!(foliage instanceof T.InstancedMesh))throw Error('Cedar tree stock missing');
 const parts=[bark,foliage];
 world.updateMatrixWorld(true);
 const soils:T.Mesh[]=[];
 cedar.getObjectByName('Terrain')?.traverse(o=>{
  if(o instanceof T.Mesh&&!Array.isArray(o.material)&&/moss|floor|rock|grass|soil/i.test(o.material.name))soils.push(o);
 });
 if(!soils.length)throw Error('Cedar tree roots have no sampled terrain');
 const matrix=new T.Matrix4(),p=new T.Vector3(),existing:T.Vector3[]=[];
 for(let i=0;i<bark.count;i++){bark.getMatrixAt(i,matrix);p.setFromMatrixPosition(matrix).applyMatrix4(bark.matrixWorld);existing.push(p.clone());}
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,42);
 const sweep=import.meta.env.VITE_WR_A4_ROUTE==='1'&&typeof location!=='undefined'&&
  new URLSearchParams(location.search).get('a4CedarAB')==='D';
 const forestTrial=import.meta.env.DEV&&(import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1')&&typeof location!=='undefined'&&
  new URLSearchParams(location.search).get('a5CedarForest')==='1';
 const sweepProof:number[]=[], forestClearances:number[]=[];
 foliage.geometry.computeBoundingBox();const leafBox=foliage.geometry.boundingBox!,leafBase=leafBox.min.y;
 const upper=foliage.geometry.clone(),fp=upper.getAttribute('position');
 for(let k=0;k<fp.count;k++)fp.setY(k,(fp.getY(k)-leafBase)/(leafBox.max.y-leafBase));
 upper.computeBoundingBox();upper.computeBoundingSphere();
 const seed=(x:number)=>{const n=Math.sin(x*57.797+.63)*43758.032;return n-Math.floor(n);};
 const clusters=[[6460,6610],[6700,6820],[7560,7805]] as const;
 const pilotRoots=pilotEnabled?[...existing]:[];
 let count=0,overhead=0,faces=0;
 for(const [a,b] of clusters){
  const rows:{x:number;y:number;z:number;span:number;h:number;roadY:number;at:number;side:number;u:number;asphalt:number;yaw:number;tone:number}[]=[];
  const deep=a===7560;
  for(let s=a;s<b;s+=deep?6.6:8.8)for(const side of [-1,1]){
   const q=seed(s*1.7+side*2);
   if(q<.13)continue;
   const at=s+(q-.5)*5.4,row=sample(at),edge=halfForSide(row,side)+row.shoulder+cedarGrassExtra(row.z,side);
   const u=side*(edge+2.2+3.2*seed(s+side));
   const [x,base,z]=point(at,u),h=13+9*seed(s*4+side),top=4.8+10.8*seed(s*3-side);
   if(existing.some(e=>Math.hypot(x-e.x,z-e.z)<3.05)||rows.some(e=>Math.hypot(x-e.x,z-e.z)<3.3))continue;
   ray.ray.origin.set(x,base+23,z);const y=loadGroundHeight(ray,soils);
   if(y===undefined||Math.abs(y-base)>13)continue;
   const safe= y+leafBase*h>=row.y+6.7;
   let span=safe?Math.max(top,2*(Math.abs(u)-halfForSide(row,side)+.8)):Math.min(top,2*(Math.abs(u)-edge-.55));
   span=Math.min(17.8,span);
   if(safe&&span*.5>Math.abs(u)-halfForSide(row,side))overhead++;
   rows.push({x,y:y-.12,z,span,h,roadY:row.y,at,side,u,asphalt:halfForSide(row,side),yaw:q*6.28,tone:.76+.21*seed(s+1.2)});count++;
  }
  if(!rows.length)continue;
  if(pilotEnabled)for(const r of rows)pilotRoots.push(new T.Vector3(r.x,r.y,r.z));
  const root=new T.Group();root.name='R13 close forest pocket '+a;world.add(root);
  cedar.attach(root);
  for(const [i,source] of parts.entries()){
   const src=source.material as T.MeshLambertMaterial;
   const m=new T.MeshLambertMaterial({map:src.map,color:i?0x8d9b79:0x91806b,alphaTest:i?.43:0,side:i?T.DoubleSide:T.FrontSide});
   const batch=new T.InstancedMesh(source.geometry,m,rows.length),pose=new T.Object3D(),tone=new T.Color();
   rows.forEach((r,j)=>{pose.position.set(r.x,r.y,r.z);pose.rotation.y=r.yaw;pose.scale.set(r.span,r.h,r.span);pose.updateMatrix();batch.setMatrixAt(j,pose.matrix);batch.setColorAt(j,tone.setRGB(r.tone,r.tone*1.04,r.tone*.95));});
   batch.computeBoundingSphere();batch.name='R13 near Cedar '+(i?'| budget crowns':'trunks');batch.raycast=()=>{};root.add(batch);
   faces+=rows.length*(batch.geometry.index?.count??batch.geometry.attributes.position.count)/3;
  }
  if(deep){
   // Understory behind the recovery verge, using the already-loaded foliage.
   const low=new T.InstancedMesh(upper,new T.MeshLambertMaterial({
    map:(foliage.material as T.MeshLambertMaterial).map,color:0x738a58,alphaTest:.43,side:T.DoubleSide
   }),rows.length*2);
   const pose=new T.Object3D(), color=new T.Color(); let n=0;
   for(const r of rows)for(let j=0;j<2;j++){
    const at=r.at+(j?3.3:-2.1),row=sample(at),edge=halfForSide(row,r.side)+row.shoulder+cedarGrassExtra(row.z,r.side);
    const [x,y,z]=point(at,r.side*(edge+3.2+j*2.3));
    ray.ray.origin.set(x,y+23,z);const ground=loadGroundHeight(ray,soils);
    if(ground===undefined||Math.abs(ground-y)>10)continue;
    const q=seed(at+r.side);pose.position.set(x,ground-.08,z);pose.rotation.y=q*6.28;
    pose.scale.set(3.5+q*2.1,1.05+q*1.7,3.5+q*1.1);
    pose.updateMatrix();low.setMatrixAt(n,pose.matrix);low.setColorAt(n++,color.setRGB(.67+q*.24,.76+q*.17,.67+q*.15));
   }
   low.count=n;low.name='R13 deep Cedar | verge understory';low.raycast=()=>{};low.computeBoundingSphere();root.add(low);
   faces+=n*(upper.index?.count??upper.attributes.position.count)/3;
  }
  // Canopy clusters lean toward the road. Their whole envelope starts
  // above the chase camera; trunks and lower crowns stay behind the verge.
  const arches=rows.filter(r=>r.h>=(deep?14:17)&&r.y-r.roadY>-3&&r.y-r.roadY<5&&Math.abs(r.u)-r.asphalt<7);
  if(arches.length){
   const src=foliage.material as T.MeshLambertMaterial;
   const m=new T.MeshLambertMaterial({map:src.map,color:0x87946e,alphaTest:.41,side:T.DoubleSide});
   const batch=new T.InstancedMesh(upper,m,arches.length*2),pose=new T.Object3D(),tone=new T.Color();
   const shifted=new Map<number,number>();
   if(sweep&&deep){
    for(const nominal of [7640,7683,7725]){
     const at=stationAtZ(previousSample(nominal).z);
     const pick=arches.map((r,i)=>({r,i,err:Math.abs(r.at-at)})).filter(({r,i,err})=>
      r.side===1&&err<25&&!shifted.has(i)).sort((a,b)=>a.err-b.err)[0];
     if(!pick)continue;
     shifted.set(pick.i,shifted.size);
     sweepProof.push(Math.round(pick.r.at*10)/10);
    }
   }
   // Reuse terrain-seated trunks and existing crowns. Move only the upper, first batch
   // on the right through two readable pockets; instance and triangle budgets are unchanged.
   if(forestTrial&&deep){
    for(const at of [7600,7630,7698,7730,7760]){
     const chosen=arches.map((r,i)=>({r,i,err:Math.abs(r.at-at)})).filter(({r,i,err})=>
      r.side===1&&r.h>=16&&err<19&&!shifted.has(i)).sort((a,b)=>a.err-b.err)[0];
     if(chosen){shifted.set(chosen.i,0);sweepProof.push(Math.round(chosen.r.at*10)/10);}
    }
   }
   arches.forEach((r,j)=>{
    for(let k=0;k<2;k++){
     const s=r.at; const [x0,,z0]=point(s,0),[x1,,z1]=point(s,1);
     const sweepIndex=shifted.get(j);
     const lean=sweepIndex===undefined?0:forestTrial?3.45:[2.45,2.9,2.25][sweepIndex];
     const clearance=sweepIndex===undefined?r.roadY+7.6:(forestTrial?Math.max(...[-25,-20,-15,-10,-5,0,5,10,15,20,25].map(ds=>sample(s+ds).y))+8.1:Math.max(...[-20,-10,0,10,20].map(ds=>sample(s+ds).y))+7.6);
     const inward=r.side*(k===0?(deep?3.55:1.8)+lean:.45+lean*.42);
     const y=Math.max(clearance,r.y+10)+k*3.2;
     if(forestTrial&&sweepIndex!==undefined&&k===0)forestClearances.push(y-clearance+8.1);
     pose.position.set(r.x-(x1-x0)*inward,y,r.z-(z1-z0)*inward);
     pose.rotation.y=r.yaw+k*1.7+(lean>0?.18*lean:0);pose.scale.set(k===0?(deep?22+lean*1.6:16.5):13.3,5.8+k*2,k===0?(deep?18.8+lean:15):13.1);
     pose.updateMatrix();batch.setMatrixAt(j*2+k,pose.matrix);batch.setColorAt(j*2+k,tone.setScalar(r.tone+.06+k*.08));
    }
    overhead++;
   });
   batch.computeBoundingSphere();batch.name='R13 high limbs | budget crowns';batch.raycast=()=>{};root.add(batch);
   faces+=batch.count*(upper.index?.count??upper.attributes.position.count)/3;
  }
 }
 const pilot=pilotEnabled?mountCedarScenicPilot(world,cedar,parts,upper,soils,pilotRoots,midstoryEnabled):undefined;
 const stats={count,overhead,faces,sweepProof,...(forestTrial?{forestClearances}:{}),...(pilot?{pilot}:{})};if(!count)throw Error('No grounded Cedar planting');return stats;
}
