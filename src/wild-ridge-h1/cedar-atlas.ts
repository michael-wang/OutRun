import * as T from 'three';

// One set of original cutouts, shared by every tree. The first two columns
// hold the upright parts of the crowns. The third is for radial branch fans,
// fern fronds, evergreen shrubs and the grass growing through the litter.
export function cedarAtlas(){
 const canvas=document.createElement('canvas');
 canvas.width=1536;canvas.height=1024;
 const ctx=canvas.getContext('2d')!;
 let seed=7347;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {sin,cos,PI}=Math;
 const stroke=(x:number,y:number,u:number,v:number,w:number,c:string)=>{
  ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
 };
 const blade=(x:number,y:number,u:number,v:number,w:number,c:string)=>{
  const dx=u-x,dy=v-y,s=w/Math.max(1,Math.hypot(dx,dy)),a=x+.42*dx,b=y+.42*dy;
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(a-s*dy,b+s*dx,u,v);
  ctx.quadraticCurveTo(a+s*dy,b-s*dx,x,y);ctx.fillStyle=c;ctx.fill();
 };
 const greens=['#172e2b','#204038','#295339','#42643a','#54793b','#78943f','#baba58','#e1d979'];
 function spray(x:number,y:number,dx:number,dy:number,size:number,tone:number){
  // A spray of drooping secondary twigs with upward curling tips.
  const length=Math.hypot(dx,dy),n=Math.ceil(length/3);
  stroke(x,y,x+dx,y+dy,size*.29,greens[tone]);
  for(let k=0;k<n;k++){
   const t=k/n,u=x+dx*t,v=y+dy*t;
   const l=(.64+.75*r())*(1.2-.41*t)*size;
   const j=tone+Math.floor(r()*1.85);
   blade(u,v,u+dx/length*l*.34+(r()-.52)*l,v+l*(k%3?.9:-.7),size*.55,greens[j]);
   blade(u,v,u+dx/length*l*.82,v+l*(r()-.73),size*.24,greens[j+1]);
  }
 }
 function limb(x:number,y:number,span:number,drop:number,b:number,level:number){
  const px=(t:number)=>x+span*t;
  const py=(t:number)=>y+drop*(1.6*t-.6*t*t)-b*1.8*t**6;
  for(let i=0;i<18;i++){
   const t=i/18;stroke(px(t),py(t),px(t+.056),py(t+.056),b*(.49-.39*t),'#514237');
  }
  const count=Math.ceil(Math.abs(span)/8);
  for(let i=0;i<count;i++){
   const t=(i+r())/count,k=level+Math.floor(r()*1.6);
   const l=b*(.65+r())*(1.45-.91*t);
   spray(px(t),py(t),Math.sign(span)*l*(1.1+1.2*r()),l*(i%3?1.33:-1.15),b*(.7+r()*.42),k);
  }
 }
 for(let form=0;form<2;form++){
  ctx.save();ctx.translate(512*form,0);
  const mid=(t:number)=>256+sin(8*t+form)*t*9;
  for(let i=0;i<32;i++)stroke(mid(i/32),1008-i*31,mid((i+1)/32),977-i*31,15*(1-i/34),'#423c33');
  for(let j=0;j<139;j++){
   const t=j/139,side=j%2?-1:1;
   const delta=sin(22*t+form)*.11;
   const span=(.42+.47*r()+delta)*228*(1-t)**(.53+.11*form);
   const y=905-872*t+r()*23;
   const width=10*(1-.58*t);
   limb(mid(t),y,side*span,span*(.12+.32*r()),width,Math.floor(.25+1.8*t+.87*r()));
  }
  ctx.restore();
 }
 ctx.save();ctx.translate(1024,0);
 // A large limb with hanging tips. Its heel is at the centre of the left edge.
 for(let i=0;i<3;i++)limb(6,104,437,20+12*i,16-i*2,1+i%2);
 for(let i=0;i<33;i++){
  const t=(i+1)/35,h=105+48*t-22*t**6;
  const dy=(26+r()*65)*(i%2?1:-1);
  spray(454*t,h,14+63*(1-t),dy,10+r()*8,i%2?1:3);
  if(i%2)spray(454*t+8,h,24+36*(1-t),dy*.87,11,2);
 }
 ctx.translate(0,256);
 // Single pinnate frond. Its midrib is curved again by the mesh.
 for(let i=0;i<49;i++){
  const t=i/49,x=6+493*t;
  stroke(x,128,x+11,128,4.3-3.4*t,'#bfc756');
  if(i<4)continue;
  for(const side of [-1,1]){
   const length=98*(.93+.15*r())*sin(PI*t)**.67;
   const u=x+length*(.19+.64*t),v=128+side*length;
   const tone=2+Math.floor(t*1.5+r()*1.85);
   blade(x,128,u,v,14-8*t,greens[tone]);
   stroke(x+1,128,u,v,1.55-.68*t,greens[tone+2]);
  }
 }
 ctx.translate(0,256);
 for(let i=0;i<135;i++){
  const t=i/135,x=256+(r()-.5)*410*(1-.35*t),y=233-t*180+13*sin(x);
  stroke(256,244,x,y,2,'#403525');
  for(let j=0;j<8;j++){
   const a=r()*6.28,l=22+21*r(),c=Math.floor(.22+r()*2+t*3.4);
   blade(x,y,x+cos(a)*l,y+sin(a)*l,11+r()*8,greens[c]);
   if(j%2)stroke(x,y,x+cos(a)*l,y+sin(a)*l,1,greens[c+1]);
  }
 }
 ctx.translate(0,256);
 for(let j=0;j<330;j++){
  const x=74+r()*360,u=x+(r()-.51)*133,y=229-(31+r()*182)*(1-Math.abs(x-256)/298);
  blade(x,249,u,y,2+r()*6,greens[Math.floor(1+r()*5)]);
 }
 ctx.restore();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map;
}

// Seamless, mipmapped noise fields: broad light and shade, mottling, grit
// and a band of fissures in the bark. No full-screen postprocessing.
export function forestGrain(){
 const n=512,bytes=new Uint8Array(n*n*4);
 let seed=4387;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const layers=[4,8,16,32,64,128,256].map(size=>{
  const values=Float32Array.from({length:size*size},random);
  const at=(x:number,y:number)=>values[(y%size)*size+(x%size)];
  return (i:number,j:number)=>{
   const u=i*size/n,v=j*size/n,x=Math.floor(u),y=Math.floor(v);
   let a=u-x,b=v-y;a*=a*(3-2*a);b*=b*(3-2*b);
   return (1-b)*((1-a)*at(x,y)+a*at(x+1,y))+b*((1-a)*at(x,y+1)+a*at(x+1,y+1));
  };
 });
 const [coarse,large,patch,leaf,fleck,grain,dust]=layers;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=4*(y*n+x),a=coarse(x,y),b=large(x,y),c=patch(x,y),d=leaf(x,y),e=fleck(x,y),f=grain(x,y),g=dust(x,y);
  bytes[k]=255*(.32*a+.26*b+.18*c+.13*d+.07*e+.04*f);
  bytes[k+1]=255*(.31*c+.23*d+.19*e+.15*f+.12*g);
  bytes[k+2]=255*(.18*g+.22*f+.60*random());
  const split=patch(8*x+18*a+4*c+3*e,y)*.65+fleck(4*x+11*a+5*b,y)*.35;
  bytes[k+3]=255*split;
 }
 const map=new T.DataTexture(bytes,n,n);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
 map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;
 map.needsUpdate=true;return map;
}
