import * as T from 'three';
import {point,sample,stationAtZ} from './canyon-road';
import {dressA4SunriseSlope} from './wr-a4-sunrise-slope';
import {dressA4Tunnel} from './wr-a4-tunnel-dressing';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

type V3=[number,number,number];
type Plane=[number,number,number,number];
type Cell=[V3,V3,Plane[]];
type Tie={baseline:{center:V3;heading:number}};
type Node={p:V3;w:V3};
type Packet={ranch:Cell[];exit:Cell[];fill:V3[][];ties:Tie[]};
const eps=.00014, size=8, root=import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/';
const unit=(p:V3,q:Plane)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]-q[3]-eps;
function measure(p:Node[]){
 const lo=p[0].p.slice() as V3,hi=lo.slice() as V3;
 for(const v of p)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],v.p[i]);hi[i]=Math.max(hi[i],v.p[i]);}
 return [lo,hi] as const;
}
const touches=(lo:V3,hi:V3,a:V3,b:V3)=>lo.every((v,i)=>v<=b[i]+eps&&hi[i]>=a[i]-eps);
function* bins(lo:V3,hi:V3){
 for(let x=Math.floor(lo[0]/size);x<=Math.floor(hi[0]/size);x++)for(let z=Math.floor(lo[2]/size);z<=Math.floor(hi[2]/size);z++)yield x+':'+z;
}
function clip(p:Node[],planes:Plane[]){
 let n=p;const parts:Node[][]=[];
 for(const plane of planes){
  const s=n.map(v=>unit(v.p,plane));
  if(s.every(v=>v>0))return {parts:[p],cut:false};
  if(s.every(v=>v<=0))continue;
  const inside:Node[]=[],outside:Node[]=[];
  for(let i=0;i<n.length;i++){
   const j=(i+1)%n.length,a=n[i],b=n[j],x=s[i],y=s[j];
   if(x<=0)inside.push(a);if(x>=0)outside.push(a);
   if(x*y<0){
    const t=x/(x-y),lerp=(r:V3,k:V3)=>r.map((v,h)=>v+(k[h]-v)*t) as V3;
    const c={p:lerp(a.p,b.p),w:lerp(a.w,b.w)};inside.push(c);outside.push(c);
   }
  }
  if(inside.length<3)return {parts:[p],cut:false};
  if(outside.length>=3)parts.push(outside);n=inside;
 }
 return {parts,cut:true};
}
function roadPlanes(ties:Tie[]):Plane[]{
 return ties.map((t,i)=>{
  const h=t.baseline.heading,m=i?1:-1,x=-Math.sin(h)*m,z=Math.cos(h)*m;
  return [x,0,z,x*t.baseline.center[0]+z*t.baseline.center[2]];
 });
}
const vectors:[[number,number,number],[number,number,number],[number,number,number]]=[[1,0,0],[0,1,0],[0,0,1]];
function meshTrim(mesh:T.Mesh,cells:Cell[],planes?:Plane[]){
 const g=mesh.geometry,pa=g.getAttribute('position');if(!pa||pa.itemSize!==3)return;
 const attrs=Object.entries(g.attributes) as [string,T.BufferAttribute|T.InterleavedBufferAttribute][];
 if(attrs.some(([,a])=>a.itemSize>4||a.count!==pa.count))throw Error('Unsupported A4 mesh '+mesh.name);
 const idx=g.getIndex(),N=idx?.count??pa.count; if(N%3)throw Error('Bad A4 index '+mesh.name);
 const grid=new Map<string,number[]>();
 for(const [i,[a,b]] of cells.entries())for(const key of bins(a,b)){const list=grid.get(key)??[];list.push(i);grid.set(key,list);}
 mesh.updateWorldMatrix(true,false);const vv=new T.Vector3(),positions:V3[]=[];
 for(let i=0;i<pa.count;i++){vv.fromBufferAttribute(pa,i).applyMatrix4(mesh.matrixWorld);positions.push(vv.toArray());}
 const extra=attrs.map(()=>[] as number[]), kept:number[]=[], groups:{start:number;count:number;materialIndex?:number}[]=[];
 const source=g.groups.length?g.groups:[{start:0,count:N,materialIndex:0}];
 let cuts=0,count=0,generated=0;
 const value=(a:T.BufferAttribute|T.InterleavedBufferAttribute,vi:number,k:number)=>k===0?a.getX(vi):k===1?a.getY(vi):k===2?a.getZ(vi):a.getW(vi);
 const emit=(v:Node,vid:number[])=>{
  const i=v.w.indexOf(1);
  if(i!==-1)return vid[i];
  const id=pa.count+generated++;
  for(let j=0;j<attrs.length;j++){
   const [,a]=attrs[j];
   for(let k=0;k<a.itemSize;k++)extra[j].push(v.w.reduce((sum,w,h)=>sum+w*value(a,vid[h],k),0));
  }
  return id;
 };
 for(const sg of source){
  const start=kept.length;
  for(let n=sg.start;n<sg.start+sg.count;n+=3){
   if(n+2>=N)break;
   const vid=[n,n+1,n+2].map(k=>idx?idx.getX(k):k);
   const orig=vid.map((k,i)=>({p:positions[k],w:vectors[i]})),[lo,hi]=measure(orig);
   let parts=[orig],changed=false;
   if(planes){const r=clip(orig,planes);parts=r.parts;changed=r.cut;}
   else{
    const candidates=new Set<number>();for(const key of bins(lo,hi))for(const x of grid.get(key)??[])candidates.add(x);
    for(const j of candidates){
     const [a,b,ps]=cells[j];if(!touches(lo,hi,a,b)||!parts.length)continue;
     parts=parts.flatMap(p=>{const r=clip(p,ps);changed||=r.cut;return r.parts;});
    }
   }
   if(!changed){kept.push(...vid);count++;continue}
   cuts++;
   for(const part of parts)for(let j=1;j+1<part.length;j++){
    const q=part[0].p,r=part[j].p,s=part[j+1].p;
    const ax=r[0]-q[0],ay=r[1]-q[1],az=r[2]-q[2],bx=s[0]-q[0],by=s[1]-q[1],bz=s[2]-q[2];
    if(Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)>2e-7)
      kept.push(emit(part[0],vid),emit(part[j],vid),emit(part[j+1],vid));
   }
  }
  groups.push({start,count:kept.length-start,materialIndex:sg.materialIndex});
 }
 if(!cuts)return {name:mesh.name,source:N/3,changed:0,unchanged:count,output:kept.length/3,newVerts:0};
 const r=new T.BufferGeometry();r.name=g.name;
 for(let i=0;i<attrs.length;i++){
  const [name,a]=attrs[i],all=new Float32Array(pa.count*a.itemSize+extra[i].length);
  for(let j=0;j<a.count;j++)for(let k=0;k<a.itemSize;k++)all[j*a.itemSize+k]=value(a,j,k);
  all.set(extra[i],pa.count*a.itemSize);r.setAttribute(name,new T.BufferAttribute(all,a.itemSize));
 }
 r.setIndex(kept);for(const q of groups)if(q.count)r.addGroup(q.start,q.count,q.materialIndex);
 r.computeBoundingSphere();mesh.geometry=r;
 return {name:mesh.name,source:N/3,changed:cuts,unchanged:count,output:kept.length/3,newVerts:generated};
}
function collect(o:T.Object3D|undefined){
 const meshes:T.Mesh[]=[];o?.traverse(n=>{if(n instanceof T.Mesh)meshes.push(n)});return meshes;
}
const wanted=(n:string)=>/^(Pavement|Shoulders|Markings)(\.\d+)?$/.test(n);

// Trim only the abandoned road dressing where the surveyed replacement deck runs.
function deckCorridor(start:number,end:number):Cell[]{
 const count=Math.ceil((end-start)/3);
 const row=(i:number)=>{
  const s=start+i/count*(end-start),r=sample(s);
  return [point(s,-r.leftHalf-r.shoulder-.16) as V3,point(s,r.rightHalf+r.shoulder+.16) as V3];
 };
 return Array.from({length:count},(_,i)=>{
  const [l,r]=row(i),[ll,rr]=row(i+1),quad=[l,r,rr,ll];
  const cx=quad.reduce((a,b)=>a+b[0],0)/4,cz=quad.reduce((a,b)=>a+b[2],0)/4;
  const planes=quad.map((a,j):Plane=>{
   const b=quad[(j+1)%4],nx=b[2]-a[2],nz=a[0]-b[0],k=Math.sign(nx*(a[0]-cx)+nz*(a[2]-cz))/Math.hypot(nx,nz);
   return [nx*k,0,nz*k,k*(nx*a[0]+nz*a[2])];
  });
  return [[Math.min(...quad.map(p=>p[0])),240,Math.min(...quad.map(p=>p[2]))],[Math.max(...quad.map(p=>p[0])),355,Math.max(...quad.map(p=>p[2]))],planes];
 });
}
function clearApproachProps(ranch:T.Object3D,start:number,end:number){
 const rows=Array.from({length:Math.ceil(end-start)+1},(_,i)=>sample(Math.min(end,start+i)));
 const clean:Record<string,number>={};
 const intrudesRoad=(v:T.Vector3)=>rows.some(r=>{
  const dx=v.x-r.x,dz=v.z-r.z,axial=-dx*Math.sin(r.heading)+dz*Math.cos(r.heading),u=-dx*Math.cos(r.heading)-dz*Math.sin(r.heading);
  return Math.abs(axial)<1.5&&u> -r.leftHalf-.25&&u<r.rightHalf+.25&&v.y>r.y-1.8&&v.y<r.y+5;
 });

 const mat=new T.Matrix4(),world=new T.Matrix4(),v=new T.Vector3();
 ranch.traverse(o=>{
  if(o instanceof T.Mesh&&o.name==='Alpine curve warning'){
   o.getWorldPosition(v);
   if(v.z>=1263&&v.z<=1382&&intrudesRoad(v)){o.visible=false;clean[o.name]=(clean[o.name]??0)+1;}
   return;
  }
  if(!(o instanceof T.InstancedMesh)||!(/^(Alpine (rail|post|marker|tuft|grass|flower|scrub)|D2 (sedge|dwarf shrub))$/i.test(o.name)))return;
  o.updateWorldMatrix(true,false);o.geometry.computeBoundingBox();const box=o.geometry.boundingBox!;
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,mat);world.multiplyMatrices(o.matrixWorld,mat);
   const z=world.elements[14];if(z<1263||z>1382)continue;
   const intrudes=[box.min.z,0,box.max.z].some(z=>{
    v.set(0,0,z).applyMatrix4(world);
    return intrudesRoad(v);
   });
   if(intrudes){o.setMatrixAt(i,mat.makeScale(0,0,0));clean[o.name]=(clean[o.name]??0)+1;}
  }
  if(clean[o.name]){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
 });
 return clean;
}

function dressExit(group:T.Group,ranch:T.Object3D,joints:T.Object3D,fill:T.Mesh,p:Packet,land:T.Material){
 const [a,b]=roadPlanes(p.ties),out:[number,number,number,number]=[-b[0],-b[1],-b[2],-b[3]];
 const removed=[], earthCover:T.Mesh[]=[];
 const corridor=deckCorridor(stationAtZ(2099.4259028965193)-3,stationAtZ(p.ties[1].baseline.center[2])+.4);
 for(const m of collect(joints).filter(m=>/^ranch.to.tea.(continuous.asphalt|shoulder|fog.line|lane.centre)/i.test(m.name))){
  if(/asphalt|shoulder/i.test(m.name)){
   const earth=m.clone();
   earth.name='A4 overgrown former '+m.name;earth.material=land;
   m.parent!.add(earth);meshTrim(earth,[],[out]);meshTrim(earth,corridor);earth.position.y-=.065;earthCover.push(earth);
  }
  removed.push(meshTrim(m,[],[a,b]));
 }
 const ground=[...collect(ranch.getObjectByName('Terrain')),...collect(joints).filter(m=>/^ranch.to.tea.graded.bank/i.test(m.name)),fill,...earthCover];
 const e=stationAtZ(2099.4259028965193);
 const ray=new T.Raycaster(),M=new T.Matrix4(),world=new T.Matrix4(),inverse=new T.Matrix4();
 const base=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3(),down=new T.Vector3(0,-1,0);
 const prune:{name:string;adjusted:number;hidden:number}[]=[];
 group.updateMatrixWorld(true);
 ranch.traverse(o=>{
  if(!(o instanceof T.InstancedMesh)||!(/^(Alpine (pine|scrub|grass|tuft|flower)|D2 (sedge|dwarf shrub))/i.test(o.name)))return;
  const small=/sedge|dwarf shrub|grass|tuft|flower/i.test(o.name);
  const y0=(()=>{o.geometry.computeBoundingBox();return o.geometry.boundingBox!.min.y})();
  let adjusted=0,hidden=0;
  inverse.copy(o.matrixWorld).invert();
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,M);world.multiplyMatrices(o.matrixWorld,M);base.set(0,y0,0).applyMatrix4(world);
   const s=stationAtZ(base.z);if(s<e-21||s>e+153)continue;
   const q=sample(s),u=-(base.x-q.x)*Math.cos(q.heading);
   if(Math.abs(u)>(small?61:43)||base.y<q.y-9||base.y>q.y+25)continue;
   if(small&&!/^Alpine (tuft|grass|flower)$/i.test(o.name)&&!p.exit.some(([lo,hi])=>base.x>lo[0]-1.8&&base.x<hi[0]+1.8&&base.z>lo[2]-1.8&&base.z<hi[2]+1.8))continue;
   ray.set(lo.set(base.x,Math.max(base.y,q.y)+4,base.z),down);ray.far=22;
   const hit=ray.intersectObjects(ground,false)[0],near=Math.abs(u)<q.half+q.shoulder+1.2;
   if(!near&&hit&&Math.abs(hit.point.y-base.y)<=(small?.40:.9))continue;
   if(!near&&hit&&hit.point.y<base.y&&base.y-hit.point.y<4.2){
    hi.setFromMatrixPosition(world);world.setPosition(hi.x,hi.y+hit.point.y-base.y-.06,hi.z);
    o.setMatrixAt(i,M.multiplyMatrices(inverse,world));adjusted++;
   }else{
    // Leave earlier/later clusters and other shared mountain vegetation intact.
    o.setMatrixAt(i,M.makeScale(0,0,0));hidden++;
   }
  }
  if(adjusted||hidden){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();prune.push({name:o.name,adjusted,hidden});}
 });
 if(new URLSearchParams(location.search).get('a4Sunrise')!=='0')dressA4SunriseSlope(group,ranch,joints,ground);
 console.info('A4_EXIT '+JSON.stringify({removed,prune}));
}

export async function mountA4Prototype(group:T.Group,ranch:T.Object3D,joints:T.Object3D,signal:AbortSignal){
 const stamp=(k:string)=>{if(new URLSearchParams(location.search).get('startupdiag')==='1')performance.mark('wr-part-a4-'+k);};
 const loader=new GLTFLoader();
 const read=async(name:string)=>{const r=await fetch(root+name,{signal});if(!r.ok)throw Error('A4 asset missing '+name);return r;};
 const reliefOn=new URLSearchParams(location.search).get("a4Relief")!=="0";
 const coveOn=new URLSearchParams(location.search).get("a4Cove")!=="0";
 const [p,liner,roadbed,relief,cove]=await Promise.all([
  read('A4-runtime-cut-packet.json').then(r=>r.json()) as Promise<Packet>,
  read('A4-native-liner-and-runtime-deck.glb').then(r=>r.arrayBuffer()).then(b=>loader.parseAsync(b,'')),
  read('A4-exit-roadbed.glb').then(r=>r.arrayBuffer()).then(b=>loader.parseAsync(b,'')),
  reliefOn ? read('A4-portal-rock-relief-v1.json').then(r=>r.json()) as Promise<{replace:number[];faces:V3[][];proof:{original:number;newRoadIntrusions:number}}> : Promise.resolve(undefined),
  coveOn ? read("A4-native-foot-cove.glb").then(r=>r.arrayBuffer()).then(b=>loader.parseAsync(b,"")) : Promise.resolve(undefined),
 ]);
 stamp('assets-ready');
 group.updateMatrixWorld(true);const stats=[];
 for(const m of collect(ranch.getObjectByName('Terrain')))stats.push(meshTrim(m,p.ranch));
 for(const m of collect(ranch).filter(m=>wanted(m.name)))stats.push(meshTrim(m,[],roadPlanes(p.ties)));
 for(const m of collect(joints).filter(m=>/^ranch.to.tea.graded.bank/i.test(m.name)))stats.push(meshTrim(m,p.exit));
 stamp('native-cut-done');
 const primitive=stats.filter(s=>s&&wanted(s.name)&&s.changed).length;
 if(primitive<2||!stats.some(s=>s?.name==='Terrain'&&s.changed))throw Error('A4 original route mask did not bind');
 const label='A4 | real routed graybox';
 const cutTriangles=new T.BufferGeometry();
 if(relief && (relief.proof.original!==p.fill.length||relief.proof.newRoadIntrusions!==0))throw Error('A4 local relief does not match the validated cut');
 const replaced=new Set(relief?.replace??[]);
 const artFaces=relief?[...p.fill.filter((_,i)=>!replaced.has(i)),...relief.faces]:p.fill;
 if(relief)console.info('A4_RELIEF '+JSON.stringify(relief.proof));
 cutTriangles.setAttribute('position',new T.Float32BufferAttribute(artFaces.flat(2),3));
 const fillGeo=mergeVertices(cutTriangles,.003);cutTriangles.dispose();fillGeo.computeVertexNormals();
 const nativeLand=ranch.getObjectByName('Terrain');
 if(!(nativeLand instanceof T.Mesh)||Array.isArray(nativeLand.material))throw Error('A4 needs the same material as Ranch terrain');
 const land=nativeLand.material;
 let cutLand=land;
 if(land instanceof T.ShaderMaterial){
  const m=land.clone();
  const anchor="float scree=(1.-smoothstep(143.,167.,p.y))";
  if(!m.fragmentShader.includes(anchor))throw Error('A4 terrain material signature changed');
  m.fragmentShader=m.fragmentShader.replace(anchor,
   "float faceSeam=fb(vec2((p.y+.22*p.x-.17*p.z)*.37,p.x*.11+p.z*.079));"+
   "float angleNoise=fb(vec2(p.x*.10+p.y*.14,p.z*.088-p.y*.07));"+
   "float roots=smoothstep(.37,.69,meadow*.56+belts*.22+angleNoise*.34);"+
   "bare=clamp(.72+ .85*(faceSeam-.5) - .63*roots, .19, .96);"+
   "stone*=.76+.32*angleNoise+.18*faceSeam; grass*=.82;"+anchor);
  m.name='A4 disturbed slope | native land, layered bedding';
  cutLand=m;
 }
 const fill=new T.Mesh(fillGeo,cutLand);
 for(const m of collect(roadbed.scene))m.material=land;
 fill.name='A4 Terrain local cut lining';liner.scene.name=label;roadbed.scene.name='A4 exit roadbed';group.add(liner.scene,roadbed.scene,fill);
 for(const m of collect(liner.scene))if(!m.name.includes('deck')){
  const ms=Array.isArray(m.material)?m.material:[m.material];for(const q of ms)q.side=T.DoubleSide;
 }
 console.info("A4_APPROACH "+JSON.stringify(clearApproachProps(ranch,stationAtZ(p.ties[0].baseline.center[2])+1,stationAtZ(1370.142797117909)+10)));
 stamp('exit-dress-start');
 dressExit(group,ranch,joints,fill,p,land);
 stamp('exit-dress-done');
 if(cove){cove.scene.name="A4 visual shoulder closure";liner.scene.add(cove.scene); console.info("A4_FOOT_COVE mounted");}
 dressA4Tunnel(liner.scene,p.ties[0].baseline.center[2],p.ties[1].baseline.center[2]);
 if(new URLSearchParams(location.search).get("a4Survey")==="1")(window as Window & {a4SceneDebug?:T.Group}).a4SceneDebug=group;
 console.info('A4_BIND '+JSON.stringify(stats));
 return stats;
}
