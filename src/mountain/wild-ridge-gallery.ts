import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {integration,point,stationAtZ} from './canyon-road';
import {groundSampler,ridgePolish} from './wild-ridge-habitat';

export function cedarGalleryStations(){
  const cedar=integration?.regions.find(r=>r.id==='cedar');
  return cedar?[stationAtZ(cedar.entryZ+646),stationAtZ(cedar.entryZ+724)] as const:null;
}
// Only the player car is shaded: the bright exit and the world beyond stay unchanged.
export function cedarBoreCarLight(root:T.Object3D){
 const span=cedarGalleryStations();
 const light={value:1};
 if(!span||!ridgePolish()||!(import.meta.env.DEV||import.meta.env.PROD)||(!import.meta.env.PROD&&import.meta.env.VITE_WR_R13_BEATS!=='1'))return null;
 const copies=new Map<T.Material,T.Material>();
 const shaded=(original:T.Material)=>{
  if(!(original instanceof T.MeshStandardMaterial))return original;
  const cached=copies.get(original);if(cached)return cached;
  const local=original.clone();
  const key=original.customProgramCacheKey();
  local.customProgramCacheKey=()=>key+'|cedar-bore-car-light-v1';
  local.onBeforeCompile=(shader,renderer)=>{
   original.onBeforeCompile.call(local,shader,renderer);
   const marker='#include <opaque_fragment>';
   if(!shader.fragmentShader.includes(marker)||!shader.fragmentShader.includes('totalEmissiveRadiance'))return;
   shader.uniforms.wrBoreCarLight=light;
   shader.fragmentShader='uniform float wrBoreCarLight;\n'+shader.fragmentShader.replace(marker,
    'outgoingLight = mix(totalEmissiveRadiance, outgoingLight, wrBoreCarLight);\n'+marker);
  };
  copies.set(original,local);return local;
 };
 root.traverse(o=>{if(o instanceof T.Mesh)o.material=Array.isArray(o.material)?o.material.map(shaded):shaded(o.material);});
 const [a,b]=span;
 return {at(station:number){
  const shade=T.MathUtils.smoothstep(station,a-5,a+17)*(1-T.MathUtils.smoothstep(station,b-17,b+8));
  const lamp=.055*Math.pow((1+Math.cos((station-a)*Math.PI*2/10.8))*.5,7);
  light.value=1-shade*(.58-lamp);
 },inspect:()=>({gain:light.value,materials:copies.size})};
}
export const CEDAR_FLOOR_CLEARANCE=5.5;
const HILL=-8.75, VALLEY=8.70, REAR=-19.5;
const stone=0x928b7f, shell=0xada797, support=0x898479;

/** Short open rockfall shelter on Cedar's measured left cut. The outside
 * piers remain beyond the sealed shoulder; nothing registers a collider or
 * changes the official road. The backed retaining wall grades into the slope. */
export function addCedarGallery(world:T.Object3D) {
 const span=cedarGalleryStations();
 if(!span||!ridgePolish())return;
 const [a,b]=span,len=b-a;
 const group=new T.Group();
 group.name='Cedar rockfall gallery';world.add(group);
 const terrain=groundSampler(world);
 const cap=new T.MeshStandardMaterial({color:shell,roughness:.96,side:T.DoubleSide});
 const face=new T.MeshStandardMaterial({color:stone,roughness:.98,side:T.DoubleSide});
 const pillar=new T.MeshStandardMaterial({color:support,roughness:.93});
 const rows=Math.ceil(len/3);
 const ap02=wildRidgeLocalQuery().get('wrAp02')!=='0';
 if(ap02){const map=cedarConcrete(); cap.map=map;face.map=map; face.color.setHex(0xa6a397);}
 function mesh(name:string,lines:((d:number)=>readonly [number,number,number])[],material:T.Material){
  const vertices:number[]=[],indices:number[]=[],uv:number[]=[];
  for(let j=0;j<=rows;j++){
    const d=a+len*j/rows;
       const datum=point(d,0)[1];
   for(const [i,line] of lines.entries()){
    const xyz=line(d);vertices.push(...xyz);
    uv.push((d-a)/11.6,name.startsWith('Continuous concrete') ? i*.84 : (xyz[1]-datum)/3.4);
   }
    for(let i=0;j&&i<lines.length-1;i++){
     const t=j*lines.length+i,p=t-lines.length;
     indices.push(p,t,p+1,p+1,t,t+1);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
  const o=new T.Mesh(g,material);o.name=name;group.add(o);
 }
  const under=CEDAR_FLOOR_CLEARANCE,roof=under+.72;
 const ceiling=under+(ap02?.275:0);
 mesh('Continuous concrete rockfall roof',[
  d=>point(d,HILL-.38,ceiling),d=>point(d,VALLEY+.48,ceiling),d=>point(d,VALLEY+.48,roof),
  d=>point(d,HILL-.38,roof),d=>point(d,HILL-.38,ceiling)
 ],cap);
 mesh('Rock slope embankment behind parapet',[
  d=>point(d,HILL-.38,roof),d=>point(d,-12.5,roof+.7),
  d=>{const p=point(d,REAR);return [p[0],terrain(d,REAR)-.22,p[2]] as const;}
 ],face);
 mesh('Inboard rock-cut support wall',[
  d=>{const p=point(d,HILL);return [p[0],terrain(d,HILL)-.3,p[2]] as const;},
  d=>point(d,HILL,under)
 ],face);
 // A closed headwall makes the visible end of the earth-backed wing read
 // as cut-and-cover engineering rather than a thin, floating roof wing.
 const endFascia=new T.MeshStandardMaterial({color:0xbcb4a3,roughness:.92,side:T.DoubleSide});
 for(const [d,sgn] of [[a,-1],[b,1]] as const){
  const end=d+sgn*.016;
  const toe=point(end,REAR),top=point(end,-12.5,roof+.7),ridge=point(end,HILL-.38,roof);
  const base=point(end,HILL-.38);
  const verts=[...point(end,HILL-.38,under),...point(end,VALLEY+.48,under),
    ...point(end,HILL-.38,roof),...point(end,VALLEY+.48,roof),
    toe[0],terrain(end,REAR)-.27,toe[2],...top,...ridge,
    base[0],terrain(end,HILL-.38)-.25,base[2]];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setIndex([0,1,2,1,3,2,4,5,7,5,6,7]);g.computeVertexNormals();
  const o=new T.Mesh(g,endFascia);o.name='Stone-faced earth wing and portal fascia';group.add(o);
 }

 const box=new T.BoxGeometry(1,1,1), dummy=new T.Object3D(),dr=new T.Vector3();
 const n=Math.ceil(len/10.8),piers=new T.InstancedMesh(box,pillar,n+1);
 const trim=new T.InstancedMesh(box,new T.MeshLambertMaterial({color:0xb0a58a}),n+1);
 const lamps=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0xf3ddad}),n+1);
 for(let i=0;i<=n;i++){
   const d=a+len*i/n,p=point(d,VALLEY,under+.08),f=point(d+1,VALLEY,under+.08);
   const y=terrain(d,VALLEY)-.48;
   dummy.position.set(p[0],(p[1]+y)/2,p[2]);dummy.lookAt(dr.set(f[0],dummy.position.y,f[2]));
   dummy.scale.set(i===0||i===n?.98:.63,p[1]-y,i===0||i===n?1.10:.78);dummy.updateMatrix();piers.setMatrixAt(i,dummy.matrix);
   dummy.position.set(p[0],p[1]-.31,p[2]);dummy.scale.set(1.15,.42,1.12);dummy.updateMatrix();trim.setMatrixAt(i,dummy.matrix);
   const l=point(d,-5.8,ceiling-.09);
   dummy.position.set(...l);dummy.scale.set(.25,.12,.78);dummy.updateMatrix();lamps.setMatrixAt(i,dummy.matrix);
 }
 piers.name='Valley-side founded piers';trim.name='Pier capitals';lamps.name='Flush warm guide fixtures';group.add(piers,trim,lamps);
 // Fixed diffuse shadow along the original grade. The open side is lighter;
 // taper at both ends and don't dim the road markings into unreadability.
 const xy:number[]=[],rgba:number[]=[],tri:number[]=[],us=[-7.5,-4.8,0,4.8,7.5];
 for(let j=0;j<=rows;j++){
  const x=j/rows,d=a+len*x,edge=Math.min(1,x*17,(1-x)*17);
  for(const [i,u] of us.entries()){
   xy.push(...point(d,u,.014));rgba.push(.07,.065,.056,(.31-.038*i)*edge);
   if(j&&i){const k=j*us.length+i,p=k-us.length;tri.push(p-1,k-1,p,p,k-1,k);}
  }
 }
 const sh=new T.BufferGeometry();sh.setAttribute('position',new T.Float32BufferAttribute(xy,3));sh.setAttribute('color',new T.Float32BufferAttribute(rgba,4));sh.setIndex(tri);
 const shadow=new T.Mesh(sh,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
 shadow.name='Open-sided gallery shade';group.add(shadow);
 if(ap02)dressCedarGallery(group,a,b,terrain);
 if((import.meta.env.DEV||import.meta.env.PROD)&&(import.meta.env.PROD||import.meta.env.VITE_WR_R13_BEATS==='1')){
  // Close the bore's middle, keeping a windowed transition at both ends.
  // Everything stays behind the valley rail and under the existing roof.
  const g=new T.BufferGeometry(),v:number[]=[],ix:number[]=[],c:number[]=[];
  const head=a+8,tail=b-9,n=Math.ceil((tail-head)/1.55);
  for(let i=0;i<=n;i++){
   const s=head+(tail-head)*i/n,lip=Math.min(1,i/2,(n-i)/2);
   const p=point(s,VALLEY);
   const y=terrain(s,VALLEY)-.24;
   for(const xyz of [[p[0],Math.min(p[1]-.24,y),p[2]],point(s,VALLEY,2.1),point(s,VALLEY,ceiling+.18)]){
    v.push(...xyz);const q=.80+.06*Math.sin(i*.55)+.11*(1-lip);c.push(q,q*.96,q*.89);
   }
   if(i)for(let j=0;j<2;j++){const k=i*3+j,p=k-3;ix.push(p,k,p+1,p+1,k,k+1);}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();
  const wall=new T.Mesh(g,new T.MeshStandardMaterial({color:0x5e6269,roughness:.99,side:T.DoubleSide,vertexColors:true}));
  wall.name='Cedar short tunnel | rockfall shelter closed bore';group.add(wall);
  group.getObjectByName('AP02 | static light from open bays')?.removeFromParent();
  const vv:number[]=[],cc:number[]=[],ii:number[]=[];
  for(let i=0;i<=n+12;i++){
   const s=a-5+(b-a+10)*i/(n+12);
   const weight=T.MathUtils.smoothstep(s,a-5,a+15)*(1-T.MathUtils.smoothstep(s,b-18,b+5));
   const pool=.11+.18*Math.cos((s-a)*Math.PI/10.8)**12;
   for(const u of [-7.55,-4.1,0,4.1,7.55]){
    vv.push(...point(s,u,.062));cc.push(.041,.060,.082,weight*(.68-pool*Math.exp(-((u+3.4)**2)/22)));
   }
   if(i)for(let j=0;j<4;j++){const k=i*5+j,p=k-5;ii.push(p,k,p+1,p+1,k,k+1);}
  }
  const shade=new T.BufferGeometry();shade.setAttribute('position',new T.Float32BufferAttribute(vv,3));shade.setAttribute('color',new T.Float32BufferAttribute(cc,4));shade.setIndex(ii);
  const liner=new T.Mesh(shade,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));
  liner.name='Cedar short tunnel | shaded deck and light pools';liner.renderOrder=2;group.add(liner);
 }
}

function dressCedarGallery(group:T.Group,a:number,b:number,ground:ReturnType<typeof groundSampler>){
 const under=CEDAR_FLOOR_CLEARANCE, roof=under+.72, len=b-a, bays=Math.ceil(len/10.8);
 const detail=new T.Group();detail.name='AP02 | cedar gallery details';group.add(detail);
 const box=new T.BoxGeometry(1,1,1), mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.94});
 const count=3*(bays+1)+4*(bays-1)+6;
 const hardware=new T.InstancedMesh(box,mat,count);
 const o=new T.Object3D(), f=new T.Vector3(), c=new T.Color();
 let n=0;
 function beam(d:number,u:number,h:number,x:number,y:number,z:number,tint:number){
   const p=point(d,u,h), ahead=point(d+1,u,h);
   o.position.set(...p);o.lookAt(f.set(ahead[0],p[1],ahead[2]));
   o.scale.set(x,y,z);o.updateMatrix();hardware.setMatrixAt(n,o.matrix);
   hardware.setColorAt(n++,c.setHex(tint));
 }
 for(let i=0;i<=bays;i++){
  const d=a+len*i/bays, at=(i===0?d+.2:i===bays?d-.2:d);
  const pale=i%3===1?0xc7b8a1:0xb5a991;
  // Beams bottom at 5.5 m; clear span and authored girder envelope unchanged.
  beam(at,(HILL+VALLEY)*.5,under+.137,VALLEY-HILL+.38,.273,.56,pale);
  beam(at,VALLEY-.02,roof-.13,.18,.16,.61,0x766e60);
  const towerY=ground(at,VALLEY);
  beam(at,VALLEY,Math.max(-.2,towerY-point(at,VALLEY)[1]+.18),i===0||i===bays?1.20:.85,.42,1.12,0x5c5b51);
  if(i===0||i===bays)continue;
  // Hillside-side drainage and traces of seepage. All are behind the shoulder.
  const pipe=HILL+.11;
  beam(d,pipe,2.72,.081,5.02,.10,0x615d51);
  beam(d,pipe+.011,.62,.11,.10,.19,0x8e826d);
  beam(d,pipe+.011,3.11,.11,.115,.19,0x8e826d);
  beam(d,pipe+.04,5.30,.14,.17,.18,0x5e5c4f);
 }
 for(const [d,dir] of [[a,-1],[b,1]] as const){
  beam(d+dir*.19,VALLEY,2.03,1.0,.66,.15,0x454641);
  beam(d+dir*.28,VALLEY,2.10,1.0,.14,.058,0xc4a563);
  beam(d+dir*.29,VALLEY,1.88,1.0,.082,.060,0xe0cb8e);
 }
 hardware.count=n;hardware.name='AP02 | gallery ribs, drain hardware, portal markers';detail.add(hardware);
 // Per-opening soft wash on the non-interactive road surface. This marks
 // an opening with valley daylight, rather than six local dynamic lights.
 const verts:number[]=[], col:number[]=[], tris:number[]=[];
 function patch(ds:number[],us:number[], build:(d:number,u:number)=>[number,number,number,number]){
  const base=verts.length/3,nc=us.length;
  for(const [i,d] of ds.entries())for(const [j,u] of us.entries()){
   verts.push(...point(d,u,.022));col.push(...build(d,u));
   if(i&&j){const k=base+i*nc+j,p=k-nc;tris.push(p-1,k-1,p,p,k-1,k);}
  }
 }
 const bay=len/bays;
 for(let i=0;i<bays;i++){
  const mid=a+bay*(i+.5), ds=[mid-bay*.43,mid-bay*.19,mid+bay*.12,mid+bay*.41];
  patch(ds,[1.2,3.2,5.7,7.65],(d,u)=>[.74,.73,.58,
    .105*Math.sin(Math.PI*(d-ds[0])/(ds[3]-ds[0]))*T.MathUtils.smoothstep(u,1.2,7.65)]);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(col,4));geo.setIndex(tris);
 const wash=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
 wash.name='AP02 | static light from open bays';wash.renderOrder=3;detail.add(wash);
 // Shaded ferns occur in groups at the uphill entrance; lighter grass
 // occurs outside the valley-side exit. Sample the existing slope near,
 // not under, the sealed shoulder; no forest density or collider changes.
 const foliageGeo=new T.BufferGeometry();
 foliageGeo.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0, .62,.35,0, .20,.20,.075, 0,0,0, .20,.2,.075,.20,.20,-.075,
  .62,.35,0,.20,.20,-.075,.20,.20,.075],3));
 foliageGeo.computeVertexNormals();
 const shoots=new T.InstancedMesh(foliageGeo,new T.MeshLambertMaterial({side:T.DoubleSide}),384);
 let k=0;
 const seed=(x:number)=>{const v=Math.sin(x*144.987+63.31)*44856.932;return v-Math.floor(v);};
 const parcels=[[-92,-57,-1],[-46,-8,-1],[-35,-15,1],[12,32,1],[46,68,1]] as const;
 for(const [ci,[start,end,side]] of parcels.entries())for(let i=0;i<11;i++){
  const d=(start<0?a:b)+T.MathUtils.lerp(start,end,(i+.75*seed(i+17*ci))/11);
  const u=side*(9.6+seed(i*3+ci*31)*3.1);
  const p=point(d,u);const y=ground(d,u);
  const style=side<0?0x41583a:0x6b7348;
  for(let j=0;j<6;j++){
   o.position.set(p[0],y-.095,p[2]);
   o.rotation.set(0,Math.PI*2*(j/6+seed(i+ci*7)),0);
   const scale=.45+.85*seed(i*7+ci*5+j*13);
   o.scale.set(scale,scale*(side<0?1.03:.80),scale);
   o.updateMatrix(); shoots.setMatrixAt(k,o.matrix);
   shoots.setColorAt(k++,c.setHex(style).multiplyScalar(.81+.29*seed(i+j*4+ci*17)));
  }
 }
 shoots.count=k;shoots.name='AP02 | clustered fern and grass silhouettes';detail.add(shoots);
}


function cedarConcrete(){
 const size=128, data=new Uint8Array(size*size*4);
 const rand=(x:number)=>{const r=Math.sin(x*129.091+83.027)*39217.178;return r-Math.floor(r);};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size;
  const damp=(Math.pow(Math.max(0,Math.sin(u*44.0+.14*Math.sin(v*8))),4)*.09+
    Math.pow(Math.max(0,Math.cos(u*17-.17*Math.cos(v*7))),8)*.09)*
    (.38+.62*Math.pow(v,.65));
  const grain=.978-damp+(rand(x+y*size)-.5)*.09+.048*Math.sin(u*18.82)*Math.sin(v*12.55);
  const pour=(x<2?.78:x<4?.94:1)*(y===0?.92:1);
  const shelter=Math.min(1,grain*pour*.99);
  const i=(x+y*size)*4; data[i]=255*shelter;data[i+1]=255*shelter*.982;data[i+2]=255*shelter*.951;data[i+3]=255;
 }
 const t=new T.DataTexture(data,size,size,T.RGBAFormat);
 t.name='AP02 | formed concrete with damp traces';t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
 return t;
}
