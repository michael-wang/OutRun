import * as T from 'three';
import {halfForSide,highwayCenter,integration,sample,stationAtZ} from './canyon-road';

/** Old upper bypass needed a supported grade in this notch. This small stone
 * toe exposes that structure on the Ford side without moving either road. */
export function mountFordStoneToe(world:T.Object3D){
 const ford=world.getObjectByName('Wild Ridge ford'),meta=integration?.ford;
 if(!ford||!meta)return;
 const bench=ford.getObjectByName('Graded_upper_road_earthwork_-_return_bench');
 const bank=ford.getObjectByName('Valley_right_graded_banks_and_main_road_bed');
 if(!(bench instanceof T.Mesh)||!bank)return;
 world.updateWorldMatrix(true,true);
 const side=new Map<T.Material,T.Side>();
 for(const o of [bench,bank])o.traverse(x=>{
  if(!(x instanceof T.Mesh))return;
  for(const m of Array.isArray(x.material)?x.material:[x.material]){
   if(!side.has(m))side.set(m,m.side);m.side=T.DoubleSide;
  }
 });
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 function height(x:number,z:number,o:T.Object3D){
  ray.ray.origin.set(x+meta!.x,400,z+meta!.z);
  const h=ray.intersectObject(o,true)[0];return h?h.point.y-meta!.y:NaN;
 }
 const cov:Array<[number,number,number]>=[];
 const from=stationAtZ(meta.z+1440),to=stationAtZ(meta.z+1530);
 for(let s=from;s<=to;s+=.70){
  const a=sample(s);cov.push([a.x,a.z,Math.max(halfForSide(a,-1),halfForSide(a,1))+a.shoulder]);
 }
 function clearance(x:number,z:number){
  const wx=x+meta!.x,wz=z+meta!.z;
  let a=Infinity,b=Infinity;
  for(const [u,v,r] of cov)a=Math.min(a,Math.hypot(wx-u,wz-v)-r);
  for(let i=-10;i<=10;i++){const h=highwayCenter(wz+i);b=Math.min(b,Math.hypot(wx-h.x,i));}
  return [a,b] as const;
 }
 const vs:number[]=[],cs:number[]=[],ids:number[]=[];const shade=new T.Color();
 let minRace=Infinity,minUpper=Infinity,maxFace=0,n=0;
 const smooth=T.MathUtils.smoothstep;
 function patch(v:Array<[number,number,number]>,tint:number,gain:number){
  const k=vs.length/3;
  shade.setHex(tint).multiplyScalar(gain);
  for(const a of v){vs.push(...a);cs.push(shade.r,shade.g,shade.b);}
  for(let i=2;i<v.length;i++)ids.push(k,k+i-1,k+i);
 }
 type Cross={y:number;top:number;outer:number;run:number;floor:number};
 function at(z:number):Cross|undefined{
  const fall=smooth(z,1457,1474)*(1-smooth(z,1499,1507));
  if(fall<.05)return;
  let best:{x:number;gap:number;native:number;upper:number}|undefined;
  for(let x=6.3;x<=16.7;x+=.44){
   const [race,highway]=clearance(x,z);
   if(race<2.1||highway<8.65)continue;
   const native=height(x,z,bank!),top=height(x-.40,z,bench!);
   if(!Number.isFinite(native)||!Number.isFinite(top))continue;
   const gap=top-native;
   if(gap>1.05&&gap<8.5&&(!best||gap>best.gap*.91&&x>best.x))best={x,gap,native,upper:top};
  }
  if(!best)return;
  const outer=best.x+Math.min(1.45,best.gap*.38)*fall;
  const [free,upper]=clearance(outer,z);
  if(free<1.6||upper<8.55)return;
  minRace=Math.min(minRace,free,clearance(best.x,z)[0]);
  minUpper=Math.min(minUpper,upper,clearance(best.x,z)[1]);
  const under=height(outer,z,bank!);
  if(!Number.isFinite(under))return;
  const top=best.native+Math.min(5.3,best.gap-.12)*fall;
  return {y:best.native,top,outer,run:best.x,floor:Math.min(under,best.native)-.18};
 }
 let q:Cross|undefined;
 for(let i=0;i<=52;i++){
  const z=1457+i*.96,a=at(z);
  if(a&&q&&Math.abs(a.outer-q.outer)<2.3&&Math.abs(a.top-q.top)<1.8){
   const s=z-.96,tiers=Math.max(2,Math.floor((a.top-a.floor)/.58));for(let k=0;k<tiers;k++){
    const l=k/tiers,u=(k+1)/tiers;
    const lip=(o:Cross,t:number)=>o.outer+(o.run-o.outer)*t;
    const y=(o:Cross,t:number)=>o.floor+(o.top-o.floor)*t;
    const x0=lip(q,l),x1=lip(a,l),x2=lip(a,u),x3=lip(q,u);
    const k0=k%3===0?0x878275:k%3===1?0x96917d:0x766e60;
    const mix=.90+.12*Math.sin(i*2.21+k*1.39)**2;
    patch([[x0,y(q,l),s],[x1,y(a,l),z],[x2,y(a,u),z],[x3,y(q,u),s]],k0,mix);
    if(k%2===1)patch([[x3+.024,y(q,u)-.038,s],[x2+.024,y(a,u)-.038,z],
      [x2+.028,y(a,u)+.012,z],[x3+.028,y(q,u)+.012,s]],0x666353,1.02);
   }
   patch([[q.run,q.top,s],[a.run,a.top,z],[a.run-.48,a.top-.22,z],
    [q.run-.48,q.top-.22,s]],0x7d7b65,1);
   maxFace=Math.max(maxFace,a.top-a.floor);n++;
  }
  q=a;
 }
 for(const [m,s] of side)m.side=s;
 if(!ids.length)return;
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));
 g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(ids);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));
 m.name='AP04 | old highway rock revetment at Ford exit';ford.add(m);
 return {n,triangles:ids.length/3,minRace,minUpper,maxFace};
}
