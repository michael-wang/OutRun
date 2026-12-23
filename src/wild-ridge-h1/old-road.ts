import type {Color,Scene,Vector3} from 'three';
import {BufferGeometry,DoubleSide,Float32BufferAttribute,MathUtils,Mesh,MeshBasicMaterial} from 'three';
import {bridgeFrame,bridgePoint,type Land} from './land';
import {Faces,Props,rgb,spike} from './mesh';
import {bridge,point,rim,sample} from './route';

const {sin,cos,max,min}=Math;
const {smoothstep:sm}=MathUtils;
const altitude=sample(bridge[0]).y;

// Depth tint is fixed in the valley. It never hides the road or follows the car.
export function valleyMist(tint:Color,x:number,y:number,z:number,slope:number){
 const depth=altitude-y;
 if(depth<=6)return;
 const {along:f,across:u}=bridgeFrame(x,z);
 const weight=sm(u,-740,-450)*(1-sm(u,135,281))*sm(f,-136,16)*(1-sm(f,455,560));
 if(!weight)return;
 const light=max(0,.44+.27*sin(u*.086-f*.06+.01*depth)+.16*sin(f*.21-u*.177)+.11*cos(f*.23+u*.29));
 tint.lerp(rgb(0x112e3c),weight*sm(depth,6,89)*.78);
 tint.lerp(rgb(0x987f61),weight*light*.46*sm(slope,11,43)*(1-sm(depth,9,105)));
 const mist=sm(depth+7*cos(u*.022+f*.034)+3*sin(f*.066),26,142)*weight;
 tint.lerp(rgb(0x98bdcf),mist*.91);
 tint.lerp(rgb(0xb4d2d7),weight*sm(depth,92,235)*.86);
}

const shelf=(u:number)=>344-.162*u+2.3*cos(.036*u)+.9*cos(.086*u);
export const breach=[-275,-230] as const;
export function oldRoadPoint(u:number,h=0,inset=0){
 const along=shelf(u)+140*sm(-u,314,460)+74*(1-sm(-u,78,153));
 return bridgePoint(along+inset,u,h-59-.065*(u+220)-3*sin(u*.02));
}

// Locate the bank at each layer. All of this rock stays below the active road.
function slate(faces:Faces,land:Land){
 const levels=[5,10,19,21,27,35,38,47,54,63,74,78,98,111,137,164,203,241];
 const shade=[1.2,1.02,.61,.9,1,.69,.96,.81,.93,.73,.57,1,.95,1,.98,1,1];
 function edgeAt(u:number,d:number){
  let low=130,high=470;
  for(let i=0;i<10;i++){
   const f=(low+high)/2,p=bridgePoint(f,u,-d);
   if(land.at(p.x,p.z)>p.y)high=f;
   else low=f;
  }
  return high;
 }
 let last:Vector3[]|undefined;
 for(let u=-460;u<=-58;u+=3){
  const fold=6.1*sin(.027*u)+1.1*sin(.102*u)+2.1*cos(.012*u);
  const fallLine=(breach[0]+breach[1])*.5;
  const scar=(d:number)=>sm(d,14,38)*(1-sm(Math.abs(u-fallLine+6*sin(d*.053)),d*.1,10+d*.29));
  const row=levels.map((d,i)=>{
   const wave=fold+1.45*sin(u*.116+i*.25)+.4*cos(u*.45+i*.14);
   const depth=d+wave*sm(d,5,22);
   const h=sin(u*.06-.13*i)+.46*sin(u*.17+.16*i)+.31*sin(u*.43+i*.1);
   const toe=-7.8+2.5*h+(i===2||i===5||i===10?4:0);
   const natural=edgeAt(u,depth);
   const contact=i===0?natural+10:max(shelf(u)+6,natural+toe);
   return bridgePoint(contact+83*sm(-u,390,462)+16*(1-sm(-u,57,89))+7*scar(depth),u,-depth);
  });
  if(last)for(let j=0;j<row.length-1;j++){
   const q=bridgeFrame(row[j].x,row[j].z).along-bridgeFrame(last[j].x,last[j].z).along;
   const light=max(.04,min(1,.34+.087*q+.12*sin(u*.073-j*.17)));
   const tint=(p:Vector3)=>{
    const dep=altitude-p.y;
    return rgb(0x253c48).clone().lerp(rgb(0xbfaa83),.77*light*(1-sm(dep,-6,90)))
     .multiplyScalar(shade[j]*(1.05-.61*sm(dep,-8,70)))
     .lerp(rgb(0x998875),scar(dep)*.63)
     .lerp(rgb(0x9dbfcd),sm(dep+9*sin(.026*u)+5*cos(.058*u),25,135)*.95);
   };
   faces.pair(faces.vertex(last[j],tint(last[j])),faces.vertex(last[j+1],tint(last[j+1])),
    faces.vertex(row[j],tint(row[j])),faces.vertex(row[j+1],tint(row[j+1])));
  }
  last=row;
 }
}

// Let the piers sink into a bank of mist. The overlapping layers also work
// from the early side view. They never reach bridge level or the main road.
function mistBanks(scene:Scene,land:Land){
 const xyz:number[]=[],colors:number[]=[],indices:number[]=[];
 const fog=rgb(0xc2d9dd);
 for(const depth of [186,164,146,130,115,102,91,82,74,67]){
  for(let j=0;j<=24;j++)for(let i=0;i<=32;i++){
   const u=(i-22)*26,f=(j-10)*30;
   const eddy=sin(f*.038+u*.032)+cos(u*.052+depth*.035);
   const v=bridgePoint(f,u,-depth+5*eddy);
   const fade=sm(min(i,32-i,j,24-j),0,6)*sm(v.y-land.at(v.x,v.z),0,55);
   const k=xyz.length/3;
   xyz.push(v.x,v.y,v.z);
   colors.push(fog.r,fog.g,fog.b,fade*(depth-43)/480*(1+.24*eddy));
   if(i&&j)indices.push(k-34,k-33,k-1,k-33,k,k-1);
  }
 }
 const shape=new BufferGeometry();
 shape.setAttribute('position',new Float32BufferAttribute(xyz,3));
 shape.setAttribute('color',new Float32BufferAttribute(colors,4));
 shape.setIndex(indices);
 const bank=new Mesh(shape,new MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:DoubleSide}));
 bank.material.forceSinglePass=true;
 scene.add(bank);
}

// A closed service road interrupted by a slide. Its two fragments and snapped
// utility line are scenery only. Both ends disappear into the mountainside.
export function oldRoad(scene:Scene,land:Land){
 const props=new Props(),faces=new Faces(),v=oldRoadPoint;
 mistBanks(scene,land);
 slate(faces,land);
 for(let s=9350;s<9770;s+=4){
  const x=-rim(s,-1)-2.2;
  const a=point(s,x,-.9),b=point(s+4,-rim(s+4,-1)-2.2,-.9);
  props.beam(a,b,1.5,0xac9b7d);
  if((s-9350)%24===0){
   props.beam(point(s,x,-3),point(s,x-10,-68),3.3,0x958c77);
   props.beam(point(s,x-1,-4.5),point(s,x-4,-22),5.7,0x736953);
  }
 }
 for(let u=-400;u<-95;u+=5){
  if(u>=breach[0]&&u<breach[1])continue;
  const t=u+5;
  faces.quad(v(u),v(u,0,21),v(t),v(t,0,21),0x636b69);
  faces.quad(v(u),v(u,-3),v(t),v(t,-3),0xbea881);
  faces.quad(v(u,-3),v(u,-5,1),v(t,-3),v(t,-5,1),0x363a39);
  props.beam(v(u,.7),v(t,.7),.62,0xecdbb8);
  if(u%20===0){
   props.beam(v(u,-2,2),v(u,-16,3),5.3,0x596668);
   props.beam(v(u,-16,3),v(u,-44,6),3.2,0x657982);
   props.beam(v(u,-44,6),v(u,-68,8),3.7,0x718e9a);
   const base=v(u,0,18);
   base.y=min(land.at(base.x,base.z),v(u,-89).y)-4;
   props.beam(v(u,-68,8),base,4.2,0x9db9bf);
   props.beam(v(u,-17,4),v(u+8,-3,3),2.1,0x465057);
   props.beam(v(u,-17,4),v(u-8,-3,3),2.1,0x465057);
  }
  if(sin(u*.061)+.31*sin(u*.248)>.25&&u>-360&&u<-145){
   props.put(v(u,4,10),6,11+3*sin(u),6,0x274a3c,u,spike);
  }
 }
 for(const [a,b] of [[-349,-281],[-224,-122]]){
  for(let u=a;u<=b;u+=34){
   props.beam(v(u),v(u,9),.85,0x393e36);
   props.beam(v(u,7.2,-1.9),v(u,7.2,1.9),.73,0x393e36);
   if(u+34<=b){
    props.beam(v(u,7.2),v(u+17,5.2),.24,0x47473a);
    props.beam(v(u+17,5.2),v(u+34,7.2),.24,0x47473a);
   }
  }
 }
 for(const u of breach){
  const end=u===breach[0]?1:-1;
  props.beam(v(u-end*6,7.2),v(u+end*2,-1),.33,0x444038);
  props.beam(v(u+end*2,-1),v(u+end*4,-17),.33,0x444038);
  faces.quad(v(u),v(u,0,20),v(u+end,-5,1),v(u,-5,20),0x615a48);
  props.beam(v(u,.7),v(u+end*7,-4),.68,0x796b4b);
  props.beam(v(u,-2,2),v(u+end*9,-11,3),2.3,0x60574d);
 }
 faces.flush(scene);props.flush(scene);
}
