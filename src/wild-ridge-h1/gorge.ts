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
  const fallLine=-252;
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

// Let the cliffs sink into a bank of mist. The overlapping layers also work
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

// Retain the high, active road out to the tea fields above the gorge.
export function gorge(scene:Scene,land:Land){
 const props=new Props(),faces=new Faces();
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
 faces.flush(scene);props.flush(scene);
}
