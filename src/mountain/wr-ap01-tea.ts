type WorkSlice=()=>Promise<void>|undefined;
import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {buildTeaAccess} from './wp03-tea-access.mjs';
import {dressTeaGroundFinish} from './wr-wp03-tea-finish';
import {halfForSide,integration,point,sample,stationAtZ} from './canyon-road';

import teaLayout from '../../content/stages/mountain/wr-ap01-tea.json' with {type:'json'};

/** Scenic Package: a working tea estate, represented by two distinct contour
 * plots with a path above the bend and another broad band on the downhill spur.
 * Coordinates below are local to the already approved Tea landscape group. */
const PLOTS=teaLayout.scenicPackage.plots;
const STAGE_LAYOUT=teaLayout.stageLayout;
const strength=(x:number,a:number,b:number)=>T.MathUtils.clamp((x-a)/(b-a),0,1);
const noise=(x:number,z:number)=>.5+.5*Math.sin(x*11.732+z*17.319+Math.sin(x*3.3-z*9.37)*13.7);
const contour=(x:number,z:number)=>z+13*Math.sin(x*.012)+6*Math.sin(x*.028+.4);
const zAt=(x:number,c:number)=>c-13*Math.sin(x*.012)-6*Math.sin(x*.028+.4);
const label=(o:T.Object3D)=>(String(o.userData.name??o.name)).replaceAll('_',' ');
type XZ={x:number;z:number};
type Tri=[number,number,number,number,number,number,number,number,number];

/** Read the existing render terrain, not a second road height model.
 * A small grid of only the triangles in the authored site avoids per-plant
 * raycasting through the entire Tea GLB. */
async function fieldSampler(scene:T.Object3D,origin:T.Vector3,slice?:WorkSlice){
 const field=scene.getObjectByName('Continuous_hillside_from_valley_floor_to_shoulder')??
  scene.children.find(o=>/^Continuous hillside from valley floor/i.test(label(o)));
 if(!field)return null;
 const mat=new T.Matrix4(),v=new T.Vector3(),bins=new Map<number,Tri[]>();
 const key=(x:number,z:number)=>Math.floor(x/8)+2000*Math.floor(z/8);
 const meshes:T.Mesh[]=[];field.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});
 for(const o of meshes){
   mat.copy(o.matrixWorld);mat.elements[12]-=origin.x;mat.elements[13]-=origin.y;mat.elements[14]-=origin.z;
   const p=o.geometry.getAttribute('position'),i=o.geometry.getIndex();
   const read=(j:number)=>v.fromBufferAttribute(p,i?i.getX(j):j).applyMatrix4(mat);
   for(let k=0;k+2<(i?.count??p.count);k+=3){if(k%384===0){const turn=slice?.();if(turn)await turn;}
     let q=read(k);const ax=q.x,az=q.z,ay=q.y;
     q=read(k+1);const bx=q.x,bz=q.z,by=q.y;
     q=read(k+2);const cx=q.x,cz=q.z,cy=q.y;
     const lo=Math.min(ax,bx,cx),hi=Math.max(ax,bx,cx),bot=Math.min(az,bz,cz),top=Math.max(az,bz,cz);
     if(hi<-124||lo>139||top<190||bot>359)continue;
     const t:Tri=[ax,az,ay,bx,bz,by,cx,cz,cy];
     for(let iz=Math.floor(Math.max(bot,190)/8);iz<=Math.floor(Math.min(top,359)/8);iz++)
       for(let ix=Math.floor(Math.max(lo,-124)/8);ix<=Math.floor(Math.min(hi,139)/8);ix++){
         const code=ix+2000*iz, list=bins.get(code);
         if(list)list.push(t);else bins.set(code,[t]);
       }
   }
 }
 return (x:number,z:number)=>{
   let highest=-Infinity;
   for(const [a,b,h,c,d,i,e,f,j] of bins.get(key(x,z))??[]){
     const det=(c-a)*(f-b)-(d-b)*(e-a);if(Math.abs(det)<1e-5)continue;
     const u=((x-a)*(f-b)-(z-b)*(e-a))/det,w=((c-a)*(z-b)-(d-b)*(x-a))/det;
     if(u>=-1e-5&&w>=-1e-5&&u+w<=1.00001)highest=Math.max(highest,h+u*(i-h)+w*(j-h));
   }
   return highest;
 };
}

class PatchMesh {
 positions:number[]=[];
 colors:number[]=[];
 index:number[]=[];
 readonly color=new T.Color();
 v(x:number,y:number,z:number,hex:number,shade=1){
  const i=this.positions.length/3;this.positions.push(x,y,z);
  this.color.setHex(hex).multiplyScalar(shade);this.colors.push(this.color.r,this.color.g,this.color.b);return i;
 }
 q(a:number,b:number,c:number,d:number){this.index.push(a,b,c,a,c,d);}
 mount(group:T.Group,name:string,roughness:number){
  if(!this.index.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
  g.setIndex(this.index);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness,side:T.DoubleSide}));
  m.name=name;group.add(m);
 }
}

async function cutProxies(scene:T.Object3D,site:T.Object3D,origin:T.Vector3,slice?:WorkSlice){
 const n=new T.Vector3(),t=new T.Vector3();
 const plots=(x:number,z:number)=>PLOTS.some(p=>x>p.x0-1.5&&x<p.x1+1.5&&contour(x,z)>p.rows[0]-2.4&&contour(x,z)<p.rows.at(-1)!+2.4);
 const stone=(x:number,z:number)=>site.userData.wallLines.some((p:XZ)=>Math.hypot(x-p.x,z-p.z)<2.7);
 for(const child of scene.children){
  const name=label(child),check=name.startsWith('Tea estate hedges')?plots:name.startsWith('Dry-stack stone retaining walls')?stone:null;
  if(!check)continue;
  const meshes:T.Mesh[]=[];child.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});
  for(const o of meshes){
   const g=o.geometry, p=g.getAttribute('position'),i=g.getIndex();if(!i)continue;
   const next:number[]=[];
   for(let k=0;k<i.count;k+=3){if(k%384===0){const turn=slice?.();if(turn)await turn;}
    const a=i.getX(k),b=i.getX(k+1),c=i.getX(k+2);
    n.fromBufferAttribute(p,a).add(t.fromBufferAttribute(p,b)).add(t.fromBufferAttribute(p,c)).multiplyScalar(1/3).applyMatrix4(o.matrixWorld).sub(origin);
    if(!check(n.x,n.z))next.push(a,b,c);
   }
   if(next.length<i.count)o.geometry=g.clone().setIndex(next);
  }
 }
}

/** Re-seat one original red-roof packhouse at the downhill headland.  Its
 * other uphill neighbour stays put. Extract the existing source triangles
 * by their compact footprint (never move the whole multi-building mesh). */
async function reseatPackhouse(scene:T.Object3D,origin:T.Vector3,site:T.Group,height:(x:number,z:number)=>number,slice?:WorkSlice){
 const spec=STAGE_LAYOUT.landmark,src=new T.Vector3(spec.source[0],0,spec.source[1]);
 const x=spec.at[0],z=spec.at[1],lo=height(src.x,src.z),land=height(x,z);
 if(!Number.isFinite(lo)||!Number.isFinite(land))return;
 const c=Math.cos(spec.angle),s=Math.sin(spec.angle),point=new T.Vector3(),v=new T.Vector3();
 const items:{mesh:T.Mesh;keep:number[];part:T.Mesh}[]=[];
 const pad=Array.from({length:4},(_,i)=>{let dx=(i===0||i===3?-1:1)*spec.padWidth/2,dz=(i<2?-1:1)*spec.padDepth/2;return [x+dx*c-dz*s,z+dx*s+dz*c] as const;});
 const padYs=pad.map(([X,Z])=>height(X,Z));
 if(padYs.some(y=>!Number.isFinite(y)))return;
 const seat=Math.max(land,...padYs)-.08;
 for(const child of scene.children){
  if(!/^Packhouse (foundations and doors|plaster|roofs)/i.test(label(child)))continue;
  const meshes:T.Mesh[]=[];child.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});
  for(const mesh of meshes){
   const g=mesh.geometry,i=g.getIndex(),p=g.getAttribute('position');
   if(!i||!p)continue;
   const keep:number[]=[],positions:number[]=[];
   const local=(j:number)=>point.fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld).sub(origin);
   for(let k=0;k<i.count;k+=3){if(k%384===0){const turn=slice?.();if(turn)await turn;}
    const corners=[i.getX(k),i.getX(k+1),i.getX(k+2)];
    v.set(0,0,0);for(const j of corners)v.add(local(j));v.multiplyScalar(1/3);
    if(Math.abs(v.x-src.x)>8.65||Math.abs(v.z-src.z)>5.8){keep.push(...corners);continue;}
    for(const j of corners){
     const p=local(j),dx=(p.x-src.x)*spec.scale,dz=(p.z-src.z)*spec.scale;
     positions.push(x+dx*c-dz*s,seat+(p.y-lo)*spec.scale,z+dx*s+dz*c);
    }
   }
   if(!positions.length)continue;
   const fresh=new T.BufferGeometry();fresh.setAttribute('position',new T.Float32BufferAttribute(positions,3));fresh.computeVertexNormals();
   const part=new T.Mesh(fresh,mesh.material);part.name='Red-roof tea packhouse | '+label(child);items.push({mesh,keep,part});
  }
 }
 if(items.length<3){for(const item of items)item.part.geometry.dispose();return;}
 // Grounded short terrace pad reuses the stone/soil language and never
 // registers a driveable surface. Downhill side is the higher retaining face.
 const base=new PatchMesh(),head:number[]=[],foot:number[]=[];
 for(const [i,[px,pz]] of pad.entries()){
  const y=padYs[i];
  foot.push(base.v(px,y-.12,pz,0x696052));head.push(base.v(px,seat+.037,pz,0x8c7b60));
 }
 for(let i=0;i<4;i++)base.q(foot[i],foot[(i+1)%4],head[(i+1)%4],head[i]);
 base.q(head[0],head[1],head[2],head[3]);base.mount(site,'Tea packhouse terrace pad',.99);
 for(const {mesh,keep,part} of items){mesh.geometry=mesh.geometry.clone().setIndex(keep);site.add(part);}
 site.userData.landmark={original:spec.source,reusedAt:spec.at};
}


export async function mountAp01Tea(world:T.Object3D,slice?:WorkSlice){
 if(!integration)return;
 const scene=world.getObjectByName(STAGE_LAYOUT.teaGroup); if(!scene)return;
 world.updateWorldMatrix(true,true);
 const origin=scene.getWorldPosition(new T.Vector3()),height=await fieldSampler(scene,origin,slice);
 if(!height)return;
 const site=new T.Group();site.name='AP01 Tea | contour estate and dry-stone switchback';
 const vergeSamples: {x:number;z:number;edge:number}[]=[];
 const [from,to]=STAGE_LAYOUT.clearanceSampleZ.map(stationAtZ);
 for(let s=from;s<=to;s+=1.6){const p=sample(s);vergeSamples.push({x:p.x-origin.x,z:p.z-origin.z,edge:Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder});}
 const cleared=(x:number,z:number,pad:number)=>vergeSamples.every(p=>Math.abs(x-p.x)>p.edge+pad||Math.abs(z-p.z)>p.edge+pad||Math.hypot(x-p.x,z-p.z)>p.edge+pad);
 const crowns=new PatchMesh(),lanes=new PatchMesh(),wall=new PatchMesh(),drain=new PatchMesh();
 let rows=0;
 for(const p of PLOTS)for(const [r,c] of p.rows.entries()){const turn=slice?.();if(turn)await turn;
   const x0=p.x0+Math.max(0,noise(c,p.phase)*12-r*.4),x1=p.x1-5*noise(c,5+p.phase);
   const curve=(x:number)=>zAt(x,c)+.9*Math.sin(x*.054+p.phase)-.30*Math.sin(x*.13+r)+(p.phase===2&&c>318?5.1*Math.exp(-((x+11)**2)/85):0);
   let seg:number[]=[];
   const flush=()=>{
    if(seg.length<3){seg=[];return;}
    rows++;
    const hood=[-.70,-.61,-.36,0,.36,.61,.70], arch=[-.14,.22,.62,.75,.62,.22,-.14];
    for(const [k,x] of seg.entries()){
      const z=curve(x),end=Math.min(k,seg.length-1-k),taper=end===0?.09:end===1?.62:end===2?.93:1;
      const y=height(x,z);const wiggle=.10*noise(x,c)+.065*Math.sin(x*1.9+c);
      const line=crowns.positions.length/3;
      for(const j of hood.keys()){
        const oz=z+p.width*hood[j]*(.68+.32*taper);
        const floor=height(x,oz);
        const hex=[0x263b20,0x435d28,0x697d36,0x85954b,0x718840,0x455e27,0x2c4223][j];
        crowns.v(x,(Number.isFinite(floor)?floor:y)+(arch[j]+wiggle)*taper,oz,hex,.80+.27*noise(x,z+j)+.07*Math.sin(c*.21));
      }
      if(k)for(let j=0;j<hood.length-1;j++)crowns.q(line-hood.length+j,line-hood.length+j+1,line+j+1,line+j);
    }
    seg=[];
   };
   for(let x=x0;x<=x1;x+=1.75){
     const z=curve(x),y=height(x,z);
     const path=Math.abs(x-p.gap-(c-290)*.11)<(p.phase===2?1.8:2.5);
     const [hutX,hutZ]=STAGE_LAYOUT.landmark.at; const apron=Math.abs(x-hutX)<8.8&&Math.abs(z-hutZ)<6.3;
     if(apron||path||!Number.isFinite(y)||!cleared(x,z,p.width+2.1)||(seg.length&&Math.abs(y-height(seg.at(-1)!,curve(seg.at(-1)!)))>1.7)){flush();continue;}
     seg.push(x);
   }
   flush();
 }
 // Compacted pickers' path and row breaks, following existing grade around the U.
 for(const p of PLOTS){
  const cMin=p.rows[0]-3,cMax=p.rows.at(-1)!+3;let prev=-1;
  for(let c=cMin;c<=cMax;c+=1.35){
   const x=p.gap+(c-290)*.11,z=zAt(x,c);
   const zz=height(x,z);
   if(!Number.isFinite(zz)||!cleared(x,z,3.4)){prev=-1;continue;}
   const pad=p.phase===2?1.62:2.2,j=lanes.positions.length/3;
   for(const off of [-pad,-.36,.43,pad]){
    const X=x+off,Y=height(X,z);
    lanes.v(X,(Number.isFinite(Y)?Y:zz)+.045,z,Math.abs(off)>1?0x706447:0x8c7657,.86+.23*noise(c,off));
   }
   if(prev>=0)for(let i=0;i<3;i++)lanes.q(prev+i,prev+i+1,j+i+1,j+i);
   prev=j;
  }
 }
 const wallSamples:{x:number;z:number;s:number;u:number;base:number;crest:number}[]=[];
 const [a,b]=STAGE_LAYOUT.wallZ.map(stationAtZ);
 const section=(s:number,u:number)=>{const p=point(s,u);return {x:p[0]-origin.x,z:p[2]-origin.z,y:p[1]-origin.y};};
 const wallOffset=(s:number)=>{const p=sample(s);return STAGE_LAYOUT.wallSide*(halfForSide(p,STAGE_LAYOUT.wallSide)+p.shoulder+2.05);};
 for(let s=a;s<b;s+=1.36){
   const u=wallOffset(s),g=section(s,u),base=height(g.x,g.z);
   if(!Number.isFinite(base)||!cleared(g.x,g.z,1.05))continue;
   const taper=Math.min(strength(s,a,a+6),1-strength(s,b-9,b)),crest=base+.12+taper*Math.min(1.92,g.y-base+.66);
   wallSamples.push({...g,s,u,base,crest});
 }
 // Broad sweep of a picking aisle ties the red roof to a recognisable bent row end.
 const wp03Enabled=(import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrWP03')==='1';
 const landmarkLane=wp03Enabled?new PatchMesh():lanes;
 let landmarkPrev=-1;
 for(let i=0;i<=15;i++){const k=i/15,x=-24+34*k,z=334-24*k+4.8*Math.sin(k*Math.PI),j=landmarkLane.positions.length/3;
  if(!cleared(x,z,3.8)){landmarkPrev=-1;continue;}
  const safe=[-1.18,-.40,.40,1.18].map(u=>height(x+u,z+u*.62));if(safe.some(y=>!Number.isFinite(y))){landmarkPrev=-1;continue;}
  for(const [b,u] of [-1.18,-.40,.40,1.18].entries())landmarkLane.v(x+u,safe[b]+.057,z+u*.62,b===1||b===2?0x9c8059:0x766749);
  if(landmarkPrev>=0)for(let z=0;z<3;z++)landmarkLane.q(landmarkPrev+z,landmarkPrev+z+1,j+z+1,j+z);landmarkPrev=j;}
 // One founded dry-stack shoulder wall. Build individual irregular split-face
 // forms from seeded cross sections, but batch all blocks in one opaque mesh.
 const palette=[0x827c6a,0xa29781,0x6e7164,0x77795a,0xa69b81,0x655f54];
 function block(j:number,k:number,s0:number,s1:number,u:number,base:number,crest:number,isCap:boolean){
   if(crest-base<.075)return;
   const shade=.91+.18*noise(j,k),hex=palette[Math.floor(noise(j*2,k*7+.12)*(palette.length-.001))];
   const width=isCap?1.02:.85,n=wall.positions.length/3;
   const along=[s0,s1,s1,s0];
   const face=[u-width/2,u-width/2,u+width/2,u+width/2];
   for(let i=0;i<4;i++){
    const g=section(along[i],face[i]);
    wall.v(g.x,base+(noise(j+i,k)*.07-.034),g.z,hex,shade*.82);
   }
   for(let i=0;i<4;i++){
    const g=section(along[i],face[i]+(i<2?1:-1)*(.03+noise(i,j)*.055));
    wall.v(g.x,crest+(noise(j+i,k+.83)*.10-.048),g.z,hex,shade);
   }
   for(let i=0;i<4;i++){const l=(i+1)%4;wall.q(n+i,n+l,n+4+l,n+4+i);}
   wall.q(n+4,n+5,n+6,n+7);
 }
 for(const [j,p] of wallSamples.entries()){
  const rim=p.crest-p.base;
  if(rim<.20)continue;
  const n=4,first=p.base-.21;let next=first;
  for(let k=0;k<n;k++){
   const cap=k===n-1,h=cap?.15:(rim+.03)/3,offset=k===1?.19:0;
   const end=cap?p.crest:Math.min(p.crest-.15,next+h);
   block(j,k,p.s-.68+offset+.014,p.s+.68+offset-.014,p.u,next,end,cap);
   next=end+.018;
  }
 }
 // A short raised tea bench backs the retaining wall; close its return into
 // the existing infield slope instead of leaving a knee-high object on a verge.
 let edgePrev=-1;
 for(const p of wallSamples){
  const j=lanes.positions.length/3,blend=Math.min(strength(p.s,a,a+9),1-strength(p.s,b-10,b));
  for(const [off,w,hex] of [[-.33,.99,0x756345],[-.91,.93,0x7b714f],[-2.24,.50,0x726444],[-4.05,0,0x776843]]){
   const q=section(p.s,p.u+off),ground=height(q.x,q.z);
   lanes.v(q.x,T.MathUtils.lerp(Number.isFinite(ground)?ground:p.base,p.crest-.13,w*blend)+.019,q.z,hex,.93+.14*noise(p.s,off));
  }
  if(edgePrev>=0)for(let k=0;k<3;k++)lanes.q(edgePrev+k,edgePrev+k+1,j+k+1,j+k);
  edgePrev=j;
 }
 // Visible stepped stone risers between the lowest plot and the inside tea.
 // Use the naturally rising cross section; stones bridge only the actual
 // height difference and taper at the ends or a pickers' crossing.
 for(const [n,c] of [283.3,297.5,309.3].entries()){
   let prev=-1;
   for(let x=-20;x<=21+n*9;x+=1.95){
     const z=zAt(x,c)+.36*Math.sin(x*.19+n);
     const front=height(x,z),behind=height(x,z-2.3);
     const taper=Math.min(strength(x,-22,-15),1-strength(x,16+n*9,23+n*9));
     if(!Number.isFinite(front)||!Number.isFinite(behind)||!cleared(x,z,3.15)||!cleared(x,z-2.3,3.15)||Math.abs(x-19-(c-290)*.11)<2.05||taper<.09){
       prev=-1;continue;
     }
     const h=Math.max(.30,Math.min(1.50,behind-front+.25))*taper;
     const hue=palette[Math.floor(noise(x*.39,n)*(palette.length-.001))];
     const j=wall.positions.length/3;
     wall.v(x,front-.12,z+.33,hue,.76);
     wall.v(x,front+h*.40,z+.26,hue,.87);
     wall.v(x,front+h,z-.04,hue,1.10);
     wall.v(x,front+h-.10,z-.69,hue,.97);
     wall.v(x,height(x,z-2.3)+.019,z-2.3,0x786a51,.96);
     if(prev>=0)for(let k=0;k<4;k++)wall.q(prev+k,prev+k+1,j+k+1,j+k);
     prev=j;
   }
 }

 // Open stone-lined runoff chute, on the low side of the wall and fed by a
 // narrow longitudinal drain. It ends downhill in the planted infield.
 const ds=a+21.3;
 const start=section(ds,wallOffset(ds)-.46);
 let prev=-1,old=Infinity,drainSteps=0;
 for(let k=0;k<=12;k++){
  const s=ds+1.14*k,u=wallOffset(s)-.67-k*.92,L=section(s,u);
  const y=height(L.x,L.z);
  if(!Number.isFinite(y)||!cleared(L.x,L.z,1.4)||y>old+.12)break;
  old=y;const j=drain.positions.length/3;
  for(const [h,off,c] of [[.065,-.72,0x80766b],[.051,-.35,0x524e43],[.038,.36,0x413f36],[.06,.75,0x827565]]){
   const g=section(s+off,u),Y=height(g.x,g.z);
   drain.v(g.x,(Number.isFinite(Y)?Y:y)+h,g.z,c,.84+.22*noise(k,off));
  }
  if(prev>=0)for(let i=0;i<3;i++)drain.q(prev+i,prev+i+1,j+i+1,j+i);
  prev=j;drainSteps++;
 }
 const placedTriangles=(crowns.index.length+lanes.index.length+wall.index.length+drain.index.length+(wp03Enabled?landmarkLane.index.length:0))/3;
 // Don't remove the baseline scenery if source geometry ever changes and the
 // authored package does not resolve into anchored rows.
 if(!rows||!placedTriangles)return;
 site.userData={rows,placedTriangles,apexStation:stationAtZ(STAGE_LAYOUT.turnZ),wallLines:wallSamples.map(({x,z})=>({x,z})),drainSteps,drainStart:start};
 crowns.mount(site,'Trimmed contour tea canopies | evergreen batches',.92);
 lanes.mount(site,'Ochre harvest paths and orderly field breaks',.99);
 wall.mount(site,'Founded dry-laid stone, split faces and tapered capstone ends',.97);
 drain.mount(site,'Tea estate stone runoff to infield',1);
 await cutProxies(scene,site,origin,slice);
 await reseatPackhouse(scene,origin,site,height,slice);
 let wp03Access=false;
 if(wp03Enabled){
  if(wildRidgeLocalQuery().has('wrWP03survey')){
   const rows:string[]=[];
   for(let z=307;z<=344;z+=1){
    let row='';
    for(let x=-26;x<=26;x+=1){const y=height(x,z); row+=!Number.isFinite(y)?'.':!cleared(x,z,1.3)?'X':'+';}
    rows.push(z+':'+row);
   }
   console.info('WR WP03 survey '+JSON.stringify(rows));
  }
  const trial:[[number,number],[number,number],[number,number],[number,number]][]=[
   [[-15.2,341.2],[-30,344],[-49.8,338.5],[-49.4,333.4]],
   [[-17,343],[-31,349],[-50,347],[-49.4,342]],
   [[-17,342],[-30,347],[-43,353],[-43,347]],
   [[-20,344],[-32,349],[-42,355],[-43,349]],
  ];
  const rejected:string[]=[];
  for(const [shedXZ,bendXZ,fieldXZ,crossingEndXZ] of trial){
  const points={shedXZ,bendXZ,fieldXZ,crossingAt:.79,crossingEndXZ};
  try{
   const patch=buildTeaAccess(T,{...points,teaSide:1,rowEnds:[],withLoad:false,groundY:(x,z)=>{
    if(!cleared(x,z,1.3))return null;
    const y=height(x,z);return Number.isFinite(y)?y:null;
   }});
   patch.group.updateMatrixWorld(true);
   const vertex=new T.Vector3();
   let count=0,outside=Infinity,maxLift=0,firstBad='',maxAt='';
   const helpers:T.Mesh[]=[];patch.group.traverse(o=>{if(o instanceof T.Mesh)helpers.push(o);});
   for(const o of helpers){
    const pos=o.geometry.attributes.position,index=o.geometry.index;
    count+=(index?.count??pos.count)/3;
    for(let i=0;i<pos.count;i++){if(i%16===0){const budget=slice?.();if(budget)await budget;}
     const {x,y,z}=vertex.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
     if(!cleared(x,z,1.3)){outside=0;firstBad ||= o.name+' road@'+x.toFixed(2)+','+z.toFixed(2);}
     const g=height(x,z);if(Number.isFinite(g)){if(y-g>maxLift){maxLift=y-g;maxAt=o.name+'@'+x.toFixed(2)+','+z.toFixed(2);}}else {outside=0;firstBad ||= o.name+' unsupported@'+x.toFixed(2)+','+z.toFixed(2);}
    }
   }
   if(!count||!outside||maxLift>3.2){patch.dispose();throw Error('WP03 envelope or terrace check failed: '+[count,outside,maxLift,firstBad,maxAt]);}
   patch.group.name='WP03 | Working tea harvest terrace, Julia';
   site.add(patch.group);
   site.userData.wp03={triangles:count,maxLift,...points};
   wp03Access=true;
   console.info('WR WP03 placed '+JSON.stringify(site.userData.wp03));
   break;
  }catch(e){rejected.push(String(e));}
  }
  if(!wp03Access)console.warn('WR WP03 preview retained old path: '+JSON.stringify(rejected));
 }
 if(wp03Enabled&&!wp03Access)landmarkLane.mount(site,'Ochre packhouse picking aisle',.99);
 if(import.meta.env.DEV&&wildRidgeLocalQuery().get('wrTeaGroundFinish')==='1')console.info('WR WP03 finish '+dressTeaGroundFinish(scene,site));
 scene.add(site);
}
