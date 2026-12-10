import * as T from 'three';
import {map,obstacles,point,stationAtZ} from './canyon-road';

const DRIPS=map.boreDrips.map(([z,u])=>({s:stationAtZ(z),u}));
const breakdown=obstacles.find(o=>o.kind==='breakdown' && o.z>map.bore[0] && o.z<map.bore[1]);
const wetCounts=8;
const mistCount=11;
const frac=(x:number)=>x-Math.floor(x);
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
function feather(){
 const n=24,pixels=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=(y*n+x)*4,r=Math.hypot((x+.5)/n*2-1,(y+.5)/n*2-1);
  pixels[a]=pixels[a+1]=pixels[a+2]=255; pixels[a+3]=Math.round(255*clamp(1-r)**2.2);
 }
 const texture=new T.DataTexture(pixels,n,n);
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
 return texture;
}

/** Scene-local atmosphere, not a fullscreen effect. Can never cover the center and open lanes. */
export class WildRidgeBoreWeather{
 private readonly pos=new Float32Array(DRIPS.length*wetCounts*6);
 private readonly geometry=new T.BufferGeometry();
 private readonly streaks:T.LineSegments;
 private readonly cloud:T.Sprite[];
 private wet=0;
 private steam=0;
 constructor(scene:T.Scene){
  this.geometry.setAttribute('position',new T.BufferAttribute(this.pos,3).setUsage(T.DynamicDrawUsage));
  this.streaks=new T.LineSegments(this.geometry,new T.LineBasicMaterial({color:0xc7eaff,transparent:true,opacity:.74,depthWrite:false}));
  this.streaks.name='Blackrock | localized roof seep';
  this.streaks.visible=false;this.streaks.frustumCulled=false;scene.add(this.streaks);
  const texture=feather();
  this.cloud=Array.from({length:mistCount},()=>{
   const s=new T.Sprite(new T.SpriteMaterial({map:texture,color:0xc3cbcb,transparent:true,depthWrite:false}));
   s.name='Blackrock | disabled car localized steam';s.visible=false;scene.add(s);return s;
  });
 }
 update(s:number,t:number){
  const inside=s>=stationAtZ(map.bore[0])-30&&s<stationAtZ(map.bore[1])+2;
  let k=0;
  if(inside)for(let j=0;j<DRIPS.length;j++){
   const site=DRIPS[j];if(site.s-s>82||site.s-s< -18)continue;
   for(let i=0;i<wetCounts;i++){
    const p=frac(t*(.63+(i%4)*.09)+i*.3819+j*.47);
    const a=site.s+(frac(i*.67+j*.32)-.5)*11,u=site.u+(frac(i*.37)-.5)*1.18;
    const h=5.9-(5.43*p*p),len=.11+.36*p;
    this.pos.set(point(a,u,h),k);this.pos.set(point(a,u,h-len),k+3);k+=6;
   }
  }
  this.wet=k/6;this.streaks.visible=k>0;
  this.geometry.setDrawRange(0,k/3);
  if(k)this.geometry.attributes.position.needsUpdate=true;
  this.steam=0;
  this.cloud.forEach((p,i)=>{
   p.visible=inside&&!!breakdown&&breakdown.at-s<108&&breakdown.at-s> -15;
   if(!p.visible||!breakdown)return;
   const age=frac(t*.35+i/mistCount),side=Math.sign(breakdown.u);
   const along=breakdown.at+2.15-2.8*age+i%3*.16;
   const lateral=breakdown.u+side*(.18+1.03*age+.30*Math.sin(t*1.7+i*.76));
   p.position.set(...point(along,lateral,1.06+2.7*age+.18*Math.sin(i)));
   p.scale.set(1.10+2.31*age,1.00+1.52*age,1);
   p.material.opacity=.31*Math.sin(Math.PI*age)**1.24*(1-age*.76);
   p.material.rotation=i*.51+age*.46;
   this.steam++;
  });
 }
 inspect(){return {drips:this.wet,steam:this.steam};}
}
