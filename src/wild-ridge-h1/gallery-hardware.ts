import * as T from 'three';
import {gallery,point,rim,sample} from './route';
import {Faces,Props} from './mesh';
import type {CliffLight} from './cliff-light';

type Line=(s:number)=>number;
// All hardware is built on the same banked section as the concrete shell.
// Leave the valley side open below the diagonal capitals and between piers.
export function galleryHardware(scene:T.Scene,column:Line,left:Line,right:Line,art:CliffLight){
 const deck=new T.Group();deck.name='棚架管線';scene.add(deck);
 const [a,b]=gallery,p=new Props(),light=new Faces(),mark=new Faces();
 const pipe=new T.CylinderGeometry(.5,.5,1,8);
 const charcoal=0x363e41,steel=0x7c8d91;
 for(let s:number=a;s<=b;s+=4){
  const h=sample(s).h,t=s+4,x=column(s),edge=left(s);
  if((s-a)%16===0){
   // Footing, shaft, projecting bearing and vertical stormwater leader.
   p.put(point(s,x,1.64),1.32,.19,1.55,0xb6afa1,h);
   p.put(point(s,x,6.65),1.54,.59,1.62,0x8d8a7f,h);
   p.put(point(s,x,6.95),1.38,.15,1.64,charcoal,h);
   p.put(point(s,x-.83,3.39),.27,8.6,.27,steel,h,pipe);
   p.beam(point(s,x-.83,7.34),point(s,edge,7.86),.23,steel);
   for(const y of [.36,2.51,4.89,6.1])p.put(point(s,x-.67,y),.71,.112,.42,charcoal,h);
   // Painted diagonal corner guards, with a pale cap catching the exit light.
   for(let i=0;i<6;i++){
    const y=1.76+.292*i,ink=i%2?0x263031:0xfab849;
    const corner=(dx:number,dz:number,u:number)=>point(s+dz,x+dx,y+u);
    mark.quad(corner(-.545,-.643,.26),corner(.545,-.643,0),corner(-.545,-.643,.552),corner(.545,-.643,.292),ink);
    mark.quad(corner(.545,-.643,0),corner(.545,.624,.29),corner(.545,-.643,.292),corner(.545,.624,.582),ink,.72);
   }
   // Recess and double fluorescent tube in a weathered tray.
   for(const u of [-6.9,rim(s,1)-2.4]){
    p.put(point(s,u,6.91),.69,.14,3.46,0x32373a,h);
    for(const k of [-.132,.132]){
     const at=(l:number,d:number)=>point(s+l,u+k+d,6.79);
     light.quad(at(-1.58,-.078),at(-1.58,.078),at(1.58,-.078),at(1.58,.078),0xffdb93,2.1);
    }
   }
  }
  // Segmented rock trap over the front lip, open-backed and planted.
  const rail=(u:number,y:number)=>point(u,left(u)+.4,y);
  p.put(rail(s,9.44),.105,1.46,.126,charcoal,h);
  if(s===b)break;
  for(const y of [8.94,9.34,9.73,10.12])p.beam(rail(s,y),rail(t,y),.061,steel);
  p.beam(rail(s,9),rail(t,10.11),.052,charcoal);
  const support=(u:number,dx:number,y:number)=>point(u,column(u)+dx,y);
  for(const dx of [-.56,.56])p.beam(support(s,dx,7.24),support(t,dx,7.24),.5,0x888477);
  for(const x of [-7.32,-6.51,7.1,7.36,7.64]){
   p.beam(point(s,x,6.91),point(t,x,6.91),x>0?.124:.073,x===7.36?0xad6837:charcoal);
  }
  p.beam(point(s,edge,7.89),point(t,left(t),7.89),.25,0x4c5653);
  p.beam(point(s,right(s)-.7,7.23),point(t,right(t)-.7,7.23),1.22,0x6d6f6b);
  p.put(point(s,7.34,6.8),1.05,.08,.134,steel,h);
 }
 for(const u of [a,b]){
  const mid=(left(u)+right(u))*.5;
  p.put(point(u,mid,8.82),right(u)-left(u)+.3,.23,.48,0xc6c1ab,sample(u).h);
  p.put(point(u,mid,7.87),right(u)-left(u),.14,.36,0x475352,sample(u).h);
 }
 p.flush(deck,art.column);mark.flush(deck);light.flush(deck);
}
