import * as T from 'three';
import {point} from './route';
import {rim,driveway,frontage,access} from './network';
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
// A repeating relief map underneath the geometry. Each patch has a dark root,
// fine sunlit strokes and occasional seed heads. Match both edges of the tile.
export function turf(){
 const canvas=document.createElement('canvas'),side=512,r=random(6102);
 canvas.width=canvas.height=side;
 const c=canvas.getContext('2d')!;
 c.fillStyle='#777777';c.fillRect(0,0,side,side);
 for(let i=0;i<7800;i++){
  const x=r()*side,y=r()*side,lean=2+4*Math.sin(.068*x+.032*y)+r()*3;
  const length=3+r()*11;
  const base=r()*80+56;
  for(let j=0;j<4;j++){
   const dx=lean+(r()-.5)*10,dy=-length*(.45+r()*.65),v=base+j*32;
   c.fillStyle='rgb('+v+','+v+','+v+')';
   const width=3.4-j*.8;
   for(let a=x>500?-side:0;a<= (x<12?side:0);a+=side)
    for(let b=0;b<=(y<17?side:0);b+=side){
     c.beginPath();c.moveTo(x+a-width,y+b);c.lineTo(x+a+width,y+b);
     c.lineTo(x+a+dx,y+b+dy);c.fill();
    }
  }
 }
 const tex=new T.CanvasTexture(canvas);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
 return tex;
}

export function grassZone(s:number,side:number){
 if(s<3530||s>21170||s>15490&&s<17520||s>5650&&s<5810||
   s>3840&&s<3990||s>12940&&s<13240||s>14610&&s<15490&&side>0||
   s<3730&&side<0||s>6355&&s<6720&&side>0||s>17520&&s<18020||
   s>=19500&&side>0||s>20400&&side<0||driveway(s,side)||frontage(s,side))return;
 if(s>13240&&s<14610)return {scale:.38,tint:0x9ab57a};
 if(s<4520||s>5380&&s<6760)return {scale:.85,tint:0xc2db71};
 if(s>18020)return {scale:.74,tint:0xf1be75};
 if(s>9350&&s<11840)return {scale:.71,tint:0x9abb65};
 return {scale:s<5380?.51:.69,tint:s<5380?0x79a97d:0xbbc971};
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
export function meadow(scene:T.Scene,raw:Float32Array,trees:Pick<Camphor,'shade'>,compact:boolean){
 const ground=pasture(raw),shape=blades(compact);
 const clock={value:0},mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.breeze=clock;
  shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   float farGrass=smoothstep(40.,${compact?'110.':'145.'},length(cameraPosition-root));
   float bend=sin(dot(root.xz,vec2(.39,.24))+breeze*1.85);
   transformed.x+=.17*max(0.,position.y)*bend;
   transformed.y=mix(transformed.y,-.38,farGrass);`);
 };
 trees.shade(mat);
 const perSide=compact?15:24,steps=compact?80:98;
 const mesh=new T.InstancedMesh(shape,mat,steps*perSide*2);
 // Compile with the same instance-colour attribute as the first grassy row.
 mesh.setColorAt(0,new T.Color());
 mesh.name='山徑 · 芒草';mesh.frustumCulled=false;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const matrix=new T.Matrix4(),p=new T.Vector3(),size=new T.Vector3(),color=new T.Color();
 // Each 2 m row has its own seed. Keep its packed range while it is in
 // the window, even when a driveway or a stretch of water leaves it empty.
 const offsets=new Uint16Array(steps+1);
 let last=-Infinity;
 return (s:number,elapsed:number)=>{
  clock.value=elapsed;
  const start=16*Math.floor(s/16)-32;
  if(start===last)return;
  const shift=(start-last)/2;
  last=start;
  let keep=0,count=0;
  if(shift>0&&shift<steps){
   keep=steps-shift;
   const skip=offsets[shift],end=offsets[steps];
   count=end-skip;
   if(count&&skip){
    mesh.instanceMatrix.array.copyWithin(0,skip*16,end*16);
    mesh.instanceColor!.array.copyWithin(0,skip*3,end*3);
   }
   for(let j=0;j<keep;j++)offsets[j]=offsets[j+shift]-skip;
  }
  for(let j=keep;j<steps;j++){
   offsets[j]=count;
   const u=start+j*2;
   for(const side of [-1,1]){
    const zone=grassZone(u,side);if(!zone)continue;
    const rand=random((u*917+side)*1597);
    const edge=Math.max(rim(u,side)+1.43,(access(u,side)??0)+4.9);
    const extent=41+9*Math.sin(.051*u)+11*Math.sin(.028*u+side);
    for(let k=0;k<perSide;k++){
     const d=edge+rand()**2.2*extent;
     const station=u+rand()*2;
     if(side<0&&station>5984&&station<6206&&d>16&&d<43)continue;
     if(side>0&&station>5988&&station<6351&&d>20)continue;
     point(station,side*d,0,p);
     const h=ground(p.x,-p.z);
     if(h===undefined||Math.abs(p.y-h)>15)continue;
     const patch=.54+.24*Math.sin(.41*p.x+.32*p.z)+.22*Math.cos(p.z*.65-.22*p.x);
     const fringe=1-T.MathUtils.smoothstep(d-edge,6,extent);
     const w=(.84+rand()*.78)*(.67+.39*fringe);
     size.set(w,zone.scale*(.29+patch*patch*1.19)*(.8+.66*rand())*(.23+.85*fringe),w);
     matrix.makeRotationY(rand()*6.28).scale(size).setPosition(p.x,h-.018,p.z);
     mesh.setMatrixAt(count,matrix);
     mesh.setColorAt(count++,color.setHex(patch>.81?0xfad68b:zone.tint).multiplyScalar((.42+rand()*.49)*(.64+.36*fringe)));
    }
   }
  }
  offsets[steps]=count;
  mesh.count=count;mesh.visible=count>0;
  if(!count)return;
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 };
}
