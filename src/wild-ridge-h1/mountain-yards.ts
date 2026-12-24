import * as T from 'three';
import {kilnStation,pad,steam} from './hamlets';
import {Props,stone} from './mesh';
import {finish,rim,sample,width} from './route';
import type {OrchardLight} from './orchard-light';

const {cos,sin,PI}=Math;
const teal=0x197276,deep=0x194344,steel=0x364b50,cream=0xf2ddb2,grey=0x948877,oxide=0xb73721;
const zinc=0xbac5bb,gold=0xffb938,night=0x12282e,rust=0x743825,slate=0x2a3232;
type Frame=ReturnType<typeof pad>;

// A hand-lettered enamel panel, facing a car on the approach. The same
// mountain-and-leaf mark is cut into the two signs at either end.
function sign(root:T.Group,at:Frame,h:number,x:number,y:number,z:number,w:number,title:string){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=224;
 const c=canvas.getContext('2d')!;
 c.fillStyle='#103937';c.fillRect(0,0,1024,224);
 c.strokeStyle='#ffe49c';c.lineWidth=6;c.strokeRect(12,12,1000,200);
 c.fillStyle='#ffb640';c.beginPath();c.arc(117,89,51,0,2*PI);c.fill();
 c.fillStyle='#103937';c.beginPath();c.moveTo(28,160);c.lineTo(102,74);
 c.lineTo(150,122);c.lineTo(175,94);c.lineTo(218,160);c.fill();
 c.strokeStyle='#8acf91';c.lineWidth=13;
 for(let i=0;i<2;i++){c.beginPath();c.moveTo(44,151+i*22);c.quadraticCurveTo(140,99+i*27,207,162+i*15);c.stroke();}
 c.font='900 137px "Microsoft JhengHei", "PingFang TC", sans-serif';
 c.fillStyle='#fff2c2';c.textAlign='center';c.textBaseline='middle';
 [...title].forEach((glyph,i)=>c.fillText(glyph,225+(i+.5)*749/title.length,121,139));
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const panel=new T.Mesh(new T.PlaneGeometry(w,w*224/1024),new T.MeshBasicMaterial({map}));
 panel.rotation.y=-h;panel.position.copy(at(x,y,z));root.add(panel);
}

function kit(scene:T.Scene,s:number,art:OrchardLight,pipe:T.BufferGeometry){
 const group=new T.Group();group.name=s===94?'果園集貨棚':s===finish?'茶山終點':'野脊製茶所';scene.add(group);
 const h=sample(s).h,at=pad(s);
 const shell=new Props(),props=new Props(),lamps=new Props();
 const part=(batch:Props)=>(x:number,y:number,z:number,w:number,t:number,l:number,c:number,tilt=0)=>
  batch.put(at(x,y,z),w,t,l,c,h,undefined,tilt);
 const box=part(props),beam=part(shell),lamp=part(lamps);
 const rod=(a:T.Vector3,b:T.Vector3,r:number,c:number)=>props.beam(a,b,r,c,pipe);
 const drum=(x:number,y:number,z:number,r:number,t:number,c:number)=>props.put(at(x,y,z),r,t,r,c,h,pipe);
 function roof(x:number,y:number,z:number,w:number,l:number,r:number,c:number){
  const a=Math.atan(2*r/w);
  for(const sign of [-1,1]){
   const slope=-sign*a;
   beam(x+sign*w/4,y+r*.5,z,w*.5/cos(a)+.18,.19,l,c,slope);
   box(x+sign*w/2,y-.16,z,.24,.41,l+.12,cream);
   box(x+sign*(w/2+.14),y-.31,z,.18,.16,l,teal);
   for(const d of [-1,1])box(x+sign*w/4,y+r*.5-.19,z+d*l*.5,w*.5/cos(a)+.18,.52,.18,cream,slope);
   for(let j=-l/2;j<=l/2;j+=2.4)box(x+sign*w/4,y+r*.5+.105,z+j,w*.5/cos(a),.077,.073,rust,slope);
  }
  box(x,y+r+.097,z,.56,.25,l+.25,c);
 }
 function tank(x:number,z:number,y:number,w:number,t:number){
  drum(x,y+t*.5,z,w,t,0x809694);
  for(let j=0;j<=6;j++)drum(x,y+t*j/6,z,w+.12,.098,zinc);
  drum(x,y+t+.06,z,w*.82,.16,zinc);drum(x,y+t+.27,z,.8,.29,steel);
  rod(at(x-w*.5-.24,y,z),at(x-w*.5-.24,y+t-.25,z),.14,teal);
 }
 function hall(x:number,y:number,z:number,w:number,t:number,l:number,c:number){
  const side=x-w/2;
  beam(x,y+t*.5,z,w,t,l,cream);
  box(side-.11,y+.6,z,.28,1.2,l,teal);
  box(x,y+t*.55,z-l*.5-.09,w-1,.26*t,.23,night);
  for(let j=-w*.5+.45;j<=w*.5;j+=1.88)box(x+j,y+t*.55,z-l*.5-.24,.14,.27*t,.2,cream);
  box(side-.12,y+t*.78,z,.28,t*.2,l-.25,deep);
  box(side-.32,y+t*.67,z,.47,.18,l,teal);
  for(let i=-l/2+2.4;i<l/2;i+=5){
   box(side-.23,y+t*.32,z+i,.27,t*.63,4.49,night);
   box(side-.38,y+t*.55,z+i,.13,t*.16,4.53,steel);
   for(let j=0;j<5;j++)box(side-.52,y+t*.49+j*.24,z+i,.07,.065,4.56,zinc);
   for(const d of [-2.1,0,2.1])box(side-.31,y+t*.78,z+i+d,.14,t*.2,.11,zinc);
   box(side-4.12,y+t*.32,z+i-2.2,.23,t*.64,.23,teal);
   props.beam(at(side-4.12,y+t*.42,z+i-2.2),at(side-2.45,y+t*.63,z+i-2.2),.16,teal);
   lamp(side-2.4,y+t*.61,z+i,.17,.13,2.15,0xffe2a5);
  }
  beam(side-2.2,y+t*.65,z,5.4,.24,l+1.5,c,.135);
  box(side-4.92,y+t*.65-.44,z,.23,.38,l+1.6,cream);
  roof(x,y+t,z,w+1.5,l+2,w*.151,c);
 }
 // Slotted HDPE crates. Handholds remain visible from the road even when
 // stacked, with the loose fruit left in the uppermost basket.
 function crates(x:number,z:number,count:number,levels:number,fruit:boolean,y=0){
  for(let i=0;i<count;i++){
   const q=z+i*1.06,rows=levels-(i%3===1&&levels>1?1:0);
   for(let j=0;j<rows;j++){
    const a=y+j*.59,b=[0xe58929,0x1c7978,0xe4ac2e,0xad4028][(i+3*j)%4];
    box(x,a+.283,q,1.27,.54,.91,b);
    for(const r of [.07,.52])box(x,a+r,q,1.36,.07,.99,r>.1?0xffb956:b);
    box(x-.64,a+.38,q,.035,.102,.38,slate);
    box(x,a+.38,q-.46,.47,.12,.03,slate);
    for(let k=-2;k<=2;k++)box(x-.642,a+.187,q+k*.15,.022,.126,.062,rust);
   }
   const top=y+rows*.59;
   if(fruit)for(let j=0;j<12;j++){
    const v=at(x+(j%4-1.5)*.29,top+.038+.04*cos(j*6+i),q+(Math.floor(j/4)-1)*.27);
    props.put(v,.298,.268,.301,j%3?0xff9121:0xffbb28,j,stone);
   }else props.put(at(x,top,q),1.4,.54,1.03,0x86a84b,i*.09+h,stone);
  }
 }
 function truck(x:number,z:number,angle:number,fruit=false){
  const p=(a:number,y:number,b:number)=>at(x+a*cos(angle)+b*sin(angle),y,z+b*cos(angle)-a*sin(angle));
  const body=(a:number,y:number,b:number,w:number,t:number,l:number,c:number)=>
   props.put(p(a,y,b),w,t,l,c,h+angle);
  const blue=0x126cc4,light=0x438ccc;
  body(0,.6,0,1.88,.49,4.96,0x243636);
  body(0,1.05,-1.49,2.12,1.12,2.02,blue);
  body(0,1.8,-1.38,2.05,.89,1.75,0x143444);
  body(0,2.26,-1.42,2.14,.14,1.93,light);
  body(0,1.91,-2.285,1.89,.54,.038,0x4e8293);
  body(0,1.1,-2.519,1.19,.32,.08,night);
  body(0,.61,-2.6,2.14,.22,.2,zinc);
  body(0,.69,-2.71,.51,.205,.05,cream);
  body(0,.93,1.08,2.13,.18,2.95,blue);
  body(0,1.21,2.53,2.13,.55,.15,light);
  for(const side of [-1,1]){
   body(.959*side,1.81,-2.24,.105,.88,.09,light);
   body(1.022*side,1.76,-.62,.067,.93,.25,blue);
   body(1.086*side,1.27,-.96,.052,.067,.29,zinc);
   body(1.275*side,1.8,-2,.16,.36,.24,night);
   body(1.13*side,1.69,-2,.386,.06,.065,zinc);
   body(.814*side,1.04,-2.56,.386,.26,.1,0xffefb1);
   body(.92*side,1.29,-2.56,.14,.115,.07,0xff811b);
   body(1.026*side,1.2,1.08,.119,.55,2.87,blue);
   for(let j=0;j<3;j++)body(1.091*side,.99+j*.199,1.08,.046,.042,2.82,light);
   for(const axle of [-1.53,1.61]){
    for(const [off,w,t,c] of [[.947,.89,.34,0x141a21],[1.12,.53,.048,zinc],[1.16,.28,.055,steel]]){
     props.put(p(side*off,.445,axle),w,t,w,c,h+angle,pipe,PI/2);
    }
   }
  }
  for(let i=0;i<3;i++){
   body(0,1.57,.16+i*.88,1.67,.49,.81,fruit?0xefa133:0xa5a769);
   body(0,1.835,.16+i*.88,1.72,.097,.83,fruit?gold:0x628349);
   if(fruit)for(let j=0;j<15;j++){
    const orange=p((j%5-2)*.29,1.925+.055*sin(j*4+i),.16+i*.88+(Math.floor(j/5)-1)*.244);
    props.put(orange,.284,.278,.278,j%3?0xff9618:0xffb920,j,stone);
   }
  }
 }
 return {at,box,beam,lamp,drum,rod,roof,hall,tank,truck,crates,
  label:(x:number,y:number,z:number,w:number,title:string)=>sign(group,at,h,x,y,z,w,title),
  flush(){
   shell.flush(group,art.yard);
   for(const obj of group.children)if(obj instanceof T.InstancedMesh)obj.castShadow=true;
   props.flush(group,art.yard);
   for(const obj of group.children)obj.receiveShadow=true;
   lamps.flush(group,new T.MeshBasicMaterial());
  }};
}

function market(o:ReturnType<typeof kit>){
 const {at,box,beam,lamp,rod,crates}=o;
 beam(34,-7,2,40,14,102,grey);
 // Blue-green enamel eaves, staggered posts, open weighing bay at the north end.
 o.hall(38,0,24,16,6.22,33,teal);
 o.roof(28.6,5.61,-14,17.6,36,2.92,oxide);
 for(let z=-31;z<=3;z+=5.6){
  for(const x of [20.7,36.5]){
   beam(x,2.8,z,.34,5.67,.35,teal);
   box(x,.76,z,.59,1.52,.59,cream);
   box(x,1.5,z,.64,.13,.63,oxide);
  }
  const peak=at(28.6,8.15,z);
  for(const x of [20.65,36.6])rod(at(x,5.29,z),peak,.22,steel);
  box(28.6,5.28,z,16.57,.25,.27,teal);
  box(24,4.98,z,3.58,.24,.57,steel);
  lamp(24,4.84,z,3.48,.09,.51,0xffe18b);
  lamp(20.64,4.57,z,.54,.23,.37,0xffc566);
  rod(at(20.7,3.93,z),at(22.45,5.26,z),.21,teal);
  crates(24.25,z,4,2,true);
  crates(33.83,z,3,3,true);
 }
 beam(36.64,2.74,-14,.21,5.44,35,0xc7986b);
 box(28.6,6.17,-32,11.56,2.56,.16,teal);
 o.label(28.6,6.17,-32.12,11.41,'山嶺青果場');
 for(let j=0;j<4;j++){
  const z=-27+j*6.1;
  box(21.4,.95,z,2,.24,2.81,0xbf8962);
  for(const q of [-1,1])box(21.4,.47,z+q,.99,.91,.17,teal);
  crates(21.44,z-.45,2,1,true,1.05);
 }
 o.truck(17.13,-23,.24,true);o.truck(23.42,22,-.14,true);
 crates(16.82,-11,5,3,true);crates(17.81,3,3,2,true);
 o.tank(41,-7,0,4.48,6.6);
 // The narrow canopy along the edge of the drive catches the first light.
 box(19.77,5.03,-14,.22,.62,36,oxide);
 lamp(19.62,4.78,-14,.062,.085,35.8,0xffde99);
 for(const z of [-31.44,2.35])rod(at(20,0,z),at(20,5.5,z),.183,zinc);
 o.flush();
}

function mill(o:ReturnType<typeof kit>){
 const {at,box,beam,lamp,drum,rod,crates}=o;
 beam(32,-7,-17,37,14,170,0xb59874);
 beam(77,-2,-3,54,32,139,0x88785f);
 box(77,13,-3,55,2,140,0xe0b577);
 for(let i=-1;i<=1;i++){
  const z=i*44;
  o.hall(76,14,z,32,13.2,38,oxide);
  box(76,32.79,z,5.6,2.77,32,deep);
  for(let k=-15;k<=15;k+=2)box(73.14,32.82,z+k,.27,2.8,.25,cream);
  o.roof(76,34.21,z,7.6,33,.67,0xe5652e);
  for(let k=-21;k<21;k+=7)box(49.9,5,z+k,.85,15,1.16,grey);
 }
 for(const [z,t,w] of [[21,40,4.2],[30,32,3.5]]){
  drum(54,14+t*.5,z,w,t,0xab432d);
  for(const f of [.72,.87,.97])drum(54,14+t*f,z,w+.24,1.48,cream);
  for(let y=15.7;y<13+t;y+=2.6)drum(54,y,z,w+.14,.132,rust);
  drum(54,14+t,z,w+.48,1.1,rust);
  for(const q of [-.48,.48])rod(at(51.62,14,z+q),at(51.62,15+t,z+q),.125,steel);
  for(let i=15;i<15+t;i+=.69)box(51.62,i,z,.12,.099,1.01,zinc);
  for(const d of [-1,1])rod(at(54,14+t*.48,z),at(62,15,z+d*10),.22,steel);
 }
 o.hall(35.51,0,-62,22,9.1,48,oxide);
 o.hall(34,0,-12,20,8,32,oxide);
 o.hall(37,0,41,17,7.1,32,oxide);
 // High on the gable, visible across the sunlit approach.
 box(35.51,8.08,-86.52,17.9,4.1,.68,oxide);
 o.label(35.51,8.08,-86.93,17.55,'野脊製茶所');
 for(const z of [-32,-26,-20])o.tank(46,z,0,4.5,12);
 for(let i=0;i<35;i++)box(48,i*.2,8+i*.64,4,.4*(i+1),.66,0xb5a589);
 for(const side of [-1,1])rod(at(48+side*2,1,8),at(48+side*2,15,30),.17,teal);
 // Withering racks, woven trays, a receiving scale and two roasting drums.
 for(const z of [-81,-73,-62,-54,-44,-25,36]){
  for(const u of [-1,1])for(const v of [-1,1])box(18.15+u*.79,1.15,z+v*1.67,.098,2.3,.098,rust);
  for(let i=0;i<4;i++){
   const y=.52+i*.53;
   box(18.15,y,z,1.94,.085,3.54,0xe3aa5e);
   for(const q of [-.85,.85]){
    drum(18.15,y+.084,z+q,1.55,.154,0xcca251);
    drum(18.15,y+.17,z+q,1.41,.097,0x758730);
   }
  }
 }
 for(const z of [-18,-10,-2]){
  box(21.89,.35,z,2.59,.68,3.6,steel);
  rod(at(20.61,1.9,z),at(23.75,1.9,z),2.46,0x845133);
  rod(at(20.41,1.9,z),at(20.67,1.9,z),2.32,grey);
  rod(at(20.32,1.9,z),at(20.48,1.9,z),1.75,night);
  lamp(20.21,1.7,z,.08,.12,1.05,0xffad56);
  rod(at(22.88,2.64,z),at(22.88,4.4,z),.73,zinc);
 }
 for(const z of [-76,-50,-30,30,41])crates(16.24,z,4,2,false);
 o.truck(16.7,-87,-.24);o.truck(17.38,-36,.24);o.truck(21.77,51,-.57);
 o.flush();
}

function gate(o:ReturnType<typeof kit>){
 const half=width(finish),post=half+1.18;
 const {box,beam,rod,at}=o;
 for(const d of [-1,1]){
  const x=d*post;
  beam(x,3.42,0,1.19,10.06,1.42,oxide);
  box(x,1.46,0,1.58,2.92,1.84,0xa89877);
  for(const y of [2.94,3.58,6.82,7.35,9.08])box(x,y,0,1.63,.18,1.88,rust);
  for(const b of [-1,1])box(x+b*.55,5.26,-.73,.11,4.25,.15,0xec883e);
  rod(at(x,5.6,0),at(x-d*2.9,7.91,0),.46,oxide);
 }
 beam(0,8.35,0,2*post+1.59,1.81,1.56,oxide);
 for(const y of [7.47,9.28])box(0,y,0,2*post+2.02,.19,1.89,rust);
 for(let j=0;j<2;j++)for(let i=-16;i<=16;i++){
  box(i*half/16,8.06+j*.63,-.824,half/16+.008,.647,.16,(i+j)%2?0xffefcb:0x172b32);
 }
 o.roof(0,9.58,0,2*post+3,2.36,.11,teal);
 o.flush();
}

export function mountainYards(scene:T.Scene,art:OrchardLight){
 const pipe=new T.CylinderGeometry(.5,.5,1,14);
 market(kit(scene,94,art,pipe));
 mill(kit(scene,kilnStation,art,pipe));
 gate(kit(scene,finish,art,pipe));
 steam(scene);
}
