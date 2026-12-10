import * as T from 'three';
import {halfForSide, point, sample} from './canyon-road';

// A5 lab only: one race-route cue, not a hazard sign or a collision object.
export function mountA5FordLead(world:T.Group){
 const s=4270, row=sample(s), u=-halfForSide(row,-1)-1.7;
 const xyz=(lat:number)=>new T.Vector3(...point(s,lat));
 const center=xyz(u), left=xyz(u-1).sub(center); left.y=0; left.normalize();
 const up=new T.Vector3(0,1,0), forward=left.clone().cross(up);
 world.updateMatrixWorld(true);
 const ray=new T.Raycaster(center.clone().addScaledVector(up,2.5),up.clone().negate(),0,6);
 const meshes:T.Mesh[]=[];
 world.traverseVisible(o=>{if(o instanceof T.Mesh && !(o instanceof T.InstancedMesh))meshes.push(o);});
 const hit=ray.intersectObjects(meshes,false).find(h=>Math.abs(h.point.y-center.y)<2.4);
 if(!hit) throw Error('A5 Ford lead has no terrain seat');
 center.y=hit.point.y;
 const sign=new T.Group(); sign.name='A5 Ford | advance race route';
 sign.applyMatrix4(world.matrixWorld.clone().invert().multiply(new T.Matrix4().makeBasis(left,up,forward).setPosition(center)));
 const blue=new T.MeshBasicMaterial({color:0x244347}), ivory=new T.MeshBasicMaterial({color:0xe9dfbc,side:T.DoubleSide});
 const post=new T.MeshStandardMaterial({color:0x555a52,roughness:.92});
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material)=>{
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);sign.add(mesh);
 };
 box(.075,1.8,.075,-.62,.9,.02,post);box(.075,1.8,.075,.62,.9,.02,post);
 box(2.38,.86,.065,0,1.86,0,blue);
 const arrow=new T.Shape(); const outline=[[-.42,-.075],[.13,-.075],[.13,-.22],[.5,0],[.13,.22],[.13,.075],[-.42,.075]];
 outline.forEach(([x,y],i)=>i?arrow.lineTo(x,y):arrow.moveTo(x,y));arrow.closePath();
 const icon=new T.Mesh(new T.ShapeGeometry(arrow),ivory);icon.position.set(.4,1.86,-.039);sign.add(icon);
 for(let x=0;x<4;x++)for(let y=0;y<3;y++)if((x+y)%2===0)
  box(.128,.128,.008,-.84+x*.134,1.73+y*.134,-.038,ivory);
 world.add(sign);
 console.info('A5_FORD_LEAD '+JSON.stringify({s,u,origin:center.toArray(),seat:hit.object.name}));
}
