type WorkSlice=()=>Promise<void>|undefined;
import {h3GroundProbe} from './wr-h3-ground-bake';
import {artGroundKey} from './wr-r9-art-ground';
import stoneOrigins from '../../content/stages/mountain/wr-ranch-stone-origins.json';
import {wildRidgeLocalQuery} from './wr-local-query';
import {mountCedarSlopeCollapse} from './wr-r10-slope-collapse';
import * as T from 'three';
import {warningTriangleGeometry} from '../breakdowns';
import {carpetStart,carpetEnd,cedarCarpet,naturalLeafBed,litterDepth,r8Art,h3Pile,h3PileRing,bypassAt, halfForSide, integration, h3LeafBeds, leafCoverAt, point, sample, stationAtZ} from './canyon-road';
import {ranchRockfallEnabled} from './wr-r13-ranch-rockfall';
import {mountRanchRockfall} from './wr-r13-ranch-rockfall-scene';
import {mountCedarLaneRock} from './cedar-lane-rock-scene';

type Seat=(s:number,side:number,extra:number)=>T.Vector3;
// Earth and road share the same metre coordinates for this one deposit.
function dressSlideSurface(cedar:T.Object3D,s:number){
 const owners=[['Terrain001_3','Forest floor'],['Shoulders','Shoulder.001'],['Pavement','Asphalt.001']];
 const anchor=point(s,0),ahead=point(s+1,0),side=point(s,1);
 const axis=new T.Vector2(ahead[0]-anchor[0],ahead[2]-anchor[2]).normalize();
 const lateral=new T.Vector2(side[0]-anchor[0],side[2]-anchor[2]).normalize();
 const vector=(x:number,z:number)=>'vec2('+x.toFixed(7)+','+z.toFixed(7)+')';
 const patches=owners.map(([name,mat])=>{
  const o=cedar.getObjectByName(name);
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||!o.material.name.startsWith(mat))
   throw Error('Missing H3 slide surface '+name);
  return o;
 });
 for(const mesh of patches){
  const m=mesh.material as T.MeshStandardMaterial;
  const key=m.customProgramCacheKey(),compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
   compile.call(m,shader,renderer);
   const vertex='#include <project_vertex>',light='#include <lights_physical_fragment>';
   if(!shader.vertexShader.includes(vertex)||!shader.fragmentShader.includes(light))throw Error('H3 slide shader owner changed');
   shader.vertexShader='varying vec2 vSlideMetres;\n'+shader.vertexShader.replace(vertex,vertex+`
    vec2 slideXZ=(modelMatrix*vec4(transformed,1.)).xz-${vector(anchor[0],anchor[2])};
    vSlideMetres=vec2(dot(slideXZ,${vector(axis.x,axis.y)}),dot(slideXZ,${vector(lateral.x,lateral.y)}));`);
   shader.fragmentShader='varying vec2 vSlideMetres;\n'+shader.fragmentShader.replace(light,light+`
    if(vSlideMetres.y>-21.0 && vSlideMetres.y< -5.82 && abs(vSlideMetres.x)<9.){
     float u=vSlideMetres.y,d=vSlideMetres.x;
     float t=smoothstep(-20.6,-6.0,u);
     float mid=mix(5.55,-.58,t)+.58*sin(8.8*t);
     float spread=mix(1.28,5.45,smoothstep(.08,.94,t));
     float chips=sin(d*2.48+u*1.73)*sin(u*2.91-d*.83);
     float side=d-mid+.27*sin(u*1.12)+.16*chips;
     float body=1.-smoothstep(.64,1.,abs(side)/spread);
     float hollow=1.-smoothstep(.08,.57,abs(side+.24*spread)/spread);
     float lip=-6.52+.66*exp(-.50*(d+.43)*(d+.43))-.30*abs(sin(d*1.27));
     float mixIn=body*smoothstep(-20.6,-18.6,u)*(1.-smoothstep(lip-.34,lip,u));
     float stone=smoothstep(.16,.87,chips+.24*sin(d*1.15-u*.58));
     vec3 fines=mix(vec3(.247,.184,.121),vec3(.420,.352,.260),.37+.45*t+.13*chips);
     vec3 scree=mix(fines,vec3(.405,.389,.328),stone*(.26+.41*t));
     scree*=1.-.36*hollow*(1.-smoothstep(.57,.92,t));
     material.diffuseColor=mix(material.diffuseColor,scree,mixIn*(.85+.09*t));
    }`);
  };
  m.customProgramCacheKey=()=>key+'|h3-slide-spill-1';m.needsUpdate=true;
 }
}

function mountCedarPile(root:T.Group,seat:Seat,pile:NonNullable<typeof h3Pile>,spill:boolean){
  const at=(ds:number,u:number)=>{
    const s=pile.at+ds,row=sample(s);
    return seat(s,-1,-u-halfForSide(row,-1)-row.shoulder);
  };
  const center=at(0,pile.u),ring=h3PileRing.map(([s,u])=>at(s,pile.u+u));
  const back=spill?at(0,pile.u-.34).sub(center):new T.Vector3();
  const xyz:number[]=[],idx:number[]=[];
  for(const [factor,lift] of [[1,-.35],[1,.31],[.60,1.24]]){
    ring.forEach((p,i)=>{
      const drop=spill && lift>0?T.MathUtils.smoothstep(h3PileRing[i][1],-.43,.70):0;
      xyz.push(center.x+(p.x-center.x)*factor+(factor<1?back.x:0),
        p.y+lift*(1-.68*drop)+(factor<1?.18*Math.cos(i*2):0),
        center.z+(p.z-center.z)*factor+(factor<1?back.z:0));
    });
  }
  const n=ring.length,peak=3*n;
  xyz.push(center.x+back.x,center.y+1.80,center.z+back.z);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(let r=0;r<2;r++){const k=r*n;idx.push(k+i,k+j,k+i+n,k+j,k+j+n,k+i+n);}
    idx.push(2*n+i,2*n+j,peak);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();
  const shale=new T.MeshStandardMaterial({color:0x817d70,roughness:.96,flatShading:true,side:T.DoubleSide});
  if(spill){shale.color.setHex(0xa49a84);shale.vertexColors=true;
    const rgb=new Float32Array(xyz.length),tint=new T.Color();
    for(let j=0;j<rgb.length/3;j++){
      const tone=j<n?.61:j<2*n?.84:j===peak?1.16:1.02+.13*Math.cos(j*2.17);
      tint.setRGB(tone,tone*.98,tone*.94).toArray(rgb,j*3);
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
  }
  const core=new T.Mesh(g,shale);core.name='H3 Cedar lodged slate core';root.add(core);
  core.updateMatrixWorld();const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,10);
  const loose=new T.IcosahedronGeometry(1,0);
  const chip=spill?new T.MeshStandardMaterial({color:0xc1b195,roughness:.91,flatShading:true,vertexColors:true}):shale;
  if(spill){
    const p=loose.attributes.position,rgb=new Float32Array(p.count*3);
    for(let j=0;j<p.count;j+=3){
      const tone=.74+.44*(.5+.5*Math.sin(j*1.17));
      for(let k=0;k<3;k++)rgb.set([tone,tone*.97,tone*.91],3*(j+k));
    }
    loose.setAttribute('color',new T.BufferAttribute(rgb,3));
  }
  for(const [i,du] of [-.55,.02,.57].entries()){
    const radius=spill?[.32,.36,.30][i]:.23+.035*i,mesh=new T.Mesh(loose,chip),run:T.Vector3[]=[];
    mesh.name='Rockfall_6010_loose_lane_fragment_'+i;mesh.scale.set(radius*1.35,radius,radius*1.15);
    for(let j=0;j<=12;j++){
      const t=j/12;
      const ds=spill?[.22,-.12,-.50][i]+[.38,-.02,-.24][i]*t:-.65-.16*i-(1.62+.12*i)*t;
      const lateral=spill?[-.36,-.43,-.44][i]+[.70,.75,.61][i]*t:du-.25*t;
      const p=at(ds,pile.u+lateral);
      down.ray.origin.copy(p);down.ray.origin.y+=5;
      const face=down.intersectObject(core,false)[0];
      if((spill&&!face)||(!spill&&((j===0&&!face)||(j===12&&face))))throw Error('H3 loose slate lost its surveyed run');
      p.y=Math.max(p.y,face?.point.y??-Infinity)+radius*.84;run.push(p);
    }
    if(run[0].y-run[12].y<.65)throw Error('H3 rock pile needs downhill support');
    mesh.userData.h3Run=run;mesh.position.copy(run[0]);root.add(mesh);
  }
  const marker=warningTriangleGeometry(),red=new T.MeshBasicMaterial({color:'#ff321b',side:T.DoubleSide,toneMapped:false});
  for(const lead of [120,40]){
    const s=pile.at-lead,sign=new T.Mesh(marker,red);sign.name='H3 pile accident triangle '+lead;
    sign.position.copy(seat(s,-1,.85));sign.position.y+=.06;
    sign.rotation.y=-sample(s).heading;root.add(sign);
  }
}

function ranchStoneRun(world:T.Object3D,root:T.Group){
 const ranch=world.getObjectByName('Wild Ridge ranch');
 const cut=ranch?.getObjectByName('D2.1 cleavage 1328'),land=ranch?.getObjectByName('Terrain');
 if(!(cut instanceof T.Mesh)||!(land instanceof T.Mesh))throw Error('Missing surveyed Ranch cut');
 const station=stationAtZ(1195),ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const phase=(n:string)=>{if(import.meta.env.VITE_WR_RANCH_STONE_TIMING==='1')performance.mark('wr-ranch-stone-detail-'+n);};
 phase('key-start');
 const supports=[cut,land];
 const useOriginBake=import.meta.env.VITE_WR_RANCH_STONE_START_BAKE==='1';
 let originKey:string|null|undefined;
 const stoneGround=h3GroundProbe('ranchStone',supports,Infinity,r=>r.intersectObjects(supports,false)[0]?.point.y,
  useOriginBake?key=>{originKey=key;}:undefined);
 phase('key-done');
 const origins:{origin:number[];point:number[];owner:string}[]=[];
 const r13=(import.meta.env.DEV||import.meta.env.PROD)&&(import.meta.env.PROD||import.meta.env.VITE_WR_R13_BEATS==='1');
 const tracks=[-1.4,1.1].map((offset,i)=>Array.from({length:13},(_,k)=>{
  const t=k/12,u=30.5-(r13?19.6:13.2)*t+i*.54;
  const [x,y,z]=point(station+offset+1.7*t,u);
  ray.ray.origin.set(x,y+65,z);
  if(k){const hit=stoneGround(ray);if(hit!==undefined)return new T.Vector3(x,hit+(.31+i*.05),z);}
  if(!k&&useOriginBake&&originKey===stoneOrigins.key){
   const record=stoneOrigins.origins[i],o=ray.ray.origin;
   if(record?.owner===cut.name&&Object.is(record.origin[0],o.x)&&Object.is(record.origin[1],o.y)&&Object.is(record.origin[2],o.z)){
    if(import.meta.env.VITE_WR_RANCH_STONE_START_VERIFY==='1'){
     const hit=ray.intersectObjects(supports,false)[0];
     if(hit?.object!==cut||!hit.point.toArray().every((v,j)=>Object.is(v,record.point[j])))
      throw Error('WR prebuilt decorative stone origin differs');
    }
    phase('origin-'+i+'-baked');
    return new T.Vector3().fromArray(record.point).add(new T.Vector3(0,.31+i*.05,0));
   }
  }
  if(!k)phase('origin-'+i+'-start');
  const hit=ray.intersectObjects(supports,false)[0];
  if(!k)phase('origin-'+i+'-done');
  if(!hit||(!k&&hit.object!==cut))throw Error('R8 chip lost its parent cut');
  if(!k&&import.meta.env.VITE_WR_RANCH_STONE_CAPTURE==='1')
   origins.push({origin:ray.ray.origin.toArray(),point:hit.point.toArray(),owner:hit.object.name});
  return hit.point.clone().add(new T.Vector3(0,.31+i*.05,0));
 }));
 phase('tracks-done');
 if(import.meta.env.VITE_WR_RANCH_STONE_TRACK_PROOF==='1')Object.assign(window,{wrRanchStoneTrackProof:tracks.map(row=>row.map(p=>p.toArray()))});
 if(import.meta.env.VITE_WR_RANCH_STONE_CAPTURE==='1')Object.assign(window,{wrRanchStoneOriginCapture:{key:artGroundKey(supports,false),origins}});
 if(tracks.some(p=>p[0].y-p[12].y<3))throw Error('R8 stone run lacks relief');
 const batch=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
  new T.MeshStandardMaterial({color:0xa8a18d,flatShading:true,roughness:1}),r13?tracks.length*3:tracks.length);
 batch.name='R8 loose slate | Ranch cleavage';const pose=new T.Object3D();
 const dustMap=r13?(()=>{
   const sz=32,data=new Uint8Array(sz*sz*4);
   for(let y=0;y<sz;y++)for(let x=0;x<sz;x++){
    const d=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5), i=(y*sz+x)*4;
    data[i]=184;data[i+1]=154;data[i+2]=116;data[i+3]=Math.round(255*Math.pow(Math.max(0,1-d),1.65));
   }
   const tex=new T.DataTexture(data,sz,sz);tex.colorSpace=T.SRGBColorSpace;
   tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
 })():undefined;
 const dust=r13?Array.from({length:10},(_,i)=>{
   const d=new T.Sprite(new T.SpriteMaterial({map:dustMap,transparent:true,depthWrite:false,opacity:0,rotation:i*.97}));
   d.name='R13 ranch dust ';root.add(d);return d;
 }):[];
 function place(age:number){
  const paths=r13?[...tracks,...tracks,...tracks]:tracks;
  paths.forEach((track,i)=>{
   const t=T.MathUtils.smoothstep(age-i*.18,0,r13?2.05:1.32),f=t*12,j=Math.min(11,Math.floor(f));
   pose.position.lerpVectors(track[j],track[j+1],f-j);
   if(r13){pose.position.x+=Math.sin(i*2.17)*.84;pose.position.z+=Math.cos(i*2.23)*1.4;pose.position.y+=.40+1.1*Math.abs(Math.sin(t*13.4))*Math.sin(t*Math.PI);}
   pose.rotation.set(t*1.8,t*.47,t*(1.21+i*.36));pose.scale.set(r13?1.57-i*.10:.72,r13?.90-i*.054:.39,r13?1.17-i*.07:.61);
   pose.updateMatrix();batch.setMatrixAt(i,pose.matrix);
  });
  dust.forEach((d,i)=>{
   const dt=age-(.23+i*.145),spread=Math.max(0,dt);
   d.visible=dt>0&&dt<1.36;
   if(!d.visible)return;
   const t=tracks[i%2],j=Math.min(12,5+i);
   d.position.copy(t[j]);d.position.y+=.75+spread*2.15;
   d.position.x+=Math.sin(i*2.1)*(.8+spread*1.8);
   d.position.z+=Math.cos(i*1.9)*(.9+spread*2);
   d.scale.set(5.8+spread*7.6,3.6+spread*5.0,1);
   d.material.opacity=1.04*Math.min(1,dt*7)*(1-dt/1.36);
  });
  batch.instanceMatrix.needsUpdate=true;
 }
 place(0);batch.computeBoundingSphere();
 // The batch bound must also contain the resting pieces at the toe.
 for(const path of tracks)for(const p of path)batch.boundingSphere!.expandByPoint(p);
 batch.boundingSphere!.radius+=r13?4:1;root.add(batch);
 let born=Infinity,last=-1,previous=0;
 return (s:number,time:number,reduced:boolean)=>{
  if(time<last||s<station-150)born=Infinity;
  if(s>=station-(r13?115:100)&&s<=station)born=Math.min(time,born);
  last=time;const age=reduced?0:Math.min(2.5,Math.max(0,time-born));
  if(previous!==age)place(age);previous=age;
 };
}

export function mountH3RanchOnly(world:T.Object3D){
 const root=new T.Group();root.name='H3 Ranch hazards';world.add(root);
 if(ranchRockfallEnabled){try{mountRanchRockfall(world,root);return;}catch(error){console.warn('Ranch rockfall fallback',error);return ranchStoneRun(world,root);}}
 if(r8Art)return ranchStoneRun(world,root);
}
export async function mountH3Banks(world:T.Object3D,leafAtlas=false,skipRanch=false,slice?:WorkSlice) {
  const stamp=(k:string)=>{if(import.meta.env.VITE_WR_MOBILE_TIMING==='1'||(import.meta.env.DEV&&wildRidgeLocalQuery().get('startupdiag')==='1'))performance.mark('wr-banks-'+k);};
  stamp('mount');
  const ford=integration!.ford;
  world.updateWorldMatrix(true,true);
  const targets:T.Mesh[]=[];
  world.traverseVisible(o=>{
    if(o instanceof T.Mesh && /^(Valley_(right|left)_graded_banks|Terrain001(?:_|$))/.test(o.name))
      targets.push(o);
  });
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,85);
  const support=h3GroundProbe('support',targets);
  function seat(s:number,side:number,extra:number) {
    const row=sample(s),u=side*(halfForSide(row,side)+row.shoulder+extra);
    const [x,y,z]=point(s,u);
    ray.ray.origin.set(x,y+40,z);
    const h=support(ray);
    if(h===undefined || !Number.isFinite(h))throw Error('H3 bank has no support at '+s);
    return new T.Vector3(x,h,z);
  }
  const zs=[3403,...ford.creek.crossingWidth.centers.flatMap(z=>[ford.z+z-28,ford.z+z+23]),4670];
  const sites=zs.flatMap(z=>[-1,1].map(side=>{
    const s=stationAtZ(z),p=seat(s,side,3.4);
    for(let dz=-42;dz<=42;dz++){
      const civil=bypassAt(z+dz);
      if(Math.hypot(p.x-civil.x,p.z-civil.z)<10)throw Error('H3 flag overlaps civil corridor at '+s);
    }
    return {s,side,p};
  }));
  {const budget=slice?.();if(budget)await budget;}stamp('flags-support-done');
  const root=new T.Group();
  root.name='H3 ford limits and cedar rockfall';
  const pole=new T.InstancedMesh(new T.CylinderGeometry(.055,.073,2.45,6),
    new T.MeshStandardMaterial({color:0x705848}),sites.length);
  const cloth=new T.BufferGeometry();
  cloth.setAttribute('position',new T.Float32BufferAttribute([
    0,2.38,0, .72,2.34,.12, 1.48,2.21,-.09,
    0,1.46,0, .72,1.47,.12, 1.48,1.63,-.09
  ],3));
  cloth.setIndex([0,3,1,1,3,4,1,4,2,2,4,5]);cloth.computeVertexNormals();
  const flags=new T.InstancedMesh(cloth,new T.MeshStandardMaterial({
    color:0xdf2429,side:T.DoubleSide,roughness:.94
  }),sites.length);
  const pose=new T.Object3D();
  sites.forEach(({s,side,p},i)=>{
    pose.position.copy(p);pose.position.y+=1.16;pose.rotation.set(0,0,0);
    pose.updateMatrix();pole.setMatrixAt(i,pose.matrix);
    // Positive road lateral points toward negative world X on a straight.
    const h=sample(s).heading;
    pose.position.copy(p);pose.rotation.y=-h+(side>0?Math.PI:0);
    pose.updateMatrix();flags.setMatrixAt(i,pose.matrix);
  });
  flags.name='H3 red cloth | both ford boundaries';
  pole.computeBoundingSphere();flags.computeBoundingSphere();root.add(pole,flags);

  function scenicRock(){
  const at=stationAtZ(6010), side=-1;
  const runs=[-1.6,0,1.9].map(ds=>({
    from:seat(at+ds,side,10),to:seat(at+ds+.65,side,3.4)
  }));
  if(runs.some(r=>r.from.y-r.to.y<1.25))throw Error('H3 rockfall lost its uphill source');
  const stone=new T.IcosahedronGeometry(1,0);
  const slate=new T.MeshStandardMaterial({color:0x817f74,roughness:.98,flatShading:true});
  const fragments=runs.map((r,i)=>{
    const mesh=new T.Mesh(stone,slate);mesh.name='H3 roadside slate '+i;
    mesh.scale.set(.65+i*.09,.42+i*.05,.55);root.add(mesh);
    r.from.y+=mesh.scale.y*.68;r.to.y+=mesh.scale.y*.68;mesh.position.copy(r.from);return mesh;
  });
  const signAt=at-116,sign=new T.Group();sign.position.copy(seat(signAt,side,3.5));
  sign.rotation.y=-sample(signAt).heading;
  const post=new T.Mesh(new T.BoxGeometry(.11,2.7,.11),pole.material);
  post.position.y=1.29;sign.add(post);
  const triangle=new T.Shape();triangle.moveTo(0,.91);triangle.lineTo(.94,-.69);
  triangle.lineTo(-.94,-.69);triangle.closePath();
  const plate=new T.ShapeGeometry(triangle);
  function face(color:number,scale:number,offset:number) {
    const m=new T.Mesh(plate,new T.MeshBasicMaterial({color,side:T.DoubleSide}));
    m.scale.setScalar(scale);m.position.set(0,2.23,offset);sign.add(m);
  }
  face(0xb32425,1,0);face(0xffe6aa,.79,-.024);
  for(const [x,y,r] of [[-.29,.18,.20],[-.02,.05,.14],[.21,-.17,.10]]){
    const mark=new T.Mesh(stone,slate);mark.scale.set(r,r,.035);
    mark.position.set(x,2.23+y,-.061);sign.add(mark);
  }
  const cliff=new T.Shape();
  cliff.moveTo(-.51,-.39);cliff.lineTo(-.51,.20);cliff.lineTo(-.35,-.02);
  cliff.lineTo(-.30,-.26);cliff.lineTo(-.09,-.39);cliff.closePath();
  const symbol=new T.Mesh(new T.ShapeGeometry(cliff),new T.MeshBasicMaterial({color:0x302b22,side:T.DoubleSide}));
  symbol.position.set(0,2.23,-.055);sign.add(symbol);
  sign.name='H3 advance rockfall sign';root.add(sign);
  return {at,runs,fragments};
  }
  const scenic=h3Pile?undefined:scenicRock();
  const cedar=world.getObjectByName('Wild Ridge cedar');
  if(h3Pile){
    const spill=wildRidgeLocalQuery().get('wrH3PileSpill')==='1';
    if(spill&&!cedar)throw Error('Missing Cedar for slide spill');
    mountCedarPile(root,seat,h3Pile,spill);
    if(spill)dressSlideSurface(cedar!,h3Pile.at);
    mountCedarLaneRock(world,root,seat);
  }
  stamp('cedar-pile-done');
  const pavement:T.Mesh[]=[];
  cedar?.traverseVisible(o=>{
    if(o instanceof T.Mesh && (Array.isArray(o.material)?o.material:[o.material]).some(m=>m.name==='Asphalt.001'))
      pavement.push(o);
  });
  const paveGround=h3GroundProbe('pavement',pavement);
  const xyz:number[]=[],rgb:number[]=[],indices:number[]=[];
  let seed=1129;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(const [z,mid,span,width] of h3LeafBeds){
    for(let i=0;i<400;i++){if(i%8===0){const budget=slice?.();if(budget)await budget;}
      const zz=z+(random()*2-1)*span,u=mid+(random()*2-1)*width;
      if(!leafCoverAt(zz,u))continue;
      if(Math.abs(Math.abs(u)-.84)<.32 && i%6!==0)continue;
      const s=stationAtZ(zz),[x,y,wz]=point(s,u);
      ray.ray.origin.set(x,y+4,wz);
      const ground=paveGround(ray);
      if(ground===undefined || Math.abs(ground-y)>.22)throw Error('H3 leaf patch off pavement at '+s);
      const a=random()*Math.PI,l=.15+.15*random(),w=l*.45;
      const tone=new T.Color([0xba8547,0x8f6938,0xb6a15e,0x715437][i%4]);
      const k=xyz.length/3;
      for(const [ds,du] of [[l,0],[0,w],[-l,0],[0,-w]]){
        const q=point(s+ds*Math.cos(a)-du*Math.sin(a),u+ds*Math.sin(a)+du*Math.cos(a));
        xyz.push(q[0],q[1]+ground-y+.026,q[2]);rgb.push(tone.r,tone.g,tone.b);
      }
      indices.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  const litter=new T.BufferGeometry();
  litter.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  litter.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  litter.setIndex(indices);litter.computeVertexNormals();litter.computeBoundingSphere();
  const leaves=new T.Mesh(litter,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  leaves.name='H3 cedar leaf beds';root.add(leaves);
  stamp('leafbeds-done');
  if(cedarCarpet&&leafAtlas){
    const trigger=new T.Object3D();trigger.name='Cedar exit leaf carpet';trigger.visible=false;root.add(trigger);
  }else if(cedarCarpet){
    // Reuse a folded patch of overlapping leaves, seated on the native asphalt.
    const a5Ribbon=naturalLeafBed&&(import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1');
    const vertices:number[]=[],tones:number[]=[],faces:number[]=[];
    const tint=new T.Color(),palette=a5Ribbon?[0x846c48,0x927654,0xa18558,0x74603e,0x917c59]:[0x885c35,0xbc884b,0xae7940,0x827147,0xd4a869];
    for(let i=0;i<30;i++){
      const angle=random()*Math.PI*2,r=Math.sqrt(random()),x=.62*r*Math.cos(angle),z=.75*r*Math.sin(angle);
      const yaw=random()*Math.PI*2,l=(.18+.13*random())*(a5Ribbon?.63:1),w=l*(.31+.19*random());
      const y=.009+.045*(1-r)+random()*.025,k=vertices.length/3;
      tint.setHex(palette[i%palette.length]);
      for(const [a,b,h] of [[-l,0,.01],[0,-w,0],[l,0,.018],[0,w,0],[.12*l,0,.035]]){
        vertices.push(x+a*Math.cos(yaw)-b*Math.sin(yaw),y+h,z+a*Math.sin(yaw)+b*Math.cos(yaw));
        tones.push(tint.r,tint.g,tint.b);
      }
      faces.push(k,k+4,k+1,k+1,k+4,k+2,k+2,k+4,k+3,k+3,k+4,k);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(tones,3));g.setIndex(faces);g.computeVertexNormals();
    const poses:T.Matrix4[]=[],p=new T.Object3D();
    const strays:T.Matrix4[]=[],bankSoil:T.Mesh[]=[];
    if(naturalLeafBed){
      for(const name of ['Terrain001_2','Terrain001_3','Shoulders']){
        const soil=cedar?.getObjectByName(name);
        if(!(soil instanceof T.Mesh))throw Error('Missing Cedar leaf soil '+name);
        bankSoil.push(soil);
      }
      bankSoil.push(...pavement);
    }
    const soilGround=h3GroundProbe('soil',bankSoil);
    const offsets=[-5.8,-2,1.8];
    const rows:number[][]=[];
    for(let s=carpetStart;s<=carpetEnd;s+=4){
      rows.push(offsets.map(u=>{
        const [x,y,z]=point(s,u);ray.ray.origin.set(x,y+4,z);
        const ground=paveGround(ray);
        if(ground===undefined || Math.abs(ground-y)>.24)throw Error('Missing Cedar leaf pavement at '+s+','+u);
        return ground-y;
      }));
    }
    const height=(s:number,u:number)=>{
      if(naturalLeafBed && u< -5.35){
        const [x,y,z]=point(s,u);
        ray.ray.origin.set(x,y+36,z);const hit=soilGround(ray);
        if(hit===undefined || !Number.isFinite(hit))throw Error('Unseated Cedar leaf pocket at '+s+','+u);
        return hit;
      }
      const v=(s-carpetStart)/4,i=Math.min(rows.length-2,Math.max(0,Math.floor(v))),j=u<-2?0:1;
      const a=(u-offsets[j])/3.8;
      const row=(k:number)=>T.MathUtils.lerp(rows[k][j],rows[k][j+1],a);
      return point(s,u)[1]+T.MathUtils.lerp(row(i),row(i+1),v-i);
    };
    for(let s=carpetStart+.7;s<carpetEnd;s+=1.12)for(let u=naturalLeafBed?-24.28:-5.8;u<2.2;u+=.84){const budget=slice?.();if(budget)await budget;
      const at=s+(random()-.5)*.65,across=u+(random()-.5)*.48,depth=litterDepth(at,across);
      const coverage=naturalLeafBed ? .14+.71*depth:Math.min(1,.18+1.25*depth);
      if(depth<.045 || random()>coverage)continue;
      const [x,,z]=point(at,across);
      p.position.set(x,height(at,across)+.015,z);
      p.rotation.set(-Math.atan(height(at+.5,across)-height(at-.5,across)),-sample(at).heading,
        -Math.atan(height(at,across+.5)-height(at,across-.5)),'YXZ');
      p.rotateY((random()-.5)*1.8);
      const size=(.43+.76*Math.sqrt(depth))*(a5Ribbon?.71:1);
      p.scale.set(size,(.42+1.32*depth)*(a5Ribbon?.66:1),size);
      p.updateMatrix();(naturalLeafBed && (at>7753 || depth<.22)?strays:poses).push(p.matrix.clone());
    }
    const bed=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),poses.length);
    poses.forEach((m,i)=>bed.setMatrixAt(i,m));bed.computeBoundingSphere();
    if(strays.length){
      const few=g.clone();few.setDrawRange(0,24); // Two folded leaves per instance on the open bank.
      const loose=new T.InstancedMesh(few,bed.material,strays.length);
      strays.forEach((m,i)=>loose.setMatrixAt(i,m));loose.computeBoundingSphere();
      loose.name='Cedar exit stray leaves';bed.add(loose);
    }
    bed.name='Cedar exit leaf carpet';bed.visible=false;root.add(bed);
  }
  stamp('leaf-carpet-done');
  world.add(root);
  if(!scenic){
    let ranch:ReturnType<typeof ranchStoneRun>|undefined;
    if(!skipRanch&&ranchRockfallEnabled){
      try{mountRanchRockfall(world,root);}
      catch(error){console.warn('WR Ranch rockfall retained visual-only baseline',error);ranch=ranchStoneRun(world,root);}
    }else if(!skipRanch&&r8Art)ranch=ranchStoneRun(world,root);
    stamp('ranch-rock-done');
    const collapse=h3Pile&&(import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrH3R10')==='1'
      ?mountCedarSlopeCollapse(root,seat,h3Pile.at):undefined;
    stamp('scenic-collapse-done');
    return (s:number,t:number,reduced=false)=>{ranch?.(s,t,reduced);collapse?.(s,t,reduced);};
  }
  const {at,runs,fragments}=scenic;
  let born=Infinity,last=-Infinity;
  let lastAge=-1;
  return (s:number,time:number,reduced=false)=>{
    if(time<last || s<at-160)born=Infinity;
    last=time;
    if(s>=at-68 && s<=at+4)born=Math.min(born,time);
    const age=Math.min(2,Math.max(0,time-born));
    if(age===lastAge)return;
    lastAge=age;
    fragments.forEach((o,i)=>{
      const t=T.MathUtils.smoothstep(age-i*.17,0,1.18);
      o.position.lerpVectors(runs[i].from,runs[i].to,t);
      o.position.y+=(reduced?0:.24)*Math.sin(t*Math.PI);
      o.rotation.set(t*(1.2+i*.19),t*.44,t*(1.6+i*.3));
    });
  };
}
