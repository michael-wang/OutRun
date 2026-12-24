import {Color,CylinderGeometry,DoubleSide,Float32BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial,Vector3,type Scene} from 'three';
import {Props} from './mesh';
import {point,rim,sample} from './route';

const {sin,cos}=Math;
const cylinder=new CylinderGeometry(.5,.5,1,12);
const oxide=0xcc4623,cream=0xffe9b3,steel=0x375151,trim=0x247373;
export const kilnStation=11932;
// Rigid pads use one tangent, so the volumes don't follow the crossfall.
// In both yards the access lane and the working apron stay behind the rail.
export function pad(s:number,offset=0){
 const h=sample(s).h,o=point(s,offset);
 return (x:number,y:number,z:number)=>new Vector3(o.x+x*cos(h)+z*sin(h),o.y+y,o.z+x*sin(h)-z*cos(h));
}
const kiln=pad(kilnStation);
export const landmark=kiln(54,52.8,21);

// A wisp above the drying hall. Two feathered, tapered ribbons in the
// valley wind, aligned to read from both the bridge and the east-west road.
export function steam(scene:Scene){
 const pos:number[]=[],colors:number[]=[],indices:number[]=[];
 const vapour=new Color(0xfff0cc);
 for(const side of [-1,1]){
  for(let i=0;i<=24;i++){
   const t=i/24,r=1.6+17*t;
   const alpha=(1-t)**1.6*(.48+.097*cos(i*1.72));
   for(let j=-2;j<=2;j++){
    const k=pos.length/3;
    const v=kiln(54+11*t+j*side*r*.42+4*sin(11*t)*t,53.5+63*t,21+56*t*t+j*.43*r);
    pos.push(v.x,v.y,v.z);
    colors.push(vapour.r,vapour.g,vapour.b,alpha*(j===0?1:Math.abs(j)===1?.47:0));
    if(i&&j> -2)indices.push(k-6,k-5,k-1,k-5,k,k-1);
   }
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(colors,4));
 g.setIndex(indices);
 const m=new MeshBasicMaterial({vertexColors:true,side:DoubleSide,transparent:true,depthWrite:false,fog:false});
 m.forceSinglePass=true;scene.add(new Mesh(g,m));
}

function yard(p:Props,s:number,offset=0){
 const h=sample(s).h,at=pad(s,offset);
 const box=(x:number,y:number,z:number,w:number,t:number,l:number,c:number,tilt=0)=>
  p.put(at(x,y,z),w,t,l,c,h,undefined,tilt);
 const drum=(x:number,y:number,z:number,w:number,t:number,c:number)=>
  p.put(at(x,y,z),w,t,w,c,h,cylinder);
 function roof(x:number,y:number,z:number,w:number,l:number,r:number,color:number){
  const a=Math.atan(2*r/w);
  for(const sign of [-1,1]){
   box(x+sign*w/4,y+r*.5,z,w*.5/cos(a)+.14,.32,l,color,-sign*a);
   box(x+sign*w/2,y-.23,z,.21,.54,l,cream);
  }
  box(x,y+r+.16,z,.55,.2,l+.2,color);
 }
 function shed(x:number,y:number,z:number,w:number,t:number,l:number,roofColor:number){
  box(x,y+t*.5,z,w,t,l,cream);
  for(let j=0;j<5;j++)box(x,y+t+.036*w*j,z,w*(1-.19*j),w*.037,l,cream);
  roof(x,y+t,z,w+2.1,l+2.6,w*.18,roofColor);
  // Recessed rolling doors, continuous clerestory, and a deep lean-to.
  const side=x-w*.5;
  box(side-.12,y+t*.84,z,.32,t*.13,l-.85,steel);
  for(let i=-l/2+3;i<=l/2-1;i+=6){
   box(side-.14,y+t*.32,z+i,.3,t*.64,4.56,steel);
   box(side-.22,y+t*.57,z+i,.24,t*.18,4.7,trim);
   box(side-3.46,y+t*.31,z+i-2.62,.18,t*.66,.18,trim);
   box(side-.28,y+t*.87,z+i-2.62,.21,t*.22,.29,cream);
  }
  box(side-1.86,y+t*.67,z,4.4,.24,l+.83,trim,.11);
  for(const sign of [-1,1]){
   box(x,y+.5*t,z+sign*l/2,w-.52,.21*t,.23,steel);
   for(let i=-w/2+1;i<w/2;i+=2.75)box(x+i,y+.5*t,z+sign*l/2,.23,.22*t,.34,cream);
   box(x,y+t+.052*w,z+sign*l/2,w*.26,.067*w,.27,trim);
  }
 }
 function produce(x:number,y:number,z:number,n:number){
  for(let i=0;i<n;i++)for(let j=0;j<1+i%3;j++){
   box(x,y+.26+.55*j,z+i*.94,1.24,.52,.9,[0xa95b36,0xf6ae38,0x427968][(i+j)%3]);
   box(x,y+.52+.55*j,z+i*.94,1.31,.064,.96,0xe7bc7e);
  }
 }
 function pickup(x:number,y:number,z:number){
  box(x,y+.78,z,1.92,.65,4.9,0x235d84);
  box(x,y+1.48,z-1.49,1.94,1.34,1.76,0x236f9d);
  box(x,y+1.72,z-1.49,1.98,.55,1.8,0x1d363e);
  box(x,y+1.3,z+1.06,1.66,.52,2.63,0xcf9038);
  for(const sign of [-1,1])for(const axle of [-1.54,1.54])
   p.put(at(x+sign*.92,y+.4,z+axle),.8,.3,.8,0x293435,h,cylinder,Math.PI/2);
 }
 return {at,box,drum,roof,shed,produce,pickup};
}

export function workYards(scene:Scene){
 steam(scene);
 const p=new Props();
 const fruit=yard(p,94,rim(94,1)-6);
 fruit.box(28,-6,3,38,12,89,0x948676);
 fruit.shed(33,0,23,14,6.2,27,0x478585);
 // A low open packing shed with room to meet beside the crates.
 fruit.roof(25,5.45,-14,15,34,2.06,0xb6492c);
 for(let z=-29;z<=3;z+=6){
  for(const x of [18.6,31.4])fruit.box(x,2.59,z,.35,5.86,.35,steel);
  fruit.box(25,5.17,z,13.6,.46,.27,cream);
  fruit.produce(22,0,z,3);
 }
 fruit.box(31.5,2.4,-14,.36,5.2,30,0xc59264);
 fruit.box(18.1,4.8,-14,.31,.7,33,trim);
 fruit.pickup(15,0,-20);
 fruit.pickup(20,0,15);
 fruit.drum(38,3.2,-9,4,6.9,0x90a6a7);
 fruit.produce(17,0,3,4);
 p.flush(scene);

 const {at,box,drum,shed,produce,pickup}=yard(p,kilnStation);
 const apron=rim(kilnStation,1)+3;
 box((apron+51)/2,-7,-19,51-apron,14,172,0xb19876);
 box(77,-2,-3,54,32,139,0x968772);
 box(77,13,-3,55,2,140,0xd6ae79);
 for(let i=-1;i<2;i++){
  const z=i*44;
  // Alternating steep gables give the sunlit roof a silhouette from the orchard.
  shed(76,14,z,32,13.2,38,oxide);
  box(76,32.55,z,5.6,2.8,33,0x8d5638);
  box(76,34.2,z,7,.7,34,0xef6029);
 }
 for(const [x,z,t,w] of [[54,21,40,4.2],[54,30,32,3.5]]){
  drum(x,14+t*.5,z,w,t,0xb14226);
  for(const f of [.72,.87,.97])drum(x,14+t*f,z,w+.24,1.48,cream);
  drum(x,14+t,z,w+.48,1.1,0x713f2e);
 }
 shed(35,0,-62,22,9.1,48,oxide);
 shed(34,0,-12,20,8,32,0xa63322);
 shed(37,0,41,17,7.1,32,oxide);
 for(const z of [-32,-26,-20])drum(47,6,z,4.45,12.3,0x8a9e9c);
 for(const z of [-78,-66,-54,-30,-13,34])produce(17,0,z,5);
 pickup(apron+2,0,-42);pickup(21,0,51);
 // Stairs to the roasting floor, leaving the front apron open for a future stop.
 for(let i=0;i<35;i++)box(48,i*.2,8+i*.64,4,.4*(i+1),.66,0xba9c76);
 p.beam(at(46,1,8),at(46,15,30),.19,steel);
 p.flush(scene);
}

// Poles link the cultivated plots and their sheds. Small sags are visible
// against the sky. Stop the wires before the first braking boards.
export function feeders(scene:Scene){
 const p=new Props();
 for(const [a,b,side] of [[-8,693,1],[982,1330,1],[11460,11980,1]]){
  let last:Vector3[]=[];
  for(let s=a;s<=b;s+=43){
   const h=sample(s).h,x=side*(rim(s,side)+1.86);
   p.put(point(s,x,3.5),.36,15,.36,0x918674,h,cylinder);
   p.put(point(s,x,10.35),2.87,.19,.23,steel,h);
   if(s===a+86||s===a+344)p.put(point(s,x+.65,8.45),.94,1.61,1.03,0x8f9a98,h,cylinder);
   const next=[-.93,1.09].map(dx=>point(s,x+dx,10.61));
   for(let i=0;i<2;i++){
    p.put(next[i],.21,.52,.21,0x4b5453,h);
    if(!last[i])continue;
    let u=last[i];
    for(let j=1;j<=6;j++){
     const t=j/6,v=last[i].clone().lerp(next[i],t);
     v.y-=2.45*t*(1-t);p.beam(u,v,.046,0x272e2a);u=v;
    }
   }
   last=next;
  }
  p.flush(scene);
 }
}
