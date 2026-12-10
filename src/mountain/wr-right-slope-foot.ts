import * as T from 'three';
import {halfForSide,point,sample} from './canyon-road';

const smooth=T.MathUtils.smoothstep;
const span=[5360,6340] as const;
const stations=Array.from({length:Math.ceil((span[1]-span[0])/9)+1},(_,i)=>Math.min(span[1],span[0]+i*9));
const ribs=[[5450,44,1.55],[5640,72,2.2],[5860,61,2.25],[6078,58,1.9],[6213,76,2.6]] as const;

export function mountRightSlopeFoot(world:T.Group){
 const source:T.Mesh[]=[];
 world.updateMatrixWorld(true);
 world.traverse(o=>{
  if(!(o instanceof T.Mesh)||!/^Wild Ridge (?:ford|cedar|joints)$/.test(ancestor(o,world)))return;
  if(/(?:^Terrain\d*(?:_|$)|^Valley_right_graded|^ford_to_cedar_graded_bank)/i.test(o.name))source.push(o);
 });
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const route:number[][]=[];
 for(let s=5220;s<=6500;s+=5){const p=sample(s);route.push([p.x,p.z,Math.max(halfForSide(p,1),halfForSide(p,-1))+p.shoulder]);}
 const ground=(x:number,y:number,z:number)=>{
  ray.ray.origin.set(x,y+16,z);ray.far=42;
  return ray.intersectObjects(source,false).find(h=>h.point.y<y+11&&h.point.y>y-20)?.point.y;
 };
 const colors:number[]=[],vertices:number[]=[],faces:number[]=[];
 const wet=new T.Color(0x626357),gravel=new T.Color(0x89816c),shade=new T.Color(0x485844),sod=new T.Color(0x627249);
 const c=new T.Color();
 const offsets=[0,.09,.17,.28,.40,.52,.64,.76,.88,1];
 const ids:number[][]=[];
 for(let i=0;i<stations.length;i++){
  const s=stations[i],row=sample(s);
  const outer=halfForSide(row,1)+row.shoulder;
  const thickness=ribs.reduce((total,[center,width,rise])=>total+rise*Math.exp(-(((s-center)/width)**2)),0);
  const width=11+7*smooth(s,5780,6140)+3.8*Math.sin((s-5345)*.011)+3*thickness;
  const enter=smooth(s,span[0],span[0]+78)*(1-smooth(s,span[1]-78,span[1]));
  const damp=1-smooth(s,5550,5880),forest=smooth(s,5820,6205);
  ids[i]=offsets.map((p)=>{
   const [x,y,z]=point(s,outer+4.1+p*width+1.9*(.5+.5*Math.sin(s*.014)));
   const clear=Math.min(...route.map(([rx,rz,r])=>Math.hypot(x-rx,z-rz)-r));
   if(clear<2.4)return -1;
   const bed=ground(x,y,z);if(bed===undefined)return -1;
   const mid=Math.sin(Math.PI*p)**1.35;
   const shape=enter*mid;
   // Weight the near reach as a wet gravel talus, then shade the same landform under the forest.
   const deposit=(.16+thickness*(.36+.64*Math.sin(Math.PI*p*.87)))*shape;
   const lift=deposit-.12*(1-shape);
   const light=.93+.09*Math.cos(s*.12+p*18)+.04*Math.sin(s*.043+p*27);
   c.copy(gravel).lerp(wet,damp*(.34+.59*(1-p))).lerp(shade,forest*(.42+.49*mid)).lerp(sod,p*p*.64).multiplyScalar(light);
   const j=vertices.length/3;vertices.push(x,bed+lift,z);colors.push(c.r,c.g,c.b);return j;
  });
 }
 const triangle=(a:number,b:number,c:number)=>{
  if(Math.min(a,b,c)<0)return;
  const dx=vertices[3*b]-vertices[3*a],dz=vertices[3*b+2]-vertices[3*a+2],ex=vertices[3*c]-vertices[3*a],ez=vertices[3*c+2]-vertices[3*a+2];
  // Skip holes in the sampled ground and prohibit accidental bridges across road folds.
  if(Math.max(Math.hypot(dx,dz),Math.hypot(ex,ez))>20)return;
  if(dz*ex-dx*ez>0)faces.push(a,b,c);else faces.push(a,c,b);
 };
 for(let i=1;i<ids.length;i++)for(let j=1;j<offsets.length;j++){
  const a=ids[i-1][j-1],b=ids[i][j-1],c=ids[i-1][j],d=ids[i][j];
  triangle(a,b,c);triangle(b,d,c);
 }
 if(faces.length<180)return;
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.setIndex(faces);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.91}));
 mesh.name='AP14 | Right bank alluvial toe through cedar gate';world.add(mesh);
}
function ancestor(o:T.Object3D,root:T.Object3D){let n=o;while(n.parent&&n.parent!==root)n=n.parent;return n.name;}
