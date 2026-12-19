import type {Kit} from './kit';

const navy=0x122c49,sea=0x067d8c,white=0xfff6de,coral=0xeb3b22,amber=0xffbb30;

// A pair of ocean-going jigging boats in the outer channels. As at
// White Sail, twin gantries straddle a red-browed house and rows of lamps.
// At this distance the chine, bulwarks and booms matter more than fittings.
function jigger(k:Kit,paint:number){
 const stripe=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>
  k.shape(5,c,x,y,z,w,h,d);
 k.box(navy,0,1,-4,14,6,57);
 k.box(paint,0,4,-4,14.4,3.6,58);
 k.box(white,0,6.3,-4,14.6,2.3,58.1);
 k.box(coral,0,7.56,-4,14.9,.54,58.4);
 for(let i=0;i<6;i++)k.box(paint,0,2.33+.23*i,25+2*i,12.5-1.99*i,8+.81*i,2.21);
 for(const t of [-1,1]){
  // Rising bow and the broken white edge of the wake.
  for(const [c,y,h] of [[paint,2,6],[white,6,2.42],[coral,7.65,.56]]){
   k.beam(c,k.at(t*6.65,y,24),k.at(0,y+4.5,38),h,2.05);
  }
  k.beam(white,k.at(t*5,1.45,30),k.at(t*9,.38,16),1.1);
  for(let j=0;j<5;j++)k.box(0xb8d1cc,t*(10+j*2.35),.22,7-13*j,.68,.45,11,-.18*t);
  for(const [a,b] of [[-31,-14],[5,28]]){
   const x=8.63*t;
   k.box(navy,x,14,(a+b)/2,.51,.62,b-a);
   for(const z of [a,b]){
    k.beam(white,k.at(t*5,7.4,z),k.at(x,14,z),.394);
    k.beam(navy,k.at(0,29,-10),k.at(x,14,z),.22);
   }
   for(let z=a+1;z<b;z+=2.47){
    k.box(sea,x,13.51,z,1,.94,.95);
    stripe(0xffe495,x,12.28,z,1.29,1.86,1.45);
   }
  }
  for(let i=0;i<8;i++)k.box(i%3?amber:coral,7.34*t,6.58,i*3.12-28,.89,2.48,1.51);
 }
 k.box(white,0,10.54,-5,12,6,18.5);
 k.box(paint,0,11.9,-5,12.18,.97,18.66);
 k.box(navy,0,13.91,-5,13,.79,19.8);
 k.box(white,0,16.79,-4,10.5,5.12,14.3);
 k.box(navy,0,17.54,-4,10.85,2.84,14.71);
 for(let j=-2;j<=2;j++)k.box(white,0,17.56,-4+j*3.21,11,3,.39);
 for(const t of [-1,1])for(const z of [-8.85,-5.57,-2.43,.85])stripe(0xffc977,t*5.45,17.6,z,.18,1.83,2.14);
 k.box(white,0,19.46,-4,13,.73,17);
 stripe(coral,0,20.22,-4,13.2,.94,17.53);
 for(const t of [-1,1]){
  k.box(navy,t*4.74,17,-12.88,1.24,8.5,1.52);
  k.box(coral,t*4.74,21.29,-12.88,1.41,1.71,1.71);
  k.beam(white,k.at(t*3.9,20,-8.4),k.at(0,31,-10),.53);
 }
 k.box(white,0,22,.06,1.88,3,1.77);
 k.box(white,0,23.44,.06,3,.62,5.72);
 k.box(navy,0,27,-10,.61,16,.59);
 k.box(white,0,28,-10,12.4,.512,1.03);
 k.beam(navy,k.at(0,31,-10),k.at(0,20.54,26),.23);
 k.beam(white,k.at(0,8,20),k.at(0,21,26),.48);
 k.beam(navy,k.at(0,31,-10),k.at(0,8,-32),.23);
 stripe(0xffc363,0,35,-10,.97,1,.97);
 // Folded vermilion big-catch banner, gold sun and turquoise wave.
 const flag=k.child(0,32.35,-10,.46);
 for(let j=0;j<3;j++){
  const f=flag.child(j===1?.72:0,0,-1.75-3.5*j,j===0?.39:j===1?0:-.39);
  f.shape(5,coral,0,0,0,.13,4.33,3.8);
  f.box(sea,0,-1.51,0,.19,1.02,3.81);
  if(j===0)f.shape(5,amber,0,.43,0,.24,2.05,2.04);
 }
}

// The 52 m bridge deck masks hulls close to the rails. Keep these out
// beyond the cycleway sightline, away from the liner and both marinas.
export const returningBoats=[
 {x:-699,z:-1875,yaw:2.37,size:1.28,draw:(k:Kit)=>jigger(k,sea)},
 {x:-707,z:-3190,yaw:-2.43,size:1.19,draw:(k:Kit)=>jigger(k,0x234b89)},
];
