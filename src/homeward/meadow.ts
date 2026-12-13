import * as T from 'three';
import {point} from './route';
import {rim,driveway,frontage} from './network';
import type {Camphor} from './camphor';

// Index just the green 5 m terrain grid, not paved plots, bars of sand or
// riverbanks. Heights follow the same two diagonals as scripts/homeward/terrain.
export function pasture(raw:Float32Array){
 const rows=new Map<number,number>();
 const key=(x:number,z:number)=>x*32768+z;
 for(let i=0;i<raw.length;){
  const count=raw[i++],indices=raw[i++];
  for(let v=0;v<count;v++,i+=4){
   const x=raw[i],y=raw[i+1],z=raw[i+2],rgb=raw[i+3];
   const green=(rgb>>8)&255;
   if(y>2&&green>(rgb>>16)&&green>(rgb&255)+8&&x%5===0&&z%5===0)rows.set(key(x,z),y);
  }
  i+=indices;
 }
 return (x:number,n:number)=>{
  const a=Math.floor(x/5)*5,b=Math.floor(n/5)*5,u=(x-a)/5,v=(n-b)/5;
  const y=rows.get(key(a,-b)),r=rows.get(key(a+5,-b)),l=rows.get(key(a,-b-5)),h=rows.get(key(a+5,-b-5));
  if(y===undefined||r===undefined||l===undefined||h===undefined)return;
  if((a+b)%3===0)return u+v<=1?y+(r-y)*u+(l-y)*v:h+(l-h)*(1-u)+(r-h)*(1-v);
  return u>=v?y+(r-y)*u+(h-r)*v:y+(l-y)*v+(h-l)*u;
 };
}

function random(seed:number){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
}
function blades(compact:boolean){
 const p:number[]=[],colors:number[]=[],r=random(831);
 function vertex(x:number,y:number,z:number,c:number){
  p.push(x,y,z);colors.push(...new T.Color(c).toArray());
 }
 for(let i=0;i<(compact?16:26);i++){
  const x=r()*1.7-.85,z=r()*1.6-.8,h=.23+r()*.62;
  const a=i*2.4,w=.034+r()*.047,dx=w*Math.cos(a),dz=w*Math.sin(a);
  const u=x+dz*2.7+.14,v=z-dx*3,t=i%7===0?0xffe596:i%3?0xbadc4b:0x8fc948;
  vertex(x-dx,-.14,z-dz,0x23523e);
  vertex(x+dx,-.13,z+dz,0x376036);
  vertex(u,h,v,t);
  if(i%7===0){
   vertex(u,h-.08,v,0xa4b944);
   vertex(u+.02,h,v+.04,0xfff2c7);
   vertex(u+.12,h+.17,v,0xffedb6);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g;
}

// One fixed pool. Adjacent road sections share deterministic samples. Recycle
// a short strip as the car advances, leaving the rest of the course unloaded.
export function meadow(scene:T.Scene,raw:Float32Array,trees:Camphor,compact:boolean){
 const ground=pasture(raw),shape=blades(compact);
 const clock={value:0},mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.breeze=clock;
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   float farGrass=smoothstep(70.,${compact?'114.':'148.'},length(cameraPosition-root));
   float bend=sin(dot(root.xz,vec2(.39,.24))+breeze*1.85);
   transformed.x+=.17*max(0.,position.y)*bend;
   transformed.y=mix(transformed.y,-.5,farGrass);`);
 };
 trees.shade(mat);
 const perSide=compact?12:20,steps=compact?80:98;
 const mesh=new T.InstancedMesh(shape,mat,steps*perSide*2);
 mesh.name='山徑 · 芒草';mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const matrix=new T.Matrix4(),p=new T.Vector3(),size=new T.Vector3(),color=new T.Color();
 let last=-1;
 return (s:number,elapsed:number)=>{
  clock.value=elapsed;
  const start=16*Math.floor(s/16)-32;
  if(start===last)return;
  last=start;let count=0;
  for(let j=0;j<steps;j++){
   const u=start+j*2;
   if(!(u>=3810&&u<5970||u>6760&&u<9300||u>9770&&u<12650||u>18100&&u<20500))continue;
   for(const side of [-1,1]){
    if(driveway(u,side)||frontage(u,side)||u<4518&&Math.abs(u-4336)<48&&side>0)continue;
    const rand=random((u*917+side)*1597),edge=rim(u,side)+1.65;
    for(let k=0;k<perSide;k++){
     const d=edge+rand()**1.5*26;
     point(u+rand()*2,side*d,0,p);
     const h=ground(p.x,-p.z);
     if(h===undefined||Math.abs(p.y-h)>15)continue;
     const patch=.54+.24*Math.sin(.41*p.x+.32*p.z)+.22*Math.cos(p.z*.65-.22*p.x);
     const w=.75+rand()*.84;
     size.set(w,(.23+patch**2*1.21)*(.73+.72*rand()),w);
     matrix.makeRotationY(rand()*6.28).scale(size).setPosition(p.x,h-.018,p.z);
     mesh.setMatrixAt(count,matrix);
     mesh.setColorAt(count++,color.setHex(patch>.72?0xffe596:0xd5f0b2).multiplyScalar(.68+rand()*.65));
    }
   }
  }
  mesh.count=count;mesh.visible=count>0;mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 };
}
