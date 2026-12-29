import {Color,MathUtils} from 'three';
import {Faces,rgb} from './mesh';
import {fordBed,point,type Shoulder} from './route';

const {sin,cos}=Math;
const {lerp,smoothstep:sm}=MathUtils;

// Packed edge, native surface, and the soil exposed through it. The same
// grass reads differently at dawn, on the windy bluff and in the tea fields.
const orchard=[0x91855c,0x83a34d,0xa19361];
const bluff=[0x89846c,0x697b46,0xa49678];
const tea=[0x867950,0x758d3d,0x967449];
const shale=[0x8d8d87,0xa8a297,0x69655b];
const shingle=[0x969181,0xb2a792,0x76796a];
const cut=[0x958572,0xa38968,0x777268];
const farm=[0x806e50,0x876e4d,0x607337];
const sand=[0xb1a28a,0xceba97,0x948f76];
function colours(b:Shoulder){
 switch(b.kind){
  case 'grass':return b.turn<1500?orchard:b.turn<9000?bluff:tea;
  case 'gravel':return b.turn<3000?shale:shingle;
  case 'soil':return b.turn<5000?cut:farm;
  case 'sand':return sand;
 }
}

// Use the existing road batch right across the post bases. Each cross
// section shares the exact paint, collision rim and retaining wall endpoints.
export function vergeBed(mesh:Faces,ribbon:number[]|undefined,b:Shoulder,s:number,
 line:number,rail:number,light:number,shelfTint:number){
 const [packed,body,earth]=colours(b);
 const lift=sin(s*.122+.8*cos(s*.054))+.48*sin(s*.38);
 const sweep=sm(sin(s*.086)+.44*cos(s*.31),-.75,1);
 const soil=new Color(),tint=new Color();
 const span=Math.abs(rail-line);
 const grass=b.kind==='grass';
 let first=0;
 // Worn tyre edge, uneven patches, uncut margin, rail and bank. The
 // shoulder ends at the rail. Only the existing bank beyond it slopes away.
 const rows=[0,.16+.07*lift,.48+.12*lift,.82-.07*lift,1,1+1.8/span];
 for(let j=0;j<rows.length;j++){
  const q=rows[j],outside=j===rows.length-1;
  const x=outside?rail+1.8*b.side:lerp(line,rail,q);
  const u=Math.min(1,q);
  // Soil spreads from the bank first. Continue into the ford without
  // briefly returning to blacktop just before the gravel bed.
  const enter=sm(s-b.start,0,26-16*u);
  const exit=b.end===fordBed[0]?1:sm(b.end-s,0,32-19*u);
  const cover=enter*exit;
  const patch=sm(sin(.21*s+5*q)+.71*cos(.095*s-4*q)+.32*sin(.63*s+q),-.38,1.64);
  soil.copy(rgb(packed)).lerp(rgb(body),sm(q,0,.34+.2*sweep));
  soil.lerp(rgb(earth),patch*(grass?.54:.37));
  // The uncut tea bank spreads over the outer part of the farm track.
  if(b.kind==='soil'&&b.turn>10000)soil.lerp(rgb(earth),sm(q,.54+.24*sweep,1.06)*.94);
  if(outside)soil.lerp(rgb(shelfTint),b.kind==='sand'?.28:.53);
  const shade=lerp(light,.83,sm(q,.68,1.34))*(1+.11*lift+.055*sweep-.17*patch);
  tint.copy(rgb(outside?shelfTint:0x606770)).multiplyScalar(outside?.83:light);
  tint.lerp(soil.multiplyScalar(shade),cover);
  // Encode turf without adding another attribute to every road vertex.
  ribbon?.push(x,s,-cover,(grass?-1:1)*Math.abs(rail));
  const n=mesh.vertex(point(s,x,outside?-.22:0),tint);
  if(!j)first=n;
 }
 return first;
}

// Small broken clumps on both sides of the rail tie the ground together
// in silhouette. Reuse the highway's culled colour mesh, including on mobile.
export function vergeClumps(f:Faces,b:Shoulder,s:number,rail:number){
 const grass=b.kind==='grass';
 const k=s*3.731;
 const patch=sin(.23*s)+.63*cos(.081*s)+.42*sin(k);
 if(patch<-.3||s-b.start<4||b.end-s<4)return;
 const [packed,body,earth]=colours(b);
 const meadow=grass||(b.kind==='soil'&&b.turn>10000&&patch>.33);
 for(let i=0;i<(meadow?6:3);i++){
  const a=k+2.42*i,at=s+1+.86*cos(a);
  const d=.56+.93*sin(a*2.31);
  const x=rail+b.side*d,y=-.22*Math.max(0,d)/1.8-.04;
  const size=(.16+.08*sin(a*1.37))*(1+.22*patch);
  if(meadow){
   for(let j=-1;j<=1;j++){
    const r=.08+.04*sin(a+j),h=size*(1.22+.48*cos(j*3+a));
    const tip=x+r*j+.07*sin(a);
    const n=f.vertex(point(at,x-r,y),earth,.42);
    f.vertex(point(at+.05,x+r,y),grass?body:earth,.62);
    f.vertex(point(at+.09,tip-.014,y+h),grass?body:earth,1.18);
    f.vertex(point(at+.09,tip+.014,y+h),grass?packed:0x92a34d,1.24);
    f.pair(n,n+1,n+2,n+3);
   }
  }else{
   const r=size*.8,h=size*(.45+.23*cos(a))+.033;
   const n=f.vertex(point(at-r,x-r,y),earth,.58);
   f.vertex(point(at-r,x+r,y),earth,.72);
   f.vertex(point(at,x-r*.44,y+h),packed,1.14);
   f.vertex(point(at,x+r*.67,y+h*.73),body,.91);
   f.vertex(point(at+r,x-r*.73,y),earth,.61);
   f.vertex(point(at+r,x+r,y),earth,.8);
   f.pair(n,n+1,n+2,n+3);f.pair(n+2,n+3,n+4,n+5);
  }
 }
}
