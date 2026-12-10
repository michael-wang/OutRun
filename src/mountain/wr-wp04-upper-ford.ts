import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {halfForSide,highwayCenter,integration,point,sample} from './canyon-road';
import {loadGroundHeight} from './wr-load-ground-index';
import {upperFordPatina} from './wp04-upper-ford-patina';
// @ts-expect-error Julia kit is an intentionally untyped, unchanged ESM asset.
import {buildUpperFordBanks} from './wp04-upper-ford-generator.mjs';
import layout from '../../content/stages/mountain/wp04-upper-ford.sites.json';

type Side='left'|'right';
type XY=readonly [number,number];
type Candidate={site:{id:string};hullXZ:XY[];stationRangeM:[number,number]};
type Packet={group:T.Group;reports:Record<string,unknown>[];dispose():void};
const names=(o:T.Object3D)=>(o.userData.name??o.name).replaceAll('_',' ');

export async function mountUpperFordBanks(world:T.Group,ford:T.Object3D,signal:AbortSignal,patina=false){
 const stamp=(name:string)=>{if(import.meta.env.VITE_WR_UPPER_FORD_PHASE_TIMING==='1')performance.mark('wr-upper-ford-detail-'+name);};
 stamp('start');
 if(!integration)return;
 signal.throwIfAborted();
 world.updateWorldMatrix(true,true);
 const earth:T.Mesh[]=[],creek:T.Mesh[]=[],props:{x:number;z:number;r:number}[]=[];
 const box=new T.Box3();
 ford.traverse(o=>{
  if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh)return;
  const n=[names(o),o.parent?names(o.parent):''].join(' / ');
  if(/Valley (?:right|left) graded banks and main road bed|(?:^| \/ )Terrain(?: |[.0-9]|$)/i.test(n))earth.push(o);
  if(/One continuous shallow creek/i.test(n))creek.push(o);
  if(/Race (?:flag|stake)|arrow|boulder|warning|medallion/i.test(n)){
   box.setFromObject(o);
   if(box.isEmpty()||box.max.x-box.min.x>30||box.max.z-box.min.z>30)return;
   const c=box.getCenter(new T.Vector3());
   props.push({x:c.x,z:c.z,r:Math.hypot(box.max.x-box.min.x,box.max.z-box.min.z)*.5+.6});
  }
 });
 if(!earth.length||!creek.length){console.warn('WR upper ford missing surveyed terrain '+[earth.length,creek.length]);return;}
 stamp('survey-ready');
 const y=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const cameraSafe=(s:number,d:number)=>halfForSide(sample(s),d)+sample(s).shoulder;
 function bankFrame(s:number,side:Side){
  const d=side==='right'?1:-1,edge=cameraSafe(s,d);
  const [x,,z]=point(s,d*edge),[nx,,nz]=point(s,d*(edge+1));
  return {edgeXZ:[x,z],outwardXZ:[nx-x,nz-z]};
 }
 function originalProbe(x:number,z:number,meshes:T.Mesh[]){
  y.ray.origin.set(x,520,z);
  const h=loadGroundHeight(y,meshes);
  return h===undefined?null:h;
 }
 const road:Array<{x:number;z:number;r:number}>=[];
 for(let s=4850;s<=5440;s+=1.6){
  const p=sample(s);
  const n=Math.ceil((cameraSafe(s,1)+cameraSafe(s,-1))/4);
  for(let i=0;i<=n;i++){
   const u=-cameraSafe(s,-1)+i*(cameraSafe(s,1)+cameraSafe(s,-1))/n;
   const [x,,z]=point(s,u);road.push({x,z,r:2.26});
  }
  const civ=highwayCenter(p.z);road.push({x:civ.x,z:p.z,r:7.9});
 }
 let baked:Awaited<ReturnType<typeof import('./wr-upper-ford-mesh-packet').loadBakedUpperFord>>|undefined;
 if(import.meta.env.VITE_WR_UPPER_FORD_MESH_PACKET==='1'){
  try{
   const {loadBakedUpperFord}=await import('./wr-upper-ford-mesh-packet');
   baked=await loadBakedUpperFord([earth,creek],road,props,layout,signal);
   for(const kit of baked.mounted){world.add(kit.group);kit.group.updateMatrixWorld(true);}
   if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-upper-ford-mesh-packet-bound');
  }catch(error){signal.throwIfAborted();console.warn('WR upper Ford mesh packet fallback',error);}
 }
 let probe=originalProbe;stamp('probe-start');
 if(!baked&&(import.meta.env.VITE_WR_UPPER_FORD_GROUND_CAPTURE==='1'||import.meta.env.VITE_WR_UPPER_FORD_GROUND_BAKE==='1')){
  const {upperFordProbeBake}=await import('./wr-upper-ford-probe-bake');
  probe=await upperFordProbeBake([earth,creek],signal,originalProbe);
  signal.throwIfAborted();
 }
 stamp('probe-ready');
 const clear=(circles:typeof road,x:number,z:number)=>circles.every(o=>Math.abs(x-o.x)>o.r||Math.abs(z-o.z)>o.r||Math.hypot(x-o.x,z-o.z)>o.r);
 const cell=16, key=(x:number,z:number)=>x*1048576+z;
 // Index every cell touched by each circle's bounding box. The original
 // Euclidean test remains authoritative, including exact radius boundaries.
 function indexedClear(circles:typeof road){
  const cells=new Map<number,typeof road>(),empty:typeof road=[];
  for(const o of circles){
   const pad=1e-7;
   for(let i=Math.floor((o.x-o.r-pad)/cell);i<=Math.floor((o.x+o.r+pad)/cell);i++){
    for(let j=Math.floor((o.z-o.r-pad)/cell);j<=Math.floor((o.z+o.r+pad)/cell);j++){
     const k=key(i,j),group=cells.get(k);
     if(group)group.push(o);else cells.set(k,[o]);
    }
   }
  }
  return (x:number,z:number)=>Number.isFinite(x)&&Number.isFinite(z)&&clear(cells.get(key(Math.floor(x/cell),Math.floor(z/cell)))??empty,x,z);
 }
 const fast=!baked&&import.meta.env.VITE_WR_MOBILE_FAST==='1';
 const fastRoad=fast?indexedClear(road):undefined,fastProps=fast?indexedClear(props):undefined;
 const allowed=(x:number,z:number,skipProps=false)=>{
  const value=fastRoad&&fastProps?fastRoad(x,z)&&(skipProps||fastProps(x,z)):clear(road,x,z)&&(skipProps||clear(props,x,z));
  if(import.meta.env.VITE_WR_MOBILE_VERIFY==='1'&&value!==(clear(road,x,z)&&(skipProps||clear(props,x,z))))throw Error('WR indexed upper Ford clearance differs');
  return value;
 };
 function check({hullXZ,stationRangeM}:Candidate){
  if(stationRangeM[1]>=5320||hullXZ.length<3)return false;
  for(let i=0;i<hullXZ.length;i++){
   const a=hullXZ[i],b=hullXZ[(i+1)%hullXZ.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.6);
   for(let j=0;j<=n;j++){
    const t=j/Math.max(1,n),x=T.MathUtils.lerp(a[0],b[0],t),z=T.MathUtils.lerp(a[1],b[1],t);
    if(!allowed(x,z))return false;
   }
  }
  return true;
 }
 stamp('clearance-ready');
 const mounted:Packet[]=baked?.mounted??[],result:Record<string,unknown>[]=baked?.result??[],skipped:string[]=[];
 if(!baked)for(const site of layout.sites){
  const attempts=[0,2.2,4.6,8.0];
  for(const n of attempts){
   signal.throwIfAborted();
   stamp('site-'+site.id+'-'+n+'-start');
   try{
    const kit:Packet=buildUpperFordBanks(T,{...layout,sites:[{...site,offsetM:site.offsetM+n}]},{
      bankFrame,
      groundY:(x:number,z:number,s:number)=>{
        if(!allowed(x,z))return null;
        const g=probe(x,z,earth),expect=sample(s).y;
        return g!==null&&g>expect-8&&g<expect+12?g:null;
      },
      waterY: (s:number,x:number,z:number)=>probe(x,z,creek),
      allowFootprint: check,
    });
    // The generator evaluates real output points. The hull tests enforce
    // clearance along the full outline; make one final true-space check.
    stamp('site-'+site.id+'-'+n+'-mesh-ready');
    kit.group.updateMatrixWorld(true);
    const q=new T.Vector3();let ok=true;
    kit.group.traverse(o=>{
     if(!ok||!(o instanceof T.Mesh))return;
     const p=o.geometry.getAttribute('position');
     for(let i=0;i<p.count;i++){
      q.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
      if(!Number.isFinite(q.y)||!allowed(q.x,q.z)){ok=false;break;}
     }
    });
    stamp('site-'+site.id+'-'+n+'-clearance-done');
    if(!ok){kit.dispose();throw Error('final clear space check');}
    mounted.push(kit);result.push({id:site.id,outwardShift:n,...kit.reports[0]});world.add(kit.group);
    break;
   }catch(err){if(n===attempts.at(-1))skipped.push(site.id+': '+String(err));}
  }
 }
 if(import.meta.env.VITE_WR_UPPER_FORD_MESH_CAPTURE==='1'){
  const {artGroundKey}=await import('./wr-r9-art-ground');
  const b64=(a:ArrayBufferView)=>{
   const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),lines:string[]=[];
   for(let i=0;i<bytes.length;i+=8192)lines.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
   return btoa(lines.join(''));
  };
  const modules=mounted.map((p,i)=>{
   const site=p.group.children[0];
   if(!(site instanceof T.Group)||p.group.children.length!==1)throw Error('Unexpected upper Ford site topology');
   const batches=site.children.map(o=>{
    if(!(o instanceof T.Mesh)||o.geometry.index||o.children.length||o.position.lengthSq()||
       o.scale.distanceToSquared(new T.Vector3(1,1,1))||o.quaternion.w!==1||
       !(o.material instanceof T.MeshStandardMaterial)||o.material.map)throw Error('Unexpected upper Ford mesh');
    const g=o.geometry,pos=g.attributes.position,n=g.attributes.normal,c=g.attributes.color;
    if(!(pos.array instanceof Float32Array)||!(n.array instanceof Float32Array)||!(c.array instanceof Uint8Array)||
       pos.itemSize!==3||n.itemSize!==3||c.itemSize!==3||!c.normalized||pos.count!==n.count||n.count!==c.count||
       !g.boundingBox||!g.boundingSphere)throw Error('Unexpected upper Ford mesh format');
    return {name:o.name,material:o.material.toJSON(),positions:b64(pos.array),normals:b64(n.array),colors:b64(c.array),
      count:pos.count,min:g.boundingBox.min.toArray(),max:g.boundingBox.max.toArray(),center:g.boundingSphere.center.toArray(),r:g.boundingSphere.radius,
      castShadow:o.castShadow,receiveShadow:o.receiveShadow,renderOrder:o.renderOrder};
   });
   return {root:p.group.name,site:site.name,origin:site.position.toArray(),batches,report:result[i]};
  });
  Object.assign(window,{wrUpperFordMeshCapture:{schema:1,keys:[artGroundKey(earth,false),artGroundKey(creek,false)],
    raceClearance:{road,props},layout,modules,skipped}});
 }

 stamp('relief-start');
 if(patina && wildRidgeLocalQuery().get('wrWP04Relief')==='1'){
  try{
   const {mountUpperValleyRelief}=await import('./wr-wp04-upper-relief');
   await mountUpperValleyRelief(earth,creek,props,result as {id:string;hullXZ:XY[]}[],bankFrame,signal);
  }catch(error){
   signal.throwIfAborted();console.warn('WR upper relief retained original '+String(error));
  }
 }
 stamp('patina-start');
 const release=patina?upperFordPatina(earth,mounted.map(p=>p.group)):undefined;
 signal.addEventListener('abort',()=>{release?.();for(const p of mounted)p.dispose();},{once:true});
 stamp('done');
 console.info('WR upper ford '+JSON.stringify({placed:result.map(({hullXZ:_,...r})=>r),skipped,groundMeshes:earth.length,creekMeshes:creek.length}));
}