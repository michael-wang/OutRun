import {MathUtils} from 'three';

// Positions in viewport fractions (origin at bottom left), lengths in short
// screen units. Capillary adhesion holds small drops until air or a collision
// sets them moving. No per-drop lifetime, and no shared RNG with the tyres.
export const capacity=64;
const reserve=10;
const {smoothstep,clamp}=MathUtils;
export function lensWater(compact:boolean){
 const drops=Array.from({length:capacity},()=>({
  x:0,y:0,r:0,seed:0,age:0,pin:0,vx:0,vy:0,tx:0,ty:0
 }));
 let state=3751,arrivals=0,count=0,merges=0,washed=0;
 let impact=0,energy=0,hits=0,next=0,arrival=-10,pending=false,side=0,seed=0;
 function random(){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/4294967296;
 }
 function clear(){
  impact=count=arrivals=washed=merges=energy=hits=next=side=0;
  state=3751;pending=false;arrival=-10;
 }
 // Integrated wheel travel keeps the original timing of big puddle hits.
 function hit(time:number,distance:number,depth:number,speed:number,sign:number,at:number){
  if(time<next||speed<42||depth<.56)return;
  energy+=distance*(depth-.56)*Math.min(1,(speed-42)/28);
  if(energy<1.35)return;
  seed=MathUtils.euclideanModulo(Math.sin(Math.floor(at/13)*41.23)*631.4,1);
  side=sign;energy=0;hits++;pending=true;arrival=time+.058;next=time+4.1+seed*2.4;
 }
 function add(x:number,y:number,r:number){
  if(count>=capacity)return;
  const d=drops[count++];
  d.x=x;d.y=y;d.r=r;d.seed=random();
  d.age=d.vx=d.vy=d.tx=d.ty=0;
  d.pin=(.32+random()**1.45*4.1)*clamp(.02/r,.58,1.4);
 }
 function strike(sx:number,sy:number){
  // A few impacts over the sky, most outside the line of sight to traffic.
  // Both touch layouts can put a dial in the middle of a side.
  const dir=random()<.5?-1:1;
  const lane=random();
  let dx,y;
  if(lane<.32){
   dx=.11+random()*.19;y=.737+random()*.076;
  }else if(lane<.59){
   dx=.165+random()*(compact?.042:.19);y=.45+random()*.31;
  }else{
   dx=compact?.403+random()*.07:.30+random()*.165;
   y=.38+random()*.415;
  }
  const x=.5+dir*dx;
  const r=(compact?.012:.010)+random()**1.35*(compact?.016:.014);
  add(x,y,r);
  if(random()<.43){
   const a=random()*Math.PI*2;
   add(x+sx*Math.cos(a)*r*2,y+sy*Math.sin(a)*r*2,r*(.27+.32*random()));
  }
 }
 function splash(sx:number,sy:number){
  const x=.5+side*(.195+.092*((seed*4.71)%1));
  const y=compact?.755+.026*seed:.53+.18*seed;
  add(x,y,compact?.034:.03);
  for(let i=1;i<reserve;i++){
   const theta=seed*6.28+2.4*i;
   const span=.034+.094*random();
   add(x+side*Math.cos(theta)*span*sx,y+Math.sin(theta)*span*sy*(compact?.55:1),.007+.013*random());
  }
 }
 function remove(i:number){
  const last=--count,tmp=drops[last];
  drops[last]=drops[i];drops[i]=tmp;
 }
 function step(dt:number,speed:number,rain:number,sx:number,sy:number){
  const wind=clamp(speed/80,0,1.18);
  const pressure=wind*wind;
  arrivals+=dt*rain*smoothstep(speed,4,32)*(2.7+3.9*wind);
  while(arrivals>=1){
   arrivals--;
   if(count<=capacity-reserve-2)strike(sx,sy);
  }
  const fade=Math.exp(-dt*1.66),blend=1-Math.exp(-dt*8);
  for(let i=count-1;i>=0;i--){
   const d=drops[i];
   d.age+=dt;
   d.pin-=dt*(.19+.92*pressure+(rain<.01?.48:0));
   const release=smoothstep(-d.pin,0,.48);
   const mass=clamp(d.r/.022,.42,1.65);
   const drift=(.003+release*(.13+.21*d.seed))*mass;
   // Air sweeps out from the centre. At low speed gravity takes over.
   d.vx+=(Math.sign(d.x-.5)*drift*pressure*(.68+.62*Math.abs(d.x-.5))-d.vx)*blend;
   d.vy+=(drift*(pressure*(.45+.65*d.y)-.29+.11*Math.sin(6*d.age+d.seed*45))-d.vy)*blend;
   d.x+=d.vx*dt*sx;d.y+=d.vy*dt*sy;
   const travel=dt*Math.hypot(d.vx,d.vy);
   d.tx=d.tx*fade+d.vx*dt;d.ty=d.ty*fade+d.vy*dt;
   // Lose water to the thin wake. Drops already on the glass survive cover.
   d.r-=travel*.005+(rain<.01?.0011*dt:0);
   const endX=d.x-d.tx*sx,endY=d.y-d.ty*sy;
   if(d.r<.002||Math.max(d.x,endX)<-.04||Math.min(d.x,endX)>1.04||
      Math.min(d.y,endY)>1.05||Math.max(d.y,endY)<.25){
    remove(i);washed++;
   }
  }
  // Coalesce touching caps by volume. A large gain breaks the contact line.
  for(let i=0;i<count;i++){
   const a=drops[i];
   for(let j=count-1;j>i;j--){
    const b=drops[j],dx=(b.x-a.x)/sx,dy=(b.y-a.y)/sy;
    const reach=.92*(a.r+b.r);
    if(dx*dx+dy*dy>reach*reach)continue;
    const va=a.r**3,vb=b.r**3,f=vb/(va+vb);
    a.x+=(b.x-a.x)*f;a.y+=(b.y-a.y)*f;
    a.r=Math.min(.039,Math.cbrt(va+vb));
    a.vx+=(b.vx-a.vx)*f;a.vy+=(b.vy-a.vy)*f;
    a.pin=Math.min(.94,a.pin*(1-f)+b.pin*f)-1.72*Math.min(f,1-f);
    a.tx+=(b.tx-a.tx)*f;a.ty+=(b.ty-a.ty)*f;a.age=.035;
    remove(j);merges++;
   }
  }
 }
 function update(time:number,dt:number,speed:number,rain:number,aspect:number){
  energy*=Math.exp(-dt*4);
  const sx=Math.min(.66,1/aspect),sy=sx*aspect;
  if(pending&&time>=arrival){pending=false;splash(sx,sy)}
  // Keep the previous impact diagnostic separate from the water on the lens.
  impact=time>=arrival&&time<arrival+.94?side:0;
  const steps=Math.ceil(dt*60);
  for(let i=0;i<steps;i++)step(dt/steps,speed,clamp(rain,0,1),sx,sy);
  return count;
 }
 return {drops,hit,clear,update,inspect:()=>({hits,lens:impact,drops:count,merges,washed})};
}
