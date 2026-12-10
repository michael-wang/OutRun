import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {point} from './canyon-road';
import {localDawnHumidity} from './wr-dawn';

// Authored station banks: ridge vapor stays off the lane, the river benches
// breathe across it, and the crest releases into clear sunlight.
const fields=[
 [300,175,14,-1,.18],[600,140,-22,-5,.20],[1000,235,-15,-11,.24],
 [1450,290,-24,-12,.23],[2115,190,16,-4,.21],
 [2600,275,17,-2,.21],[3040,230,-22,-8,.24],[3460,285,-30,-9,.31],
 [3900,220,13,-2,.25],[4300,145,24,-5,.26],[4650,210,-23,-4,.28],
 [4850,150,-15,-.1,.26],[5261,56,1,.75,.41],[5400,165,15,.4,.27],
 [5660,190,-12,.1,.24],[6060,175,10,-1,.25],[6440,160,-14,-1,.23],
 [6760,170,12,-2,.22],[7130,205,-15,-2,.23],[7550,200,17,-3,.21],
 [7910,130,-22,-6,.19],[8060,125,28,-14,.20],
 [8840,160,46,-32,.26],[9300,140,-33,-24,.23],
] as const;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const f=clamp(v);return f*f*(3-2*f);};
const fileParam='wrDawnMist';
const mistMode=()=>wildRidgeLocalQuery().get(fileParam);
export const wantsDawnMist=()=>['1','2','3'].includes(mistMode()??'');

function vaporTexture(soft=false){
 const n=64,b=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)*2/n-1,v=(y+.5)*2/n-1;
  const cloud=.77+.14*Math.sin(u*14+v*3)*Math.cos(v*12-u*2)+.09*Math.cos(u*23-v*11);
  const i=(y*n+x)*4; b[i]=b[i+1]=b[i+2]=255;
  const wave=soft ? .13*Math.sin(u*4.4)+.12*Math.cos(u*8.2+.9) : 0;
  b[i+3]=Math.round(255*Math.pow(clamp(1-u*u-(v-wave)**2),soft?3.8:2.5)*cloud);
 }
 const tex=new T.DataTexture(b,n,n,T.RGBAFormat);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 return tex;
}

export class WildRidgeDawnMist{
 private readonly banks:{s:number;u:number;y:number;w:number;h:number;a:number;p:T.Sprite}[]=[];
 private readonly wakes:{p:T.Sprite;s:number;u:number;t:number;sign:number}[]=[];
 private readonly soft=mistMode()!=='1';
 private readonly pocket=mistMode()==='3';
 private readonly crossings:{s:number;u:number;t:number}[]=[];
 private readonly pocketPuffs:T.Sprite[]=[];
 private readonly tex=vaporTexture(this.soft);
 private lastS=-1;private lastT=-1;private cursor=0;
 constructor(private readonly scene:T.Scene){
  for(const [s,r,u,y,a] of fields)for(let i=0;i<7;i++){
   const spread=(i-3)*r/3;
   this.banks.push({s:s+spread,u:u+(i%4-1.5)*9,y:y+(i%3)*.44,
    w:38+(i%4)*17,h:5+(i%3)*2.7,a:a*(.73+.22*Math.cos(i*2.4)),p:this.sprite(0xc5d2d5)});
  }
  if(this.pocket)for(let i=0;i<9;i++)this.pocketPuffs.push(this.sprite(0xc4d5d8));
  for(let i=0;i<18;i++)this.wakes.push({p:this.sprite(0xd0dcdd),s:0,u:0,t:-100,sign:1});
 }
 private sprite(color:number){
  const p=new T.Sprite(new T.SpriteMaterial({color,map:this.tex,transparent:true,depthWrite:false,fog:false}));
  p.name='Wild Ridge dawn | local ground vapor';p.visible=false;this.scene.add(p);return p;
 }
 update(s:number,u:number,speed:number,t:number,driving:boolean,traffic:readonly {station:number;x:number;speed:number}[]=[]){
  if(this.pocket)this.updatePocket(s,u,speed,t,driving,traffic);
  const reset=t<this.lastT||Math.abs(s-this.lastS)>165||!driving;
  if(reset){this.lastS=s;for(const w of this.wakes)w.t=-100;}
  this.lastT=t;
  let occupied=0,ambient=0;
  // Broader visual envelope, while the Sprite banks still furnish actual
  // layers and wake. Fade to zero on deliberately sunlit ridges.
  for(const [mid,r,,y,a] of fields)if(y>-16)
   ambient=Math.max(ambient,Math.min(.38,a*1.12)*smooth(1-Math.abs(s-mid)/(r*1.65)));
  localDawnHumidity.value=ambient;
  for(const [mid,r,off,y,a] of fields)if(Math.abs(s-mid)<r&&Math.abs(u-off)<19&&y>-4)
   occupied=Math.max(occupied,a*smooth(1-Math.abs(s-mid)/r)*smooth(1-Math.abs(u-off)/19));
  if(driving&&speed>16&&occupied>.048&&s-this.lastS>7.0){
   this.lastS=s;
   for(const sign of [-1,1]){const w=this.wakes[this.cursor++%this.wakes.length];Object.assign(w,{s:s-1.8,u:u+sign*1.2,t,sign});}
  }else if(!occupied)this.lastS=s;
  for(const b of this.banks){
   const d=b.s-s; const range=smooth((420-d)/130)*smooth((d+92)/44);
   let draft=driving&&b.y>-4?smooth((19-Math.abs(b.s-s+7))/19)*smooth((13-Math.abs(b.u-u))/13)*smooth((speed-15)/35):0;
   b.p.visible=range>.006;if(!b.p.visible)continue;
   // The hole remains at the driven world location briefly, then refills.
   // Two short soft vortices leave the sides of its path.
   if(driving&&b.y>-4)for(const w of this.wakes){
    const age=t-w.t;
    if(age<0||age>1.3||w.sign<0)continue;
    draft=Math.max(draft,smooth(1-Math.abs(b.s-w.s)/11)*smooth(1-Math.abs(b.u-w.u)/15)*smooth(1-age/1.3));
   }
   const near=this.soft&&b.y>-4;
   // Narrow low pockets and feather their road-facing edge without hiding landmarks.
   const h=near?2.9+b.h*.21+.36*Math.sin(b.s*.236):b.h;
   const y=near?Math.max(b.y,h*.46)+.22*Math.cos(b.s*.137):b.y;
   b.p.position.set(...point(b.s+Math.sin(t*.36+b.s*.017)*6,b.u+Math.sin(t*.56+b.s*.019)*3,y));
   b.p.scale.set(near?b.w*.77:b.w,h,1);b.p.material.opacity=b.a*range*(1-.76*draft)*(near ? .97 : 1);
  }
  for(const w of this.wakes){
   const age=t-w.t;
   w.p.visible=driving&&age>=0&&age<1.45;
   if(!w.p.visible)continue;
   const f=age/1.45;
   w.p.position.set(...point(w.s-.95*age,w.u+w.sign*(.8*age+2.9*f*f),.37+.68*f));
   w.p.scale.set(4.5+9*f,1.35+3*f,1);
   w.p.material.opacity=.30*smooth(age/.10)*(1-f)**1.45;
  }
 }
 private updatePocket(s:number,u:number,speed:number,t:number,driving:boolean,traffic:readonly {station:number;x:number;speed:number}[]){
  const c=this.crossings;
  if(!driving||t<this.lastT||Math.abs(s-5261)>160)c.length=0;
  while(c.length&&t-c[0].t>3.4)c.shift();
  if(driving&&Math.abs(s-5261)<105){
   for(const a of [...traffic,{station:s,x:u,speed}]){
    if(a.speed<16||Math.abs(a.station-5261)>20||Math.abs(a.x)>11)continue;
    if(!c.some(v=>Math.abs(a.station-v.s)<2.9&&Math.abs(a.x-v.u)<1.8))c.push({s:a.station,u:a.x,t});
   }
  }
  this.pocketPuffs.forEach((p,i)=>{
   const station=5246+i*3.9;
   // A shallow tongue enters from the right beyond the outlet flags. Its
   // left edge stays off the far flag line, with the throat low to the bed.
   const x=3.25+(i-4)*.52;
   p.visible=s>5120&&s<5315;
   if(!p.visible)return;
   let hole=0, push=0;
   for(const w of c){
    const f=smooth(1-(t-w.t)/3.4)*smooth(1-Math.abs(w.s-station)/6.1)*smooth(1-Math.abs(w.u-x)/5.4);
    if(f>hole){hole=f;push=Math.sign(x-w.u)*hole;}
   }
   p.position.set(...point(station+.53*Math.sin(i*3.31+t*.45),x+push*2.5,.80+.26*hole+.10*Math.cos(i*2.2)));
   p.scale.set(10.9+i%3*1.8,1.89+i%2*.39,1);
   p.material.opacity=(.43+.07*Math.sin(i*.92))*(1-.92*hole);
  });
 }
}
