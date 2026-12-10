type WorkSlice=()=>Promise<void>|undefined;
import {wildRidgeLocalQuery} from './wr-local-query';
import {h3GroundProbe} from './wr-h3-ground-bake';
import * as T from 'three';
import {halfForSide,integration,point,sample,stationAtZ} from './canyon-road';

const terraces=[
 {id:'upper stone entry',a:2976,b:3051,side:1,strips:[11.3],kind:'wall'},
 {id:'valley overlook edging',a:3542,b:3627,side:1,strips:[11.6,17.6,23.5],kind:'slope'},
 {id:'lower stepped tea plots',a:3770,b:3841,side:-1,strips:[11.9,16.1,20.5,25.1],kind:'tea'},
] as const;

const noise=(a:number,b:number)=>.5+.5*Math.sin(a*1.71+b*2.07)*Math.sin(a*.63-b*3.7);
type Point3=readonly [number,number,number];
/** Reversible R02 draft limited to three independently grounded plots. */
export async function mountAp03Tea(world:T.Object3D,slice?:WorkSlice){
 const roadView=typeof location!=='undefined'&&wildRidgeLocalQuery().get('wrAp04Overlook')==='1';
 const tea=world.getObjectByName('Wild Ridge tea');
 if(!tea||!integration)return;
 tea.updateWorldMatrix(true,true);
 const land:T.Mesh[]=[];
 tea.traverse(o=>{
  if(o instanceof T.Mesh&&/^Continuous hillside/.test(String(o.userData.name??o.name).replaceAll('_',' ')))land.push(o);
 });
 if(!land.length)return;
 const path=Array.from({length:Math.ceil((stationAtZ(integration.regions[2].entryZ)-stationAtZ(2211))/2)},(_,i)=>{
  const p=sample(stationAtZ(2211)+i*2);
  return [p.x,p.z,Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder] as const;
 });
 const safe=(x:number,z:number,margin:number)=>!path.some(v=>Math.abs(x-v[0])<v[2]+margin&&Math.abs(z-v[1])<v[2]+margin&&Math.hypot(x-v[0],z-v[1])<v[2]+margin);
 const originalSide=new Map<T.Material,T.Side>();
 for(const o of land)for(const m of Array.isArray(o.material)?o.material:[o.material]){
  if(!originalSide.has(m))originalSide.set(m,m.side);m.side=T.DoubleSide;
 }
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0)),memo=new Map<string,number>();
 const onGround=h3GroundProbe('ap03Tea',land,Infinity);
 const height=(x:number,z:number)=>{
  const key=x.toFixed(2)+','+z.toFixed(2),old=memo.get(key);
  if(old!==undefined)return old;
  ray.ray.origin.set(x,700,z);
  const y=onGround(ray)??NaN;
  memo.set(key,y);return y;
 };
 const replacements:{x:number;z:number;d:number;kind:string}[]=[];
 const accents:{x:number;y:number;z:number;d:number;j:number;n:number;kind:string;w:number}[]=[];

 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const c=new T.Color();let spans=0;
 const root=new T.Group();root.name='WR AP03 | three Tea switchback studies';
 function vertex(p:Point3,hex:number,v:number){
  positions.push(...p);c.setHex(hex).multiplyScalar(v);colors.push(c.r,c.g,c.b);
 }
 for(const patch of terraces){
   for(const [j,u] of patch.strips.entries()){
    let prev=-1;
    const step=patch.kind==='wall'?2.01:2.44, a=patch.a+j*3.35, b=patch.b-j*3.70;
    for(let d=a;d<=b;d+=step){const budget=slice?.();if(budget)await budget;
     if(patch.kind==='tea'&&Math.abs(d-(3799+j*2.5))<3.2){prev=-1;continue;}
     const wiggle=Math.sin(d*.19+j)*.22+Math.sin(d*.073+j*1.8)*.37;
     const offset=(u+wiggle)*patch.side;
     const l=point(d,offset),r=point(d,offset+patch.side*(patch.kind==='tea'?2.65:1.85));
     const y=height(l[0],l[2]),yr=height(r[0],r[2]);
     if(!Number.isFinite(y)||!Number.isFinite(yr)||Math.abs(y-yr)>2.26||
       !safe(l[0],l[2],1.65)||!safe(r[0],r[2],1.65)){prev=-1;continue;}
     const taper=Math.min(1,(d-a)/7,(b-d)/6);
     const overlook=roadView&&patch.id==='valley overlook edging'&&j===0;
     const low=overlook?1-.86*T.MathUtils.smoothstep(d,3553,3565)*(1-T.MathUtils.smoothstep(d,3605,3618)):1;
     if(taper<.075){prev=-1;continue;}
     const k=positions.length/3;
     const mid=[(l[0]+r[0])*.5,0,(l[2]+r[2])*.5] as const;
     const n=noise(d,j),grain=.82+.28*n;
     const rock=patch.kind==='wall'?(n>.57?0x878371:0x706c60):n>.59?0x847d69:0x756d5a;
     if(patch.kind!=='wall')replacements.push({x:l[0],z:l[2],d,kind:patch.kind});
     const h=low*(patch.kind==='wall'?(1.04+.38*n):(.79+.63*n))*taper;
     if(low>.58&&(j===0||patch.kind==='tea')&&taper>.45&&n>.16){
      accents.push({x:mid[0],y:(y+yr)*.5+h-.16,z:mid[2],d,j,n,kind:patch.kind,w:patch.kind==='tea'?1.00:.75});
     }
     vertex([l[0],y-.13,l[2]],rock,grain*.78);
     vertex([l[0],y+h*.80,l[2]],rock,grain);
     vertex([mid[0],(y+yr)*.5+h,mid[2]],patch.kind==='tea'?(j%3===0?0x5c7941:0x4d6734):rock,grain*1.09);
     vertex([r[0],yr+.015,r[2]],patch.kind==='tea'?0x666247:0x80775b,grain*.94);
     if(prev>=0){
      for(let i=0;i<3;i++)indices.push(prev+i,k+i,prev+i+1,prev+i+1,k+i,k+i+1);
      spans++;
     }
     prev=k;
    }
   }
 }
 for(const [m,side] of originalSide)m.side=side;
 if(!spans)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.97}));
 m.name='WR AP03 | downhill stonework and low contour tea';root.add(m);
 // Place split stones at the face of the new benches. Use the normal
 // slopes of this side of each bend, not the AP01 hero tea garden.
 const lumps=new T.InstancedMesh(new T.DodecahedronGeometry(1),
   new T.MeshStandardMaterial({roughness:.95}),accents.length*2);
 const move=new T.Object3D();let item=0;
 for(const {x,y,z,d,j,n,kind,w} of accents){
  const p=sample(d), stone=kind!=='tea'||j===0;
  move.rotation.set(.05*n,-p.heading+n*.48,.08*n);
  move.position.set(x,y,z);
  if(stone){
   move.scale.set(w*(.49+n*.18),.21+n*.20,.72+n*.41);
   lumps.setColorAt(item,c.setHex(j===0?0x8a7f65:0x786e59).multiplyScalar(.84+.23*n));
  }else{
   move.scale.set(w*(.58+n*.29),.29+n*.29,1.27+n*.34);
   lumps.setColorAt(item,c.setHex(j===2?0x3f6030:0x57783b).multiplyScalar(.80+.22*n));
  }
  move.updateMatrix();lumps.setMatrixAt(item++,move.matrix);
  if(stone){
   move.position.y-=.29+n*.03;move.scale.multiplyScalar(1.07);
   move.rotation.y+=.31;move.updateMatrix();lumps.setMatrixAt(item,move.matrix);
   lumps.setColorAt(item++,c.setHex(0x756a54).multiplyScalar(.78+.25*n));
  }
 }
 lumps.count=item;lumps.name='AP03 | split stone tops and low lower-terrace tea';
 root.add(lumps);
 // Retire only the old disconnected dry-stack cubes centred next to an
 // installed replacement. The existing hedge, racing shoulder and AP01
 // hero wall have unrelated node names or lie outside these survey runs.
 let oldBoxes=0;
 tea.traverse(o=>{
  if(!(o instanceof T.Mesh)||!/^Dry-stack stone retaining walls/.test(String(o.parent?.userData.name??o.userData.name??o.name).replaceAll('_',' ')))return;
  const g=o.geometry,p=g.attributes.position,idx=g.index;if(!idx)return;
  const parent=Array.from({length:p.count},(_,i)=>i);
  const find=(i:number)=>{while(parent[i]!==i)i=parent[i];return i;};
  const join=(a:number,b:number)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
  const keys=new Map<string,number>();
  for(let i=0;i<p.count;i++){
   const k=p.getX(i).toFixed(3)+','+p.getY(i).toFixed(3)+','+p.getZ(i).toFixed(3);
   const prev=keys.get(k);if(prev!==undefined)join(i,prev);else keys.set(k,i);
  }
  for(let i=0;i+2<idx.count;i+=3){join(idx.getX(i),idx.getX(i+1));join(idx.getX(i),idx.getX(i+2));}
  const boxBy=new Map<number,T.Box3>(),v=new T.Vector3();
  for(let i=0;i<p.count;i++){
   const k=find(i),b=boxBy.get(k)??new T.Box3();
   b.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));boxBy.set(k,b);
  }
  const remove=new Set<number>();
  for(const [k,b] of boxBy){
   const center=b.getCenter(v);
   if(!safe(center.x,center.z,1.4)||b.getSize(new T.Vector3()).length()>18)continue;
   if(replacements.some(a=>a.kind!=='wall'&&Math.hypot(a.x-center.x,a.z-center.z)<4.8))remove.add(k);
  }
  if(!remove.size)return;
  const keep:number[]=[];
  for(let i=0;i+2<idx.count;i+=3){const a=idx.getX(i);if(!remove.has(find(a)))keep.push(a,idx.getX(i+1),idx.getX(i+2));}
  if(keep.length&&keep.length<idx.count){
   const replacement=g.clone().setIndex(keep);replacement.computeBoundingBox();replacement.computeBoundingSphere();
   o.geometry=replacement;g.dispose();oldBoxes+=remove.size;
  }
 });
 m.userData={spans,oldBoxes,accentCount:item};

 world.add(root);
}
