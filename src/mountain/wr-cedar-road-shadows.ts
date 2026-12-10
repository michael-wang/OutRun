import * as T from 'three';
import {halfForSide,point,sample} from './canyon-road';

type Crown={center:T.Vector3; width:number; height:number};
const side=32, key=(x:number,z:number)=>Math.floor(x/side)+','+Math.floor(z/side);

/** Soft, road-following canopy shadow, projected from trees along the dawn sun ray. */
export function mountCedarRoadShadows(world:T.Group,cedar:T.Group,sun:T.Vector3,start:number,end:number){
 world.updateMatrixWorld(true);
 const task=prepareCedarRoadShadows(world,cedar,sun,start,end);
 for(;;){const result=task.next();if(result.done)return result.value;}
}

/** Runs off-camera, allowing only a small portion of work in each animation frame. */
export async function stageCedarRoadShadows(world:T.Group,cedar:T.Group,sun:T.Vector3,start:number,end:number,signal:AbortSignal){
 const task=prepareCedarRoadShadows(world,cedar,sun,start,end);
 let maxSliceMs=0;
 for(;;){
  await new Promise<number>(resolve=>requestAnimationFrame(resolve));
  signal.throwIfAborted();
  const began=performance.now();
  do {
   const result=task.next();
   maxSliceMs=Math.max(maxSliceMs,performance.now()-began);
   if(result.done)return {stats:result.value,maxSliceMs};
  }while(performance.now()-began<2);
 }
}

function* prepareCedarRoadShadows(world:T.Group,cedar:T.Group,sun:T.Vector3,start:number,end:number){
 const bins=new Map<string,Crown[]>(), matrix=new T.Matrix4(), box=new T.Box3(), size=new T.Vector3();
 let casters=0;
 const meshes:T.InstancedMesh[]=[];
 for(const roots of [cedar,world.getObjectByName("CP4 slope")])roots?.traverse(o=>{if(o instanceof T.InstancedMesh)meshes.push(o);});
 for(const o of meshes){
  const entryCard=o.parent instanceof T.LOD && o.parent.name.startsWith("Cedar entry | ");
  const stock=o.name.startsWith("AP06 |")&&o.name.endsWith(" foliage");
  const cp4=o.name==="CP4 open pines"||o.name==="CP4 spreading pines";
  if(!cp4&&!entryCard&&!stock&&!o.name.endsWith("| far crowns")&&!o.name.endsWith("| budget crowns"))continue;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  if(!o.geometry.boundingBox)continue;
  o.updateWorldMatrix(true,false);
  for(let i=0;i<o.count;i++){
   yield;
   o.getMatrixAt(i,matrix);
   box.copy(o.geometry.boundingBox).applyMatrix4(matrix.premultiply(o.matrixWorld));
   const center=box.getCenter(new T.Vector3());box.getSize(size);
   if(size.y<3)continue;
   const width=Math.max(.95,Math.max(size.x,size.z)*.44),height=size.y*(cp4?.29:.37);
   center.y+=size.y*(cp4?.18:.07);
   const crown={center,width,height},pad=width+height+1;
   for(let x=center.x-sun.x*143-pad;x<=center.x+pad+side;x+=side)
   for(let z=center.z-sun.z*143-pad;z<=center.z+pad+side;z+=side){
    const k=key(x,z), bucket=bins.get(k);if(bucket)bucket.push(crown);else bins.set(k,[crown]);
   }
   casters++;
  }
 }
 const pos:number[]=[], alpha:number[]=[], idx:number[]=[], patches:number[]=[];
 const cols=14; let previous=0, active=false;
 for(let s=start;s<=end;s+=1.5){
  const row=sample(s),n=pos.length/3;let peak=0;
  for(let j=0;j<=cols;j++){
   const [x,y,z]=point(s,T.MathUtils.lerp(-halfForSide(row,-1),halfForSide(row,1),j/cols),.090);
   let shade=0;
   for(const {center:c,width:w,height:h} of bins.get(key(x,z))??[]){
    const dx=(c.x-x)/w,dy=(c.y-y)/h,dz=(c.z-z)/w;
    const vx=sun.x/w,vy=sun.y/h,vz=sun.z/w;
    const t=(dx*vx+dy*vy+dz*vz)/(vx*vx+vy*vy+vz*vz);
    if(t<=0||t>130)continue;
    const d=(dx-t*vx)**2+(dy-t*vy)**2+(dz-t*vz)**2;
    shade=Math.max(shade,(1-T.MathUtils.smoothstep(d,.2,1.12))*(1-T.MathUtils.smoothstep(t,65,130)*.7));
   }
   shade*=T.MathUtils.smoothstep(s,start,start+17)*(1-T.MathUtils.smoothstep(s,end-17,end));
   pos.push(x,y,z);alpha.push(shade);peak=Math.max(peak,shade);
  }
  if(!active&&peak>.10){active=true;patches.push(Math.round(s));}
  if(peak<.035)active=false;
  if(n&&(peak>.005||previous>.005))for(let j=0;j<cols;j++){
   const a=n+j,b=a-cols-1;idx.push(a,b,a+1,a+1,b,b+1);
  }
  previous=peak;
  yield;
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('coverage',new T.Float32BufferAttribute(alpha,1));
 g.setIndex(idx);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,
 vertexShader:`attribute float coverage; varying float shade; varying vec2 surface; varying float viewDepth;
 void main(){shade=coverage;surface=position.xz;vec4 mv=modelViewMatrix*vec4(position,1.);viewDepth=-mv.z;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying float shade; varying vec2 surface; varying float viewDepth;
 void main(){float p=sin(surface.x*.93+surface.y*.54)+.39*sin(surface.x*2.1-surface.y*1.85);
 float a=shade*.53*mix(.62,1.,smoothstep(-.88,.65,p))*(1.-smoothstep(210.,465.,viewDepth));
 if(a<.008)discard; gl_FragColor=vec4(.063,.089,.103,a);}`});
 const mesh=new T.Mesh(g,m);mesh.name='Cedar road | dawn-aligned tree shadow';world.add(mesh);
 return {casters,triangles:idx.length/3,patches};
}
