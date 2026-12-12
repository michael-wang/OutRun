import {Color} from 'three';
import {closest,land,shore,noise,clamp,waterWidth,creek} from './land';

const stride=40;
const cache=new Map<number,number>();
function step(x:number,n:number){
 const key=x*100000+n;
 if(cache.has(key))return cache.get(key)!;
 let d=closest(x+20,n+20).dist;
 if(Math.abs(shore(x+20,n+20))<85||Math.abs(n+20-creek(x+20))<80)d=Math.min(d,92);
 const s=d<82?5:d<182?10:d<240?20:40;
 cache.set(key,s);
 return s;
}
// Each 40 m square owns a variable-resolution grid; fan the coarse border to the finer grid.
export function terrain(ox:number,on:number){
 const vertices:number[]=[],triangles:number[]=[],ids=new Map<number,number>();
 function vertex(x:number,n:number){
  const k=x*100000+n;
  const known=ids.get(k);if(known!==undefined)return known;
  const near=closest(x,n),z=land(x,n,near),edge=shore(x,n);
  const bank=Math.abs(n-creek(x))-waterWidth(x);
  const tone=noise(x/136,n/112)*.14+noise(x/38,n/34)*.056;
  const shoreColor=x>-350&&n<3650?0xe7c594:0x9f8970;
  const c=new Color(0x859753).lerp(new Color(0x385849),clamp(z/290-tone*1.8));
  if(bank<15&&n>3250)c.set(0xaaac90);
  if(edge<(x>-350&&n<3000?66:27)+tone*48)c.set(shoreColor);
  if(x>235&&x<1050&&n<2400&&n>0)c.set(0xaca592);
  c.multiplyScalar(1+tone);
  const id=vertices.length/5;ids.set(k,id);vertices.push(x,z,-n,c.getHex(),near.s);return id;
 }
 for(let x=ox;x<ox+400;x+=stride)for(let n=on;n<on+400;n+=stride){
  const h=step(x,n),a=step(x,n-40),b=step(x+40,n),c=step(x,n+40),d=step(x-40,n);
  if(shore(x,n)<-120&&x<-250)continue;
  for(let i=x;i<x+40;i+=h)for(let j=n;j<n+40;j+=h){
   const lo=vertex(i,j),r=vertex(i+h,j),hi=vertex(i+h,j+h),l=vertex(i,j+h);
   if(!(j===n&&a<h||i+h===x+40&&b<h||j+h===n+40&&c<h||i===x&&d<h)){
    if((i+j)%3===0)triangles.push(lo,r,l,r,hi,l);
    else triangles.push(lo,r,hi,lo,hi,l);
    continue;
   }
   const ring=[lo];
   if(j===n)for(let q=a;q<h;q+=a)ring.push(vertex(i+q,j));
   ring.push(r);
   if(i+h===x+40)for(let q=b;q<h;q+=b)ring.push(vertex(i+h,j+q));
   ring.push(hi);
   if(j+h===n+40)for(let q=c;q<h;q+=c)ring.push(vertex(i+h-q,j+h));
   ring.push(l);
   if(i===x)for(let q=d;q<h;q+=d)ring.push(vertex(i,j+h-q));
   const mid=vertex(i+h/2,j+h/2);
   ring.forEach((v,t)=>triangles.push(mid,v,ring[(t+1)%ring.length]));
  }
 }
 return {vertices,triangles};
}
