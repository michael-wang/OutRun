import * as T from 'three';
import {halfForSide,integration,sample,stationAtZ} from './canyon-road';

/** Continue the two actual far-bank folds across the surveyed Tea–Ford tile gap. */
export function mountTeaGorgeApron(world:T.Object3D){
 if(!integration)return;
 const ford=world.getObjectByName('Wild Ridge ford');
 const joints=world.getObjectByName('Wild Ridge joints');
 const tea=world.getObjectByName('Wild Ridge tea');
 if(!ford||!joints||!tea)return;
 world.updateWorldMatrix(true,true);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
 const color=new T.Color(),smooth=T.MathUtils.smoothstep;
 const route:(readonly[number,number,number])[]=[];
 for(let s=stationAtZ(3050);s<=stationAtZ(3520);s+=2){
  const p=sample(s);route.push([p.x,p.z,Math.max(halfForSide(p,-1),halfForSide(p,1))+p.shoulder]);
 }
 const distance=(x:number,z:number)=>Math.min(...route.map(([a,b,c])=>Math.hypot(x-a,z-b)-c));
 const ranges=[{side:'left',sign:-1,x:[-24,122],z:[3132,3358],near:0x68795a,rock:0x9c9f79},
               {side:'right',sign:1,x:[-845,-615],z:[3142,3370],near:0x77835f,rock:0x999976}] as const;
 const summary=[];
 for(const {side,sign,x:[x0,x1],z:[z0,z1],near,rock} of ranges){
  const mountain=ford.getObjectByName('Valley_'+side+'_graded_banks_and_main_road_bed');
  const join=joints.getObjectByName('tea_to_ford_graded_bank_'+sign);
  const hillside=tea.getObjectByName('Continuous_hillside_from_valley_floor_to_shoulder');
  if(!mountain||!join||!hillside)continue;
  const y=(a:number,b:number,s:T.Object3D[])=>{
   ray.ray.origin.set(a,489,b);const p=ray.intersectObjects(s,true)[0];return p?.point.y??NaN;
  }
  const pos:number[]=[],rgb:number[]=[],index:number[]=[],rows=24,cols=24;let minClear=Infinity;
  const a=new T.Color(near),b=new T.Color(rock);
  for(let i=0;i<=cols;i++){
   const t=i/cols,x=T.MathUtils.lerp(x0,x1,t),dome=Math.sin(Math.PI*t)**.75;
   const bottom=y(x,z0+24,[join,hillside]);
   const ridge=y(x,z1-12,[mountain]);
   const tail=y(x,z1,[mountain]);
   if(![bottom,ridge,tail].every(Number.isFinite))continue;
   const start=pos.length/3;
   for(let j=0;j<=rows;j++){
    const u=j/rows,z=T.MathUtils.lerp(z0,z1,u);
    const existing=y(x,z,[mountain,join,hillside]);
    minClear=Math.min(minClear,distance(x,z));
    // Reach the native carrier under its leading edge, not over its crest.
    const rise=smooth(u,.055,.83);
    const shoulder=Math.max(0,ridge-bottom)*(rise+.11*Math.sin(Math.PI*u)*(dome-.45));
    const target=bottom+shoulder-2.5;
    const base=Number.isFinite(existing)?existing-2.8:bottom+Math.max(0,ridge-bottom)*u*.30-16;
    const fade=dome*smooth(u,.025,.22)*(1-smooth(u,.86,1.0));
    const surface=T.MathUtils.lerp(base,Math.max(base,target),fade);
    pos.push(x,surface,z);color.copy(a).lerp(b,Math.min(.8,Math.max(0,(surface-bottom)/105))*.72);
    rgb.push(color.r,color.g,color.b);
   }
   if(start>0){
    const before=start-(rows+1),prevx=pos[before*3];
    if(x-prevx>(x1-x0)/cols*1.1)continue;
    for(let j=0;j<rows;j++)index.push(before+j,start+j,before+j+1,start+j,start+j+1,before+j+1);
   }
  }
  if(index.length<150||minClear<130)continue;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();
  const sheet=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
  sheet.name='AP05 | hillside connection '+side;world.add(sheet);
  summary.push({side,triangles:index.length/3,minClear});
 }
 return summary;
}