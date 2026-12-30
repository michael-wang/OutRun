import {Vector3} from 'three';
import {Kit} from './kit';

// See scripts/homeward/district.ts. The through road sees these blocks from
// afar. On the shuttle route we also see the service sides and the ground floor.
export type Block={x:number;z:number;y:number;angle:number;w:number;d:number;h:number;paint:number;kind:'flat'|'gable'|'tower'};
type Test=(x:number,z:number,r:number)=>boolean;
const stride=12;
export function fitBlocks(far:Float32Array,reserved:Test,alongAvenue:Test){
 const lots:Block[]=[],removed:Block[]=[];
 function hide(from:number,to:number){
  for(let j=from;j<to;j+=stride)far[j+3]=-5-far[j+6];
 }
 function lot(i:number,y:number,h:number,kind:Block['kind']):Block{
  return {x:far[i+2],z:far[i+4],y,h,kind,w:far[i+5],d:far[i+7],paint:far[i+1],
   angle:-2*Math.atan2(far[i+9],far[i+11])};
 }
 // Each non-hotel skyline parcel has one broad podium followed by two
 // towers. Each tower has a shell, three facade parts and three roof parts.
 const tower=7*stride;
 const isTower=(i:number,paint:number)=>far[i+1]===paint&&far[i+4*stride+1]===0x5b7475&&far[i+5*stride+1]===0xa39080;
 for(let i=0;i<far.length;i+=stride){
  const x=far[i+2],z=far[i+4],w=far[i+5],d=far[i+7],h=far[i+6];
  if(x<180||x>940||z< -2250||z> -350)continue;
  const radius=.5*Math.hypot(w,d);
  const next=i+stride,paint=far[i+1];
  if(h===9&&isTower(next,paint)&&isTower(next+tower,paint)){
   if(reserved(x,z,radius)){
    const footing=far[i+3]-h/2;
    hide(i,next);
    for(const j of [next,next+tower]){
     // skyline() sinks its podium 2.3 m and starts the tower 6 m above grade.
     const b=lot(j,footing+2.3,far[j+6]+6,'tower');
     if(reserved(b.x,b.z,.5*Math.hypot(b.w+1.8,b.d+1.8))){
      hide(j,j+tower);removed.push(b);
     }else{
      // The shared base would cross the road. Extend only the surviving
      // shell down to its original footing, preserving its top and all trim.
      const extra=far[j+3]-far[j+6]/2-footing;
      far[j+3]-=extra/2;far[j+6]+=extra;
      lots.push(b);
     }
    }
   }
   i+=2*tower;continue;
  }
  if(far[i]===0&&h>=8){
   const twin=far[next+1]===0x418286;
   if(Math.abs(far[next+6]-(twin?.64:.68))<.001){
    const loft=next+(twin?2:1)*stride;
    const end=far[loft+1]===0xf0e4c7&&Math.abs(far[loft+6]-2.1)<.001?loft+stride:loft;
    const b=lot(i,far[i+3]-h/2+4,h-4,twin?'gable':'flat');
    if(reserved(x,z,radius+.4)){hide(i,end);removed.push(b);}
    else if(alongAvenue(x,z,radius))lots.push(b);
    i=end-stride;continue;
   }
  }
  if(reserved(x,z,radius))hide(i,next);
 }
 // Window bands and water tanks live in separate streaming tiles. A tank
 // on the far corner can be outside the clearance radius of a removed lot.
 function orphan(x:number,z:number){
  return removed.some(b=>{
   const dx=x-b.x,dz=z-b.z;
   if(Math.abs(dx)+Math.abs(dz)>b.w+b.d)return false;
   const c=Math.cos(b.angle),s=Math.sin(b.angle);
   return Math.abs(dx*c+dz*s)<=b.w/2&&Math.abs(dz*c-dx*s)<=b.d/2;
  });
 }
 return {lots,orphan};
}

const pale=0xf4e6c9,iron=0x476068;
function tower(p:Kit,{w,d,h,paint}:Block){
 // A shaded lobby, concrete portico and sun fins over the old ribbon glass.
 p.box(0x5f6867,0,.42,0,w+3.1,1.12,d+3.1);
 p.box(0x264652,0,2.63,0,w+.49,3.37,d+.49);
 p.box(pale,0,4.51,0,w+3.55,.54,d+3.55);
 for(const side of [-1,1]){
  const x=w/2,z=d/2;
  for(let j=-x+1;j<x;j+=5.5)p.box(paint,j,2.36,side*(z+.6),.87,4,.79);
  for(let j=-z+1;j<z;j+=5.5)p.box(paint,side*(x+.6),2.36,j,.79,4,.87);
 }
 for(let j=1;j<11;j++)p.box(pale,w*(j/11-.5),h/2+3,0,.33,h-6,d+.63);
 for(let j=1;j<15;j++)p.box(pale,0,h/2+3,d*(j/15-.5),w+.66,h-6,.31);
 for(let y=4.7;y<h-2;y+=3.3)p.box(paint,0,y,0,w+.81,.47,d+.81);
}

export function dressBlock(k:Kit,b:Block){
 const {x,y,z,w,d,h,angle,kind,paint}=b;
 const p=new Kit(k.write,new Vector3(x,y,z),angle);
 if(kind==='tower'){tower(p,b);return;}
 // Recessed window bays on both street and alley faces. A single through
 // piece serves opposite walls. Leave the original roof and parapet visible.
 const i=Math.floor(x-3*z),gable=kind==='gable';
 const sash=[0x456470,0x526774,0x416568,0x37515a][i%4];
 const trim=i%2?pale:0xb0c9c3;
 const floors=Math.round(h/3.3),bays=Math.max(2,Math.floor(w/4.6));
 p.box(0x83776b,0,.46,0,w+.32,1.16,d+.32);
 for(let f=0;f<floors;f++){
  const mid=(f+.52)*h/floors;
  p.box(trim,0,mid-.92,0,w+.61,.17,d+.61);
  for(let j=0;j<bays;j++){
   const u=w*((j+.5)/bays-.5);
   p.box(!f&&j===0?iron:sash,u,mid,0,w/bays*.7,!f&&j===0?3:1.74,d+.34);
  }
  const n=Math.max(2,Math.floor(d/5));
  for(let j=0;j<n;j++)p.box(sash,0,mid,d*((j+.5)/n-.5),w+.32,1.64,d/n*.62);
 }
 // Keep the casements, sun hoods and rain pipes visible from a moving
 // side view without instancing each individual pane.
 if(i%3!==1){
  for(let j=0;j<bays;j++)p.box(trim,w*((j+.5)/bays-.5),h/2,0,.118,h,d+.42);
  for(let j=1;j<floors;j++)p.box(paint,0,h*j/floors,0,w+1.38,.27,d+1.68);
 }
 p.box(iron,w*.441,h/2,0,.19,h,d+.51);
 if(gable){
  // Close the daylight under the paired sheet-metal roof panels.
  for(const s of [-1,1])p.box(paint,0,h-.5,s*d*.25,w,1.95,d*.51,0,s*.19);
  p.box(0x497777,0,h+.59+d*.048,0,w+1,.31,.5);
 }else if(i%3!==1){
  p.box(trim,-w*.23,h+1,-d*.18,w*.32,1.86,d*.37);
  p.pole(0x99aead,-w*.22,h+3,-d*.18,1.94,2.18);
 }
 p.box([0x9d4935,0x207273,0x457790][i%3],0,3.18,0,w+.79,.28,d+2.18);
}
