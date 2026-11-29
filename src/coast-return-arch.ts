import * as T from 'three';
import {coastBeachX} from './coast-layout';
import {COAST_SEA_LEVEL} from './scenery-cross-section';
import type {createTrack} from './track';

// Eroded point off the return bend. Stations across the cliff top and soffit
// are deliberately unequal: the remaining lintel leans onto a massive heel.
const profile=[
 // along, ridge top, underside above sea, cross thickness, bend
 [-38,-1.2,-5,4.2,-3],[-34,2.2,-5,7.4,-3.4],[-29,3.6,-5.6,9,-2.3],
 [-24,8.2,-5.8,10.3,-.8],[-19,10.2,-5.1,10.8,.8],[-15,11.7,-3.6,9.1,1.1],
 [-12,13.2,.7,8.4,1.5],[-9.5,13.6,3.8,8.2,1.6],[-5.8,13.1,5.2,8.0,1.0],
 [-1,14.4,6.1,7.5,1.8],[4.2,14.7,6.3,7.2,2.8],[8.5,15.6,5.6,7.0,3.2],
 [11.6,16.1,3.8,7.4,3.8],[14,16.6,-1.1,8.0,4.0],[16.2,16.4,-4.8,9.1,3.7],
 [19.5,12.7,-5.4,10.4,4.2],[23,11.6,-5.7,10.8,4.7],[26,7.6,-5.5,9.6,5.1],
 [31,6.4,-5.3,8.5,6.4],[35,3.4,-4.9,6.6,7.0],[40,1.2,-4.6,5.2,8.1],[45,-1.2,-4.5,3.6,9.0],
];
const station=2140;
export function addReturnArch(scene:T.Scene,sample:ReturnType<typeof createTrack>['sample'],start:number,end:number){
 if(station<start||station>=end)return;
 const pose=sample(station),centre=pose.position.clone().addScaledVector(pose.right,coastBeachX(-26,station)-45);
 const along=pose.right.clone().setY(0).normalize().multiplyScalar(.96).addScaledVector(pose.tangent,.29).setY(0).normalize();
 const depth=new T.Vector3(-along.z,0,along.x);if(depth.dot(pose.tangent)<0)depth.negate();
 const pos:number[]=[],colors:number[]=[],uvs:number[]=[];
 const palette=['#595953','#796e60','#a78c6c','#918173','#bba581','#a59b77','#8f8972','#817a6b','#625e56','#4c504c'].map(c=>new T.Color(c));
 const rows=profile.map(([s,top,under,wide,bend],j)=>{
  const h=top-under,tide=.54*Math.sin(s*.33);
  // Walk a closed irregular section, including the roof of the sea cave.
  return [[-.67,under],[-1,under+h*.17],[-.95,under+h*.40+tide],[-1.08,under+h*.47+tide],
   [-.96,under+h*.71],[-.82,top-.78],[-.31,top+.3*Math.sin(j)], [.43,top-.3],[.8,top-1.2],
   [1,under+h*.60],[.93,under+h*.20],[.65,under-.1],[.02,under-.65]]
   .map(([side,y],k)=>{const x=s+.69*Math.sin(j*2.6+k*.67),z=bend+side*wide;
    const p=centre.clone().addScaledVector(along,x).addScaledVector(depth,z);p.y=COAST_SEA_LEVEL+y;
    return {p,u:(x+.19*z)/14,v:(y+.31*z)/14};});
 });
 const inks=[0,1,3,2,2,4,5,6,4,3,1,9,9];
 for(let j=1;j<rows.length;j++)for(let k=0;k<inks.length;k++){
  const n=(k+1)%inks.length,a=rows[j-1][k],b=rows[j][k],c=rows[j][n],d=rows[j-1][n];
  const ringMid=rows[j-1].reduce((v,q)=>v.add(q.p),new T.Vector3()).multiplyScalar(1/inks.length);
  const color=palette[inks[k]],tone=.91+.12*(.5+.5*Math.sin(j*1.7+k*.57));
  for(const tri of [[a,b,c],[a,c,d]]){
   const normal=tri[1].p.clone().sub(tri[0].p).cross(tri[2].p.clone().sub(tri[0].p));
   if(normal.dot(a.p.clone().sub(ringMid))<0)tri.reverse();
   for(const q of tri){pos.push(q.p.x,q.p.y,q.p.z);colors.push(color.r*tone,color.g*tone,color.b*tone);uvs.push(q.u,q.v);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.computeVertexNormals();
 const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true}),1);
 m.setMatrixAt(0,new T.Matrix4());m.userData.nature={texture:'sediment-grain.png',center:station,near:0,far:1200};m.userData.coastShadowGroup='rocks';scene.add(m);return m;
}
