import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {point,sample} from './canyon-road';
import {draggedLeafRibbon} from './leaf-ribbon';
import {h3GroundProbe} from './wr-h3-ground-bake';

export const extraLitterEnabled=()=>(import.meta.env.DEV||import.meta.env.PROD)&&wildRidgeLocalQuery().get('wrH3ForestLitter')==='1';

import {fields} from "./a4-forest-litter-fields";
const lerp=T.MathUtils.lerp;
export const inExtraLitter=(s:number)=>fields.some(f=>s>=f.lo&&s<=f.hi);

export function extraLitterDepth(s:number,u:number){
 const f=fields.find(a=> s>=a.lo && s<=a.hi);if(!f)return 0;
 return draggedLeafRibbon(s,u*f.side,f.lo,f.hi,f.root,f.tip);
}

export function mountForestLitter(world:T.Object3D,openingOnly=false){
 const root=new T.Group();root.name='R11 | additional grounded forest litter';
 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const palette=[0x846c48,0x927654,0xa18558,0x74603e,0x917c59];
 const color=new T.Color();
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,62);
 const tests:number[]=[];
 let seed=58;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 world.updateMatrixWorld(true);
 for(const [field,f] of fields.entries()){
  if(openingOnly&&field>0)break;
  const zone=world.getObjectByName(f.zone);
  if(!zone)throw Error('Missing forest litter terrain '+f.zone);
  const ground:T.Mesh[]=[];
  zone.traverseVisible(m=>{
   if(m instanceof T.Mesh && !(m instanceof T.InstancedMesh) && /terrain|shoulder|road|asphalt|grass/i.test(m.name+' '+[m.material].flat().map(x=>x.name).join(' ')))ground.push(m);
  });
  if(!ground.length)throw Error('Missing native litter bed support');
  const onGround=h3GroundProbe(`forest-${field}`,ground,62);
  let valid=0,asphalt=0;
  for(let s=f.lo+.6;s<f.hi;s+=.86)for(let u=Math.min(1.1,f.tip-1.0);u<20;u+=.68){
   const at=s+(rnd()-.5)*.6,v=f.side*(u+(rnd()-.5)*.52),depth=extraLitterDepth(at,v);
   if(depth<.075||rnd()>.17+.68*depth)continue;
   const [x,y,z]=point(at,v);ray.ray.origin.set(x,y+29,z);
   const groundY=onGround(ray);
   if(groundY===undefined||!Number.isFinite(groundY)||Math.abs(groundY-y)>21)continue;
   const road=sample(at);
   if(Math.abs(u)<road.half-1&&Math.abs(groundY-y)>.21)continue;
   let gx=-Math.sin(road.heading)*road.grade,gz=Math.cos(road.heading)*road.grade;
   if(Math.abs(u)>=road.half-1){
    const h=(dx:number,dz:number)=>{ray.ray.origin.set(x+dx,y+29,z+dz);return onGround(ray);};
    const dx=h(.43,0),dz=h(0,.43);
    if(dx===undefined||dz===undefined||Math.abs(dx-groundY)>.52||Math.abs(dz-groundY)>.52)continue;
    gx=(dx-groundY)/.43;gz=(dz-groundY)/.43;
   }
   valid++;if(Math.abs(u)<road.half-1)asphalt++;
   const leafCount=Math.round(7+depth*12),r=.37+.25*depth;
   for(let j=0;j<leafCount;j++){
    const h=rnd()*6.283,r2=r*Math.sqrt(rnd());
    const along=r2*1.37*Math.cos(h),across=r2*.69*Math.sin(h);
    const cx=x-Math.sin(road.heading)*along-Math.cos(road.heading)*across,cz=z+Math.cos(road.heading)*along-Math.sin(road.heading)*across;
    const a=rnd()*6.283,w=lerp(.06,.104,rnd()),k=positions.length/3;
    const len=w*(1.55+rnd()*.34),lift=.015+depth*.015;
    const yAt=(px:number,pz:number)=>groundY+lift+(px-x)*gx+(pz-z)*gz;
    const ca=Math.cos(a),sa=Math.sin(a),xfb=cx-len*ca,zfb=cz-len*sa,xr=cx-w*sa,zr=cz+w*ca;
    const xf=cx+len*ca,zf=cz+len*sa,xl=cx+w*sa,zl=cz-w*ca;
    positions.push(xfb,yAt(xfb,zfb),zfb,xr,yAt(xr,zr)+.013,zr,xf,yAt(xf,zf),zf,xl,yAt(xl,zl)+.034,zl);
    indices.push(k,k+1,k+2,k,k+2,k+3);
    color.setHex(palette[Math.floor(rnd()*palette.length)]);
    for(let n=0;n<4;n++)colors.push(color.r,color.g,color.b);
   }
  }
  if(valid<85||asphalt<15)throw Error('Unseated forest leaf patches '+f.zone+' '+valid+'/'+asphalt);
  tests.push(valid,asphalt);
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
 root.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
 world.add(root);
 console.info('WR forest litter grounded '+JSON.stringify(tests));
 return root;
}
export async function mountBakedFollowingLitter(owner:T.Group,signal:AbortSignal,tiles:readonly number[]=[0,1,2]){
 const mat=(owner.children[0] as T.Mesh).material;
 const counts=[[89136,44568],[238200,119100],[237084,118542]];
 for(const [i,[c,n]] of counts.entries()){
  if(!tiles.includes(i))continue;
  const url=import.meta.env.BASE_URL+"runtime/wild-ridge-integrated/late-litter-"+i+".bin.gz";
  const r=await fetch(url,{signal});if(!r.ok)throw Error("Missing baked forest field "+i);
  let bytes=await r.arrayBuffer();const header=new Uint8Array(bytes,0,2);
  if(header[0]===31&&header[1]===139)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  if(bytes.byteLength!==(3*c+n)*4)throw Error("Wrong baked forest field size");
  await new Promise<number>(ok=>requestAnimationFrame(ok));signal.throwIfAborted();
  const g=new T.BufferGeometry();for(const [j,name] of ["position","color","normal"].entries())g.setAttribute(name,new T.BufferAttribute(new Float32Array(bytes,j*c*4,c),3));
  g.setIndex(new T.BufferAttribute(new Uint32Array(bytes,3*c*4,n),1));const m=new T.Mesh(g,mat);m.name="Baked foliage field "+i;owner.add(m);
 }
}