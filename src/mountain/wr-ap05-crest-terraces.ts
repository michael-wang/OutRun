import * as T from 'three';
import {halfForSide,integration,sample,stationAtZ} from './canyon-road';

/** Grounded retaining benches for the hamlet. Screened from racing travel
 * by the existing slope; never treated as a road or a collider. */
export function mountCrestServiceTerraces(crest:T.Object3D){
 const soil=crest.getObjectByName('Terrain'),bridge=integration?.bridge;
 if(!soil||!bridge)return;
 crest.updateWorldMatrix(true,true);
 const v=new T.Vector3(),ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 function ground(x:number,z:number){
  ray.ray.origin.copy(crest.localToWorld(v.set(x,530,z)));
  const h=ray.intersectObject(soil!,true)[0];
  return h?crest.worldToLocal(h.point).y:NaN;
 }
 const ranges:(readonly[number,number,number])[]=[];
 for(let s=stationAtZ(bridge.z+1110);s<=stationAtZ(bridge.z+1210);s+=2){
  const p=sample(s);ranges.push([p.x,p.z,Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder]);
 }
 function clear(x:number,z:number){
  crest.localToWorld(v.set(x,0,z));
  return Math.min(...ranges.map(([x,z,w])=>Math.hypot(v.x-x,v.z-z)-w));
 }
 // Three wide treads spread the descent along the contours, instead of a
 // uniform floating path. The upper tread shares the upper plinth level.
 const steps=[
   {x:-7.7,z:1152.8,l:7.0,b:1.82,y:182.65,course:.571},
   {x:-8.3,z:1159.6,l:7.3,b:1.75,y:178.60,course:.586},
   {x:-11.8,z:1166.9,l:8.0,b:1.69,y:171.51,course:.596},
   {x:-14.6,z:1172.6,l:5.5,b:1.63,y:166.02,course:.598},
 ] as const;
 const ps:number[]=[],cs:number[]=[],ix:number[]=[];
 const tint=new T.Color();
 let low=Infinity,high=0,minRoad=Infinity,found=0;
 const boundCorner=(x:number,z:number,y:number)=>[x,y,z] as const;
 const add=(a:readonly number[],b:readonly number[],c:readonly number[],d:readonly number[],shade:number)=>{
  const i=ps.length/3; for(const v of [a,b,c,d]){ps.push(...v);tint.setHex(shade);cs.push(tint.r,tint.g,tint.b);}
  ix.push(i,i+1,i+2,i,i+2,i+3);
 };
 for(const [i,{x,z,l,b,y,course}] of steps.entries()){
  // Long side follows the real local contour. Per-panel points have the
  // native bank embedded below their vertical structural face.
  const to=(s:number,u:number)=>[x+course*s+u*.935,z+s-u*.353] as const;
  const n=Math.ceil(l/1.10);
  for(let j=0;j<n;j++){
   const from=-l/2+l*j/n,next=-l/2+l*(j+1)/n;
   const a=to(from,-b*.5),q=to(next,-b*.5),c=to(next,b*.50),d=to(from,b*.50);
   const sections=[a,q,c,d] as const;
   const g=sections.map(p=>ground(...p)),margin=Math.min(...sections.map(p=>clear(...p)));
   if(g.some(x=>!Number.isFinite(x))||margin<9||y-Math.min(...g)>4.3||Math.max(...g)-y>3.2)continue;
   if(Math.min(g[0],g[1])>y+.05)continue;
   const tint=(j+i)%3;
   add(boundCorner(...a,y),boundCorner(...q,y),boundCorner(...c,y),boundCorner(...d,y),[0xbbb194,0xb6a88d,0xc1b599][tint]);
   const heights=[Math.min(g[0]-.3,y-.24),Math.min(g[1]-.3,y-.24)];
   add(boundCorner(...a,heights[0]),boundCorner(...q,heights[1]),boundCorner(...q,y),boundCorner(...a,y),[0x9b8d73,0xa0937c,0x94896e][tint]);
   // A short cap on each course gives low relief without another texture.
   const cY=Math.max(g[0]+.08,g[1]+.08,y-.41);
   if(cY<y-.16)add(boundCorner(...a,cY-.07),boundCorner(...q,cY-.07),boundCorner(...q,cY),boundCorner(...a,cY),0x665e4d);
   low=Math.min(low,Math.min(y-heights[0],y-heights[1]));
   high=Math.max(high,y-Math.min(...heights));minRoad=Math.min(minRoad,margin);found++;
  }
 }
 if(found<12)return;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(ps,3));
 g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(ix);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
 m.name='AP05 | hamlet stone walking terraces';crest.add(m);
 return {found,triangles:ix.length/3,minRoad,minEmbeddedFace:low,maxRetainingHeight:high};
}