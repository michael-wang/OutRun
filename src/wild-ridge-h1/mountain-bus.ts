import * as T from 'three';
import {VEHICLE} from '../mountain/fleet-dimensions';

// Two end panels on the existing cream-and-teal coach. Keep the destination
// legible from both approaches and leave the front and rear lights distinct.
export function markMountainBus(bus:T.Group,direction:number){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
 const ctx=canvas.getContext('2d')!;
 const cream='#e4dabe',jade='#267b83',trim='#162934';
 const bar=(x:number,y:number,w:number,h:number,c:string)=>{
  ctx.fillStyle=c;ctx.fillRect(x,y,w,h);
 };
 const label=(text:string,x:number,y:number,size:number,color:string)=>{
  ctx.font='bold '+size+'px system-ui, sans-serif';ctx.textAlign='center';
  ctx.fillStyle=color;ctx.fillText(text,x,y);
 };
 const position:number[]=[],uv:number[]=[],index:number[]=[];
 const x=VEHICLE.bus.width*.477,z=VEHICLE.bus.length/2+.012;
 for(const side of [1,-1]){
  const rear=side<0;
  bar(0,0,512,512,cream);
  bar(0,354,512,140,jade);
  bar(0,493,512,19,trim);
  bar(0,336,512,9,jade);
  bar(10,9,492,277,trim);
  bar(63,14,386,59,'#0d1c23');
  label(direction>0?'12　向陽茶廠':'12　果園',256,61,48,'#ffce56');
  const glass=ctx.createLinearGradient(0,80,0,285);
  glass.addColorStop(0,'#719299');glass.addColorStop(.53,'#304959');glass.addColorStop(1,'#112533');
  ctx.fillStyle=glass;ctx.fillRect(19,81,474,195);
  if(rear){
   bar(178,83,156,11,'#ff4327');
   for(let i=0;i<6;i++)bar(120,360+i*12,272,6,trim);
  }else{
   bar(254,80,5,200,trim);
   bar(135,368,242,43,trim);
   bar(135,387,242,6,'#a6b4ae');
  }
  label('野　脊　客　運',256,324,34,trim);
  for(const left of [true,false]){
   bar(left?17:448,29,47,16,rear?'#ff3e22':'#ffb940');
   const u=left?12:410;
   bar(u,369,90,83,trim);
   bar(u+6,376,78,42,rear?'#ff3823':'#fff4cd');
   bar(u+6,426,78,17,'#ffae36');
  }
  bar(199,438,114,48,'#efc75d');label('1212',256,475,38,trim);
  const i=position.length/3,t=rear?.5:0;
  for(const top of [false,true])for(const right of [false,true]){
   position.push((right?x:-x)*side,top?3.055:.62,z*side);
   uv.push(t+(right?.499:.001),top?1:0);
  }
  index.push(i,i+1,i+2,i+2,i+1,i+3);
  ctx.translate(512,0);
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(position,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(index);g.computeVertexNormals();
 const panels=new T.Mesh(g,new T.MeshStandardMaterial({map,alphaHash:true,roughness:.53,metalness:.12}));
 panels.name='野脊客運 12';bus.children[0].add(panels);
}
