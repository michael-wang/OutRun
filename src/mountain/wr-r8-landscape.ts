import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {sample} from './canyon-road';

const ease=T.MathUtils.smoothstep;
const bell=(x:number)=>Math.exp(-x*x);
const axis=(t:number)=>1040+168*t+73*bell((t-.50)/.24);
const goldSpur=import.meta.env.DEV && typeof location!=='undefined' &&
 wildRidgeLocalQuery().get('wrH3GoldSpur')==='1';

// The near crest bends away from the river as it rises. The far return
// drops into the existing tree-lined drainage before joining the high bank.
function trough(z:number,center:number,width:number){
 const d=(z-center)/width;
 return bell(d)*(1-ease(Math.abs(d),1.3,1.9));
}
function sunriseSpur(x:number,y:number,z:number){
 const t=(x-365)/705;
 if(t<=0||t>=1||y<=142)return 0;
 const edge=ease(t,0,.42)*(1-ease(t,.72,1))*ease(y,142,176);
 const spine=axis(t)+88-151*ease(t,.20,.76);
 const v=z-spine;
 const breadth=v>0?226:155;
 const shoulder=bell(v/breadth)*(1-ease(Math.abs(v/breadth),1.28,1.78));
 const nose=1-.49*ease(t,.38,.75);
 const gully=trough(z,axis(t)-(92+65*t)*.78,60+10*t);
 const saddle=trough(z,spine+138,115)*ease(t,.43,.72);
 const lift=182*shoulder*nose;
 // Limit excavation on the dry toe and on the low side of the fold.
 return edge*(lift-Math.min(Math.max(0,y-145),101*gully+126*saddle));
}
function ridge(x:number,y:number,z:number){
 const t=(x-365)/705;
 if(t<=0||t>=1||y<=142)return 0;
 const v=z-axis(t);
 const span=92+65*t,flank=v/(v>0?span:span*1.45);
 if(Math.abs(flank)>=1.7)return 0;
 const envelope=ease(t,0,.33)*(1-ease(t,.69,1))*ease(y,142,158);
 const back=bell(flank/.74)*(1-ease(Math.abs(flank),1.2,1.7));
 const gully=bell((v+span*.76)/(26+19*t));
 return envelope*(99*back-67.5*gully);
}
// Ranch native coordinates precede the integrated Z translation. Modify only
// the contiguous terrain surface before composeAlpine regenerates normals.
export function shapeSpur(land:T.Mesh,offsetZ:number){
 const g=land.geometry,p=g.getAttribute('position');
 const tint=new Int8Array(p.count),height=goldSpur?sunriseSpur:ridge;let moved=0;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i);if(x<=365||x>=1070)continue;
  const y=p.getY(i),dz=height(x,y,p.getZ(i)+offsetZ);
  if(dz===0)continue;
  p.setY(i,y+dz);
  let tone=Math.max(-1,Math.min(1,dz/(dz>0?58:11)));
  if(goldSpur){
   const t=(x-365)/705;
   const fold=(p.getZ(i)+offsetZ-axis(t)+(92+65*t)*.78)/66;
   const lee=bell(fold)*ease(Math.abs(dz),0,33);
   tone=T.MathUtils.lerp(tone,-1,lee);
  }
  tint[i]=Math.round(127*tone);moved++;
 }
 if(moved<900||moved>25000)throw Error('Unexpected Ranch spur footprint '+moved);
 g.setAttribute('r8SpurTint',new T.BufferAttribute(tint,1,true));
 p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
}
export function groveAtSpur(ranch:T.Group,land:T.Mesh,offsetZ:number){
 if(!(land.material instanceof T.ShaderMaterial))throw Error("Unexpected Ranch ground owner");
 const mat=land.material.clone();
 if(!mat.vertexShader.includes('roadAcross=uv.x;')||
    !mat.fragmentShader.includes('float f=pow('))throw Error('Missing Ranch terrain material');
 mat.vertexShader='attribute float r8SpurTint;varying float vSpur;\n'+mat.vertexShader.replace('roadAcross=uv.x;','vSpur=r8SpurTint;roadAcross=uv.x;');
 const flankLight=goldSpur?`
    float goldAspect=dot(N,normalize(vec3(.67,.145,.73)));
    float openFace=smoothstep(-.91,.18,goldAspect)*max(vSpur,0.);
    vec3 tawny=base*vec3(1.37,.99,.61)+vec3(.174,.085,.016);
    base=mix(base,tawny,openFace*.96);
    float lee=max(-vSpur,smoothstep(.42,.94,-goldAspect)*max(vSpur,0.));
    base=mix(base,base*vec3(.36,.48,.60),clamp(lee,0.,1.)*.87);`:`
    float sunFace=smoothstep(.10,.59,dot(N,normalize(vec3(.67,.145,.73))));
    base=mix(base,base*vec3(1.43,1.17,.85)+vec3(.028,.018,.006),max(0.,vSpur)*sunFace*.83);
    base*=1.-.34*max(0.,-vSpur);`;
 mat.fragmentShader='varying float vSpur;\n'+mat.fragmentShader.replace('float f=pow(',flankLight+'\n    float f=pow(');
 mat.needsUpdate=true;land.material=mat;
 const pine=ranch.getObjectByName('Alpine pine');
 if(!(pine instanceof T.InstancedMesh))throw Error('Missing Ranch pine exemplar');
 // Keep only triangles bounding the grove. A global Ranch ray index would
 // index over 230k triangles merely to seat these distant trees.
 const geo=land.geometry,xyz=geo.getAttribute('position'),ix=geo.index;
 if(!ix)throw Error('Unexpected unindexed Ranch terrain');
 const faces:number[]=[];
 const grid=new Map<number,number[]>(),cell=16,key=(x:number,z:number)=>x*1048576+z;
 const useGrid=import.meta.env.VITE_WR_GROVE_GRID==='1';
 for(let i=0;i<ix.count;i+=3){
  const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);
  if(Math.max(xyz.getX(a),xyz.getX(b),xyz.getX(c))<430||Math.min(xyz.getX(a),xyz.getX(b),xyz.getX(c))>920)continue;
  if(Math.max(xyz.getZ(a),xyz.getZ(b),xyz.getZ(c))+offsetZ<920||Math.min(xyz.getZ(a),xyz.getZ(b),xyz.getZ(c))+offsetZ>1200)continue;
  faces.push(a,b,c);
  if(useGrid){
   const x0=xyz.getX(a),x1=xyz.getX(b),x2=xyz.getX(c),z0=xyz.getZ(a),z1=xyz.getZ(b),z2=xyz.getZ(c);
   for(let x=Math.floor((Math.min(x0,x1,x2)-1e-5)/cell);x<=Math.floor((Math.max(x0,x1,x2)+1e-5)/cell);x++){
    for(let z=Math.floor((Math.min(z0,z1,z2)-1e-5)/cell);z<=Math.floor((Math.max(z0,z1,z2)+1e-5)/cell);z++){
     const k=key(x,z),items=grid.get(k);
     if(items)items.push(a,b,c);else grid.set(k,[a,b,c]);
    }
   }
  }
 }
 const tri=new T.Triangle(),ray=new T.Ray(new T.Vector3(),new T.Vector3(0,-1,0)),hit=new T.Vector3();
 const poses:T.Matrix4[]=[],o=new T.Object3D();
 for(const [t0,count] of [[.18,9],[.31,13],[.45,16],[.57,11],[.68,8]]){
  for(let i=0;i<count;i++){
   const t=t0+.052*Math.sin(i*2.4+t0*9);
   const x=365+705*t+11*Math.cos(i*1.57),z=axis(t)-(92+65*t)*.76+27*Math.sin(i*1.71+t0*5);
   ray.origin.set(x,640,z-offsetZ);
   const scan=(list:readonly number[])=>{
    let top=-Infinity;
    for(let f=0;f<list.length;f+=3){
     tri.a.fromBufferAttribute(xyz,list[f]);tri.b.fromBufferAttribute(xyz,list[f+1]);tri.c.fromBufferAttribute(xyz,list[f+2]);
     if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))top=Math.max(top,hit.y);
    }
    return top;
   };
   const y=scan(useGrid?(grid.get(key(Math.floor(x/cell),Math.floor((z-offsetZ)/cell)))??[]):faces);
   if(import.meta.env.VITE_WR_MOBILE_VERIFY==='1'&&y!==scan(faces))throw Error('WR Ranch spur ground differs');
   if(y<142)throw Error('Spur grove outside dry slope');
   o.position.set(x,y-.45,z-offsetZ);o.rotation.y=i*2.4;
   const v=1.10+.28*Math.sin(i*3.9+t0*11);o.scale.set(1.75*v,2.05*v,1.7*v);o.updateMatrix();poses.push(o.matrix.clone());
  }
 }
 const trees=new T.InstancedMesh(pine.geometry,pine.material,poses.length),tint=new T.Color('#54725c');
 poses.forEach((m,i)=>{trees.setMatrixAt(i,m);trees.setColorAt(i,tint);});
 trees.name='R8 pines in far-bank ravine';trees.computeBoundingSphere();ranch.add(trees);
}

type Host={x:number;y:number;z:number;s:number;clear:number;height:number;yaw:number};
export function cedarCompanion(t:Host,offset:T.Vector3,ground:(x:number,y:number,z:number)=>number|undefined){
 const s=t.s;
 const inFold=(s>6320&&s<6445)||(s>6530&&s<6650)||(s>6785&&s<6865)||
  (s>7460&&s<7560)||(s>7635&&s<7775);
 if(!inFold||t.clear<14||t.clear>42||t.height<7)return;
 const row=sample(s),side=Math.sign(row.x-t.x-offset.x);
 const d=3.7+.9*Math.sin(t.yaw*4),along=2.6*Math.cos(t.yaw);
 const x=t.x+offset.x-d*side*Math.cos(row.heading)-along*Math.sin(row.heading);
 const z=t.z+offset.z-d*side*Math.sin(row.heading)+along*Math.cos(row.heading);
 const y=t.y+offset.y,foot=ground(x,y,z);
 if(foot===undefined||Math.abs(foot-y)>3.8)return;
 const a=ground(x+3.8,foot,z-4.8),b=ground(x-3.8,foot,z+4.8);
 if(a===undefined||b===undefined||foot>(a+b)*.5+.18)return;
 return {x:x-offset.x,y:foot-offset.y-.10,z:z-offset.z};
}
