import * as T from 'three';
import type {Label} from './kit';
import {reflectionLayer} from './shower';

// Tile murals at street corners. The artwork is built once as part of the
// sign atlas, not composited over the driving camera.
function mural(c:CanvasRenderingContext2D,title:string){
 const cream='#fff3c6',teal='#086276';
 c.fillStyle='#66c8d7';c.fillRect(0,0,512,180);
 c.fillStyle='#ffb43b';c.beginPath();c.arc(97,80,65,0,7);c.fill();
 function shape(fill:string,...xy:number[]){
  c.fillStyle=fill;c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);
  c.closePath();c.fill();
 }
 shape(cream,0,102,110,112,275,81,512,106,512,180,0,180);
 shape('#09a1ac',0,118,112,126,234,98,421,127,512,110,512,180,0,180);
 shape(teal,0,145,109,137,308,117,435,135,512,128,512,180,0,180);
 shape(cream,101,13,30,96,101,106);
 shape('#ea4837',108,26,112,106,156,94);
 shape('#1d3455',22,103,104,114,174,104,149,126,45,126);
 c.strokeStyle=teal;c.lineWidth=5;c.lineJoin='round';
 for(const [x,y] of [[159,32],[185,56],[430,26]]){
  c.beginPath();c.moveTo(x-16,y);c.quadraticCurveTo(x-4,y,x,y+7);c.quadraticCurveTo(x+4,y-4,x+16,y-6);c.stroke();
 }
 c.font='900 74px "Microsoft JhengHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.strokeStyle=cream;c.lineWidth=9;c.strokeText(title,352,83,284);c.fillStyle='#133556';c.fillText(title,352,83,284);
 c.fillStyle=cream;for(let i=0;i<30;i++)c.fillRect((i*157)%515,136+(i*71)%35,12+i%6,2);
 c.fillStyle='rgba(17,52,78,.16)';
 for(let j=0;j<512;j+=10)c.fillRect(j,0,1,180);
 for(let i=0;i<180;i+=10)c.fillRect(0,i,512,1);
}

// One static text draw per tile and no duplicate textures for repeated shop
// signs. All writing keeps the original width, height, depth and orientation.
export function streetAtlas(labels:Label[],compact:boolean){
 const key=(l:Label)=>l.text+l.color+(l.h>l.w);
 const unique=new Map(labels.map(a=>[key(a),a]));
 const rows=Math.ceil(unique.size/6),stride=compact?192:304;
 const sheet=document.createElement('canvas');
 sheet.width=stride*6;sheet.height=Math.ceil(stride*.38)*rows;
 const ctx=sheet.getContext('2d')!,rects=new Map<string,number[]>();
 let n=0;
 unique.forEach((a,id)=>{
  const x0=(n%6)*stride+3,y0=Math.floor(n/6)*Math.ceil(stride*.38)+3,w=stride-6,h=Math.floor(stride*.38)-6;
  const vertical=a.h>a.w;
  ctx.save();ctx.translate(x0,y0);
  if(vertical){ctx.translate(w,0);ctx.rotate(Math.PI/2);ctx.scale(h/127,w/512)}
  else ctx.scale(w/512,h/180);
  if(a.color===0x164963)mural(ctx,a.text);
  else{
   const width=vertical?127:512,height=vertical?512:180;
   ctx.fillStyle='#'+a.color.toString(16).padStart(6,'0');ctx.fillRect(0,0,width,height);
   ctx.strokeStyle='#fff0bc';ctx.lineWidth=5;ctx.strokeRect(7,7,width-14,height-14);
   ctx.fillStyle='#fff6de';ctx.textAlign='center';ctx.textBaseline='middle';
   if(vertical){
    ctx.font='900 '+Math.min(95,430/a.text.length)+'px "Microsoft JhengHei",sans-serif';
    [...a.text].forEach((v,i)=>ctx.fillText(v,63,19+(i+.5)*474/a.text.length,103));
   }else{
    ctx.font='900 104px "Microsoft JhengHei",sans-serif';ctx.fillText(a.text,256,96,466);
    ctx.fillStyle='#ffc358';ctx.fillRect(20,153,472,6);
   }
  }
  ctx.restore();
  rects.set(id,[x0/sheet.width,1-(y0+h)/sheet.height,(x0+w)/sheet.width,1-y0/sheet.height]);
  n++;
 });
 const texture=new T.CanvasTexture(sheet);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const material=new T.MeshBasicMaterial({map:texture});
 return (entries:Label[])=>{
  const pos:number[]=[],uv:number[]=[],index:number[]=[];
  for(const a of entries){
   const i=pos.length/3,[u,v,r,t]=rects.get(key(a))!;
   for(const b of [-1,1])for(const s of [-1,1]){
    pos.push(a.x+Math.cos(a.angle)*s*a.w*.5,a.y+b*a.h*.5,a.z+Math.sin(a.angle)*s*a.w*.5);
    if(a.h>a.w)uv.push(b<0?u:r,s<0?t:v);else uv.push(s<0?u:r,b<0?v:t);
   }
   index.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const mesh=new T.Mesh(g,material);mesh.name='街屋題字';mesh.layers.enable(reflectionLayer);return mesh;
 };
}
