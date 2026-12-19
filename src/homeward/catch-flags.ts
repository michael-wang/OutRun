import * as T from 'three';
import {bridgeCycle,pathHeight} from './network';
import {point,sample} from './route';
import {onRoad,type Kit} from './kit';
import {reflectionLayer} from './shower';

// Past the last cable socket, before the cycleway sign and the checkpoint.
// Stand on the outside parapet. The cloth flies away from the riders.
export const flagPosts=[17075,17139,17203];
const anchor=(s:number)=>bridgeCycle(s)+2.26;
export function flagPoles(root:Kit){
 for(const s of flagPosts){
  const post=onRoad(root,s,anchor(s),pathHeight(s));
  post.box(0x254356,0,3.92,0,.164,7.84,.164);
  post.box(0xb83720,0,1.41,0,.221,.66,.221);
  post.shape(5,0xffc05c,0,7.91,0,.237,.223,.237);
  for(const y of [4.83,7.63])post.box(0xf6bc56,0,y,0,.196,.131,.198);
 }
}

function print(){
 if(typeof document==='undefined')return null;
 const sheet=document.createElement('canvas');sheet.width=512;sheet.height=512;
 const c=sheet.getContext('2d')!;
 for(const i of [0,1]){
  c.save();c.translate(0,i*256);
  c.beginPath();c.rect(0,0,512,256);c.clip();
  const milk='#fff3cb',blue='#073c62',gold='#ffc642',red='#da331a';
  function fill(d:string,col:string){c.fillStyle=col;c.fill(new Path2D(d));}
  function round(x:number,y:number,r:number,col:string){
   c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  c.fillStyle=i?blue:red;c.fillRect(0,0,512,256);
  for(let j=0;j<18;j++){
   const ray=(a:number)=>[117+510*Math.cos(a),114+510*Math.sin(a)];
   c.beginPath();c.moveTo(117,114);
   for(const a of [j*.35,j*.35+.135]){const [x,y]=ray(a);c.lineTo(x,y);}
   c.fillStyle=i?'#0c5773':'#f25321';c.fill();
  }
  round(118,116,88,gold);round(118,116,72,i?red:'#ff7626');
  for(let j=0;j<5;j++){
   c.save();c.translate(-11*j,191+j*15);
   for(let n=0;n<7;n++){
    fill('M0 0 Q19 -19 45 0 T90 0 V76 H0Z',[milk,'#00adab',milk,blue,'#008195'][j]);c.translate(89,0);
   }
   c.restore();
  }
  // A marlin rising through the same sun and surf as the harbour pennant.
  fill('M48 154 Q64 100 143 86 L221 34 L169 88 Q157 133 60 163 L34 184 L40 155 L13 131 Z',milk);
  fill('M46 155 Q84 91 142 104 L127 116 L139 134 Q89 115 46 155 M66 120 Q52 72 113 75 L139 88 Z',blue);
  round(149,104,5,blue);
  c.font='1000 114px "Microsoft JhengHei",sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.strokeStyle='#59241e';c.lineWidth=11;c.strokeText(i?'白帆':'大漁',359,109,249);
  c.fillStyle=milk;c.fillText(i?'白帆':'大漁',359,109,249);
  c.fillRect(0,0,12,256);c.restore();
 }
 const tex=new T.CanvasTexture(sheet);tex.colorSpace=T.SRGBColorSpace;return tex;
}

// One strip batch. Travel the ripples down the free edge; the hoist stays fixed.
export function catchFlags(){
 const steps=12,uv:number[]=[],index:number[]=[];
 const anchors=flagPosts.map((s,i)=>{
  for(let j=0;j<=steps;j++){
   const n=uv.length/2;
   for(const t of [0,1])uv.push(j/steps,1-(i%2+1-t)*.5+(1-2*t)*.007);
   if(j<steps)index.push(n,n+2,n+1,n+2,n+3,n+1);
  }
  const h=sample(s).h+.29;
  return {base:point(s,anchor(s),pathHeight(s)+4.83),a:Math.cos(h),b:Math.sin(h)};
 });
 const g=new T.BufferGeometry();
 const xyz=new T.BufferAttribute(new Float32Array(uv.length*1.5),3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',xyz);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
 const map=print(),mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
 mesh.name='風口庄 · 迎船大漁旗';mesh.layers.enable(reflectionLayer);
 function wave(time:number){
  let n=0;
  for(const {base,a,b} of anchors)for(let j=0;j<=steps;j++){
   const t=j/steps,phase=base.x+7*t-4.5*time;
   const sag=t*(.32*Math.sin(phase)-.33);
   for(let k=0;k<=1;k++){
    const d=t*.76*Math.sin(phase+k*.42);
    xyz.setXYZ(n++,base.x+5.86*t*a-d*b,base.y+2.8*k+sag,base.z+5.86*t*b+d*a);
   }
  }
  xyz.needsUpdate=true;
 }
 wave(0);g.computeBoundingSphere();g.boundingSphere!.radius+=2;
 return {mesh,wave,dispose(){mesh.removeFromParent();map?.dispose();mesh.material.dispose();g.dispose();}};
}
