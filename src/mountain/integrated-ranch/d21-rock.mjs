// D2.1 only: ameliorate the teeth at the high cut, and replace isolated floating-looking plates.
// Coordinates and scale are the authored Alpine guide. The D1.1 ground, road model and physics on disk are untouched.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q);};
const upper=(z)=>smooth(288,324,z)*(1-smooth(614,668,z));
const lower=(z)=>smooth(1120,1160,z)*(1-smooth(1498,1535,z));
const samples=g=>Array.isArray(g)?g:g.rows;
function locate(rows,x,z){
 const center=clamp(Math.round((z-rows[0].z)/(rows[1].z-rows[0].z)),0,rows.length-1);
 let best={d:Infinity};
 // No segment whose Z differs by more than the 190 m windows used below can interfere with the edited corridor.
 for(let i=Math.max(0,center-100);i<Math.min(rows.length-1,center+100);i++){
  const a=rows[i],b=rows[i+1],dx=b.x-a.x,dz=b.z-a.z;
  const f=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
  const ddx=x-a.x-f*dx,ddz=z-a.z-f*dz,d2=ddx*ddx+ddz*ddz;
  if(d2<best.d){
   const h=a.heading+(b.heading-a.heading)*f;
   best={d:d2,along:a.z+f*dz,side:-ddx*Math.cos(h)-ddz*Math.sin(h)};
  }
 }
 best.d=Math.sqrt(best.d);
 return best;
}
function positionAt(rows,z,side){
 const r=rows[clamp(Math.round((z-rows[0].z)/(rows[1].z-rows[0].z)),0,rows.length-1)];
 return [r.x-side*Math.cos(r.heading),r.z-side*Math.sin(r.heading)];
}
export function refineTerrain(T,world,guide,closeSeams=false){
 const rows=samples(guide), land=world.getObjectByName('Terrain'), p=land.geometry.getAttribute('position'),ix=land.geometry.index.array;
 const before=new Float32Array(p.count),w=new Float32Array(p.count),active=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);before[i]=y;
  if(z<260||z>715||x<-1000||x>-575)continue;
  const n=locate(rows,x,z), margin=smooth(15,31,n.d), side=smooth(19,42,n.side)*(1-smooth(112,173,n.side));
  w[i]=upper(n.along)*margin*side;if(w[i]>1e-4)active.push(i);
 }
 const shared=new Map();
 if(closeSeams)for(const i of active){
  const key=p.getX(i)+','+before[i]+','+p.getZ(i);
  const ids=shared.get(key);
  if(ids)ids.push(i);else shared.set(key,[i]);
 }
 const seams=[...shared.values()].filter(ids=>ids.length>1);
 const neighbors=new Map(active.map(i=>[i,new Set()]));
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2];
  neighbors.get(a)?.add(b).add(c);neighbors.get(b)?.add(a).add(c);neighbors.get(c)?.add(a).add(b);
 }
 let prev=before, work=before.slice();
 // Prefer rounding sawteeth over flattening their cutoff. Small asymmetric relief stays as bedrock.
 for(let pass=0;pass<5;pass++){
  for(const i of active){
   const ring=neighbors.get(i),x=p.getX(i),z=p.getZ(i);
   if(!ring.size)continue;
   let mass=0,avg=0;
   for(const j of ring){
    const r2=(p.getX(j)-x)**2+(p.getZ(j)-z)**2,q=1/Math.sqrt(Math.max(4,r2));
    mass+=q;avg+=prev[j]*q;
   }
   const change=avg/mass-prev[i],response=change<0?.79:.33;
   work[i]=prev[i]+clamp(change*response*w[i],-3.4,1.15);
  }
  // GLB triangle corners may be split for shading. Move coincident corners together.
  for(const ids of seams){
   let y=0;for(const i of ids)y+=work[i];
   y/=ids.length;for(const i of ids)work[i]=y;
  }
  const tmp=work;work=prev===before?before.slice():prev;prev=tmp;
 }
 let changed=0,maxYChange=0,minRoadGap=Infinity;
 for(const i of active){
  const delta=prev[i]-before[i];if(Math.abs(delta)<.017)continue;
  p.setY(i,prev[i]);changed++;maxYChange=Math.max(maxYChange,Math.abs(delta));
  minRoadGap=Math.min(minRoadGap,locate(rows,p.getX(i),p.getZ(i)).d);
 }
 if(minRoadGap<14)throw Error('D2.1 upper cut would modify a protected road vertex');
 p.needsUpdate=true;land.geometry.computeVertexNormals();land.geometry.computeBoundingBox();land.geometry.computeBoundingSphere();
 return {changed,maxYChange,minRoadGap};
}
function surface(T,land){
 // Exact barycentric footing on rendered Terrain, including the locally rounded upper silhouette.
 const p=land.geometry.getAttribute('position'),ix=land.geometry.index.array,m=new Map(),cell=16;
 const key=(x,z)=>x*4096+z;
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2];
  const xs=[p.getX(a),p.getX(b),p.getX(c)],zs=[p.getZ(a),p.getZ(b),p.getZ(c)];
  const loX=Math.floor(Math.min(...xs)/cell),hiX=Math.floor(Math.max(...xs)/cell),loZ=Math.floor(Math.min(...zs)/cell),hiZ=Math.floor(Math.max(...zs)/cell);
  if(loX>-15||hiX<-65||loZ>101||hiZ<15)continue;
  for(let x=loX;x<=hiX;x++)for(let z=loZ;z<=hiZ;z++){
   const k=key(x,z);if(!m.has(k))m.set(k,[]);m.get(k).push(a,b,c);
  }
 }
 return (x,z)=>{
  const list=m.get(key(Math.floor(x/cell),Math.floor(z/cell)))??[];
  for(let i=0;i<list.length;i+=3){
   const [a,b,c]=[list[i],list[i+1],list[i+2]],ax=p.getX(a),az=p.getZ(a),ux=p.getX(b)-ax,uz=p.getZ(b)-az,vx=p.getX(c)-ax,vz=p.getZ(c)-az,den=ux*vz-uz*vx;
   if(Math.abs(den)<1e-8)continue;
   const u=((x-ax)*vz-(z-az)*vx)/den,v=(ux*(z-az)-uz*(x-ax))/den;
   if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)return p.getY(a)+(p.getY(b)-p.getY(a))*u+(p.getY(c)-p.getY(a))*v;
  }
  return NaN;
 };
}
export function prepareRockDressing(T,world,data,guide,baselineProps){
 const rows=samples(guide),land=world.getObjectByName('Terrain'),ground=surface(T,land);
 const isUpper=(x,z)=>z>260&&z<720&&x>-1000&&x<-575&&upper(locate(rows,x,z).along)>.015&&locate(rows,x,z).side>19;
 const removeMain=(q)=>{
  if(q[3]<1.05||q[2]<260||q[2]>1550)return false;
  const m=locate(rows,q[0],q[2]);
  return (upper(m.along)>.13&&m.side>9)||lower(m.along)>.22;
 };
 const reseat=(q)=>{
  if(!isUpper(q[0],q[2]))return q;
  const h=ground(q[0],q[2]);return !Number.isFinite(h)?q:[q[0],h,q[2],...q.slice(3)];
 };
 const newData={...data,slate:data.slate.filter(q=>!removeMain(q)).map(reseat)};
 for(const key of ['tree','sedge','dwarf','mile','sheep'])if(newData[key])newData[key]=newData[key].map(reseat);
 newData.fences=data.fences.map(line=>line.map(reseat));
 newData.rockBeds=data.rockBeds.filter(region=>{const [x,,z]=region[Math.floor(region.length/2)][0],n=locate(rows,x,z);return upper(n.along)<.2&&lower(n.along)<.2;});
 const props={...baselineProps};
 for(const key of ['pine','rock','tuft','scrub','flower'])if(props[key])props[key]=props[key].map(reseat);
 const groups=[
  // One main flank cut, a separate short crown. No identical cadence along the road.
  {a:342,b:451,side:1,center:28,width:21,relief:2.9,type:'cleavage',seed:1},
  {a:497,b:600,side:1,center:37,width:37,relief:4.4,type:'cleavage',seed:8},
  {a:610,b:650,side:1,center:31,width:17,relief:1.7,type:'scree',seed:3},
  // Forest sections alternate screened earth, flakes and one bedrock face with a common dip.
  {a:1175,b:1224,side:1,center:23,width:18,relief:1.3,type:'scree',seed:14},
  {a:1328,b:1394,side:1,center:27,width:24,relief:2.65,type:'cleavage',seed:23},
  {a:1449,b:1509,side:-1,center:26,width:23,relief:1.85,type:'scree',seed:17},
 ];
 const cnt={shells:0,vertices:0,removedPlates:data.slate.length-newData.slate.length};
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const palette={
  cleavage:['#666b61','#77786b','#8a8677','#868778','#a09784','#72776b','#979081'],
  scree:['#686d52','#777b61','#837f66','#847f6c','#919072','#7b7b60','#959078']
 };
 for(const p of groups){
  const v=[],col=[],tri=[],steps=Math.ceil((p.b-p.a)/3),bands=11;
  const c=new T.Color(),clr=palette[p.type];
  for(let i=0;i<=steps;i++)for(let k=0;k<bands;k++){
   const u=i/steps,t=k/(bands-1), z=p.a+(p.b-p.a)*u;
   const window=Math.sin(Math.PI*u)**.75*Math.sin(Math.PI*t)**.62;
   const grain=z*.19+t*35+p.seed;
   const drift=2.6*Math.sin(z*.072+p.seed)+.92*Math.sin(z*.34+t*6);
   const d=p.side*(p.center+(t-.5)*p.width+drift+window*Math.sin(grain)*1.1);
   const [x,zz]=positionAt(rows,z,d),foot=ground(x,zz);
   if(!Number.isFinite(foot))throw Error('Missing rock footing');
   const m=locate(rows,x,zz);
   if(m.d<10.3)throw Error('D2.1 rock apron breaches driving verge '+m.d+' '+z);
   const dip=t*6.3+z*.036+Math.sin(z*.13+p.seed)*.32;
   const plate=Math.abs(Math.sin(dip*Math.PI))**.32;
   const local=clamp(.57+.25*Math.sin(grain)+.16*Math.sin(.81*z+t*11),.1,.96);
   const height=p.relief*window*(p.type==='cleavage'?(.25+.75*plate)*(.64+.36*local):local*.67);
   v.push(x,foot+height-.19*(1-window)+.10,zz);
   const idx=(Math.floor(dip*2+.42)+Math.floor(z*.063)+p.seed)%clr.length;
   c.set(clr[(idx+clr.length)%clr.length]);c.multiplyScalar(.85+.18*local);
   col.push(c.r,c.g,c.b);
   if(i&&k){const j=i*bands+k;tri.push(j,j-bands,j-1,j-1,j-bands,j-bands-1);}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.setIndex(tri);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.name='D2.1 '+p.type+' '+p.a;world.add(mesh);cnt.shells++;cnt.vertices+=v.length/3;
 }
 return {data:newData,props,stats:cnt};
}
