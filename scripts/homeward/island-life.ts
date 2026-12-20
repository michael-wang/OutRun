import {islandHomes} from '../../src/homeward/network';
import {Kit,onRoad} from '../../src/homeward/kit';
import {pale,iron} from '../../src/homeward/places';
import {land,tideline} from './land';
import {link} from './links';

// Surveyed additions use the existing art tiles. No random draws from the
// shared sequence: the street market, crowds and planting retain their seeds.
const blue=0x196a73,wood=0x865538,honey=0xf0ab42,brick=0xb34731,slate=0x504e51;
function site(k:Kit,s:number,d:number,yaw=0){
 const a=onRoad(k,s,d,0,yaw);
 a.p.y=tideline(a.p.x,-a.p.z,land(a.p.x,-a.p.z));
 return a;
}
function scrub(p:Kit,r:number){
 p.shape(6,0x596737,0,.24*r,0,2.4*r,1.35*r,1.7*r,.54,.13,-.16);
 p.shape(6,0x8b963f,.58*r,.55*r,.34*r,1.62*r,r,r,.18,-.1,-.24);
}
function windbreak(k:Kit,s:number,d:number,n:number){
 for(let i=0;i<n;i++){
  const t=site(k,s+6.1*i,d+Math.sin(i*4)*2);
  const h=7.8+Math.cos(i*2.6+s)*2.2;
  t.beam(0x594839,t.at(0,-1,0),t.at(-.26*h,h*.87,.6),.45);
  // Share the mountain needle fans and their lower-detail silhouette.
  t.shape(3,0x426339,-.17*h,.62*h,.32,h*.72,h*1.07,h*.69,i*.57,.04,.25);
  t.shape(2,0x628041,0,.74,0,4.9,2.37,3.81,i*.14);
 }
}
function village(k:Kit){
 // Leave both cross streets clear. The trees frame the gap to the shrine.
 windbreak(k,17563,-23,11);windbreak(k,17688,-31,8);
 windbreak(k,17888,-29,6);windbreak(k,17972,-26,4);
 const c=site(k,17824,-45,-1.19).child(0,.53,0);
 // On the skewed apron the downstream corner meets the footpath. Stop the
 // balustrade short there and turn back toward the wing, not into the lane.
 for(const side of [-1,1]){
  const end=side<0?28:16;
  const wall=c.child(4*side,0,25.64);
  for(const x of [0,end-4]){
   const p=wall.child(x*side,0,0);
   p.box(0xdacaae,0,.83,0,.91,1.9,.93);
   p.box(blue,0,1.79,0,1.08,.24,1.06);
   p.orb(honey,0,2.13,0,.62,.62);
  }
  const mid=(end-4)*.5;
  wall.box(0xc39874,mid*side,.28,0,end-4,.64,.56);
  wall.box(0xf5dfaa,mid*side,1.33,0,end-4,.24,.52);
  for(let i=1;i<end-4;i++){
   wall.box(i%3?brick:blue,i*side,.94,0,.28,.94,.31,0,0,i%2?.49:-.49);
  }
  // Bronze incense burners set back from the two gate openings.
  const urn=c.child(side*12.75,0,22.3);
  for(const t of [-1,1]){
   urn.box(slate,t*.61,.46,0,.26,.98,.36,0,0,.17*t);
   urn.beam(0xa58545,urn.at(t*.91,1.27,0),urn.at(t*1.47,2.1,0),.21);
  }
  urn.orb(0x596452,0,1.13,0,2.39,1.57);
  urn.pole(0xb99050,0,1.66,0,2.19,.18);
  for(let i=-2;i<=2;i++)urn.box(0xb96c37,i*.22,2,0,.046,.94,.046,0,0,-i*.15);
  const facade=c.child(side*22,-.03,1,.18*side);
  for(const x of [-2.64,0,2.64]){
   facade.box(0xffdba0,x,2.55,8.52,2.39,3.35,.21);
   facade.box(0x413548,x,2.55,8.66,1.97,2.92,.11);
   for(const t of [-1,1])facade.box(brick,x+t*.39,2.55,8.77,.15,2.95,.1);
  }
 }
 // A covered, open-sided offering table on the approach side of the court.
 const a=c.child(-21,.01,20.4);
 for(const t of [-1,1]){
  for(const z of [-2,2])a.box(wood,t*4,1.6,z,.19,3.2,.19);
  a.box(0x167a78,0,3.74,1.38*t,9.89,.29,3.09,0,t*.36);
  a.box(honey,0,3.06,2.75*t,10,.21,.18);
 }
 a.box(brick,0,.6,.92,7.4,1.16,1.5);
 for(let j=-3;j<=3;j++){
  a.pole(pale,j,1.25,1,.86,.19);
  a.shape(6,j%2?honey:0xe57942,j,1.55,1,.91,.78,.88);
 }
 // Plinths with clay coping along the bridge-side lane, flanking its mouth.
 for(const s of [17645,17683]){
  const p=site(k,s,-18);
  p.box(0x695e55,0,.47,0,1.4,1.95,19);
  p.box(0xb0784e,0,1.52,0,1.62,.24,19.25);
  for(const t of [-1,1]){
   const b=p.child(0,0,t*9);
   b.box(0xd2bda1,0,.87,0,1.83,2.74,1.83);
   b.box(brick,0,2.29,0,2.12,.24,2.12);
   b.box(blue,0,2.51,0,1.79,.2,1.79);
  }
 }
}

function ridge(k:Kit){
 // A service track across the hill, not an extra driveable road. Sample
 // every few metres to follow the cut rather than bridging the terrain.
 const track=[[18038,28],[18093,32],[18161,68],[18211,77],[18296,43],
  [18339,72],[18289,88],[18396,103],[18488,95],[18544,128],[18580,151]];
 let a=site(k,track[0][0],track[0][1]).p;
 a.y+=.22;
 for(let i=1;i<track.length;i++){
  const [s,d]=track[i-1],[end,to]=track[i],n=Math.ceil(Math.hypot(end-s,to-d)/6);
  for(let j=1;j<=n;j++){
   const u=s+(end-s)*j/n,v=d+(to-d)*j/n;
   const b=site(k,u,v).p;b.y+=.22;
   const section=link(k,a,b,4.6,0xc9b287,1.38);
   if(i>1){
    const edge=section.child(end>s?-2.13:2.13,0,0);
    edge.box(0x75675b,0,-.68,0,.75,1.76,a.distanceTo(b)+.55,0,Math.asin((b.y-a.y)/a.distanceTo(b)));
    if(j%2===0){
     edge.box(pale,0,.65,0,.36,1.25,.39);
     edge.box(0x426b72,0,1.03,0,.39,.27,.42);
    }
   }
   a=b;
  }
 }
 for(const [s,d] of [[18227,135],[18580,151],[18817,132],[19146,137],[19546,-114]]){
  const p=site(k,s,d,s===18817?-.45:-.98);
  p.pole(0x908778,0,-2.63,0,15,6.5);
  p.pole(0xd6cdb5,0,.72,0,10,.46);
  p.box(blue,0,2.64,2.47,2.36,3.43,.4);
  p.box(pale,0,4.55,2.83,3.07,.21,1.61);
  for(const t of [-1,1])p.box(honey,2.62*t,1.52,2,.24,1.64,.25);
 }
 // Switchgear and a striped windsock at the two lower service landings.
 for(const [s,d] of [[18086,23],[18295,33]]){
  const p=site(k,s,d,1.13);
  p.box(0x918473,0,-2.14,0,16,5.62,10);
  p.box(0xe4d2ad,-1,2.81,-1,10,4.62,6);
  p.box(blue,-1,5.21,-1,11,.51,7,0,-.08);
  for(const x of [-4,-1,2]){
   p.box(iron,x,2.42,2.05,2.67,3.51,.24);
   for(let j=0;j<4;j++)p.box(0x31424c,x,3.03+.24*j,2.21,2.14,.13,.11);
  }
  p.pole(iron,6,5.38,2,.19,10);
  for(let j=0;j<6;j++){
   const w=1.3-.12*j;
   p.box(j%2?pale:0xe37432,5.43-.92*j,10-.18*j,2,.98,w,w,0,0,.19);
  }
 }
 for(const [s,d] of [[18067,46],[18117,22],[18202,32],[18232,49],[18314,29],[18395,43],[18447,32],[18632,29],[18652,-26],[18804,-33]]){
  for(let i=0;i<6;i++)scrub(site(k,s+i*3.3,d+Math.sin(i*8)*3),1.55+.82*Math.cos(s+i));
 }
}

function lookouts(k:Kit){
 for(const s of [19193,19594,20044]){
  const a=site(k,s,26,.07);
  for(const side of [-1,1]){
   // Tie the stairs to a gravel landing on the existing verge.
   const foot=a.at(-12.9,0,6+side*2.38);
   foot.y=land(foot.x,-foot.z)+.04;
   const top=a.at(-7.94,2.21,6+side*2.38);
   for(const u of [0,.5,1]){
    const p=foot.clone().lerp(top,u);
    a.beam(blue,p.clone().setY(p.y-.29),p.clone().setY(p.y+1.08),.18);
   }
   a.beam(0xf5d392,foot.clone().setY(foot.y+1.04),top.clone().setY(top.y+1.04),.16);
   a.box(0xe4bc82,side*7.81,1.89,0,.49,.42,36.99);
   for(const z of [1,11]){
    a.beam(0xcb7950,a.at(side*5,4.89,z),a.at(side*2.89,6.58,z),.26);
    a.box(0xf3cc85,side*5,6.43,z,.72,.29,.72);
   }
   for(const z of [-14,-6,14])a.beam(wood,a.at(side*7.7,-.64,z),a.at(side*7.7,1.67,z+3.53),.35);
  }
  // Seaward binoculars, with the gap to the stairs kept open.
  for(const z of [-12,-5,14]){
   const scope=a.child(5.9,2.21,z,.29);
   scope.pole(iron,0,.76,0,.26,1.6);
   scope.box(pale,.1,1.58,0,1.07,.56,.71,0,0,.18);
   scope.box(blue,.62,1.68,0,.15,.53,.64);
  }
  a.box(blue,0,6.48,12.46,4.91,.97,.38);
  for(let j=-2;j<=2;j++)a.box(0xf7d690,j*.86,6.53,12.68,.68,.21,.082,0,0,Math.sin(j*2.7)*.46);
 }
 // Staggered joints show the tilt of the basalt beds. Keep the coastal
 // shoulder and the outside of the hairpins unoccupied.
 for(const [s,d] of [[19445,-25],[19624,-33],[19742,-23],[19840,-32],[19990,-27],[20206,-29]]){
  for(let j=-4;j<=4;j++){
   const at=s+j*6.7;
   if(islandHomes.some(([home])=>Math.abs(at-home)<14))continue;
   const p=site(k,at,d+Math.cos(j*2)*1.52,-.16);
   const h=3.4+Math.cos(j*.74)*1.85;
   for(let i=0;i<3;i++)p.shape(2,0x716d5b,
    -i*1.4,i*.34*h-1,0,7.81,h*.91,10.7,.19,.22,-.2);
  }
 }
}

function reef(k:Kit){
 // Broken shelves on the seaward side of the road. Follow the same feet
 // as seaGate and the two stacks seen after the bend.
 for(const [x,z,r] of [[-2536,-3367,39],[-2415,-3442,28],[-2891,-2959,41],[-2825,-2943,31]]){
  for(let j=0;j<12;j++){
   const u=j*.27-.53,d=r+4*Math.sin(j*3.15+x);
   const a=k.child(x+Math.cos(u)*d,0,z+Math.sin(u)*d,u);
   a.shape(6,0x494652,0,0,0,18,8+Math.cos(j)*4,24,.18,-.11,.09);
   if(j%3!==1)a.shape(2,0x72655a,-4,4.1,0,16,9.4,21,.21,-.13,.14);
   a.shape(6,0x454047,8,0,3,11,2.9,13,.12,.06,.11);
  }
 }
}

function ring(p:Kit,x:number,y:number,z:number,r:number){
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6;
  p.box(i%3?0xef672a:pale,x+r*Math.cos(angle),y+r*Math.sin(angle),z,r*.39,r*.55,r*.32,0,0,angle);
 }
}
function beach(k:Kit){
 // The two public paths end in timber walks. Individual landings meet
 // the canopies on their road-facing side without covering the kite guys.
 for(const [start,end,d] of [[20434,20473,-20],[20926,20962,-21]]){
  let a=site(k,start,-30).p;a.y+=.13;
  for(let i=1;i<=9;i++){
   const b=site(k,start+(end-start)*i/9,-30+(d+30)*Math.min(1,i/3)).p;b.y+=.16;
   const floor=link(k,a,b,3.38,i%2?0xbc9164:0xb28455,.52);
   for(const t of [-1,1]){
    floor.box(wood,t*1.54,.32,0,.21,1.32,.21);
    floor.box(pale,t*1.54,.89,0,.23,.14,.23);
   }
   a=b;
  }
 }
 for(const [s,d,col] of [[20497,-24,0x31a8ac],[20728,-27,0xeca447]]){
  // Stepped lookout with a cantilevered shade, rescue tube and signal vane.
  const p=site(k,s,d,-1.11);
  for(const t of [-1,1])for(const z of [-1.52,1.52]){
   p.box(wood,t*2.11,1.1,z,.29,5,.29);
   p.beam(wood,p.at(t*2.11,.18,z),p.at(-t*2.11,2.87,z),.21);
  }
  p.box(pale,0,3.12,0,6,.53,5);
  p.box(col,0,4.19,-.43,4.91,1.78,3.36);
  p.box(0x204957,0,5.79,-.43,4.7,1.58,3.1);
  for(const x of [-2.33,0,2.33])p.box(pale,x,5.77,1.17,.16,1.74,.16);
  p.box(pale,0,6.68,-.22,6.62,.33,5.14,0,-.13);
  p.box(col,0,6.89,-.24,6.73,.13,5.22,0,-.13);
  p.box(iron,2.41,7.49,-1,.12,5,.12);
  p.box(honey,1.43,9.22,-1,1.91,1.29,.13,0,0,.13);
  ring(p,-1.23,4.27,1.38,.64);
  for(let j=0;j<10;j++)p.box(wood,-3.16-j*.43,3.12-j*.34,1,.52,.32,1.91);
  for(const z of [.17,1.83])p.beam(pale,p.at(-3,4.18,z),p.at(-7,.99,z),.119);
  for(const z of [.17,1.83])for(let j=0;j<4;j++)p.box(wood,-3.1-j*1.26,3.56-j*1.01,z,.15,1.21,.16);
 }
 // Upright boards and rolled sails in two racks, low against the sand.
 for(const s of [20408,20578,20869]){
  const p=site(k,s,-22,-1.09);
  for(const t of [-1,1])p.box(wood,t*4,.93,0,.22,2.74,.24);
  for(const y of [.44,1.79])p.box(wood,0,y,0,8.36,.23,.24);
  for(let j=-2;j<=2;j++){
   const a=p.child(j*1.49,0,.24,.04*j),col=[pale,0xf78b42,blue,honey,0x109baf][j+2];
   a.orb(col,0,1.98,0,1.21,4.55-.18*j,.34);
   a.box(j%2?blue:pale,0,2.52,.17,1.08,.51,.09,0,0,.38);
  }
 }
}

function harbour(k:Kit){
 // Low fish auction sheds. The repeated gable ends face the road behind
 // the open market; warm counter windows, shaded upper galleries.
 for(const [s,bays] of [[21151,3],[21245,4],[21375,3],[21506,2]]){
  for(let j=0;j<bays;j++){
   const p=onRoad(k,s+16*j,-37,0,-Math.PI/2);
   const roof=j%2?0x29566c:0x26757a;
   p.box(0x937971,0,-2.34,2,15.98,4.62,20);
   if(s===21151)p.box(0xac9481,0,-1.71,17,16.02,2.76,10.2);
   p.box(0xe7b88c,0,3,0,15.94,13.25,14);
   if(!j){
    const end=p.child(-8,0,0,Math.PI/2);
    end.box(blue,0,1.28,0,14,2.62,.31);
    end.box(0x2e4651,0,3.41,.23,7.49,6.81,.25);
    end.box(roof,0,6.63,1.36,13.26,.4,3.65,0,.18);
    for(let x=-5;x<=5;x+=2){
     end.shape(7,x===1?0x4b8b96:0xffb962,x,8.35,.13,1.71,1.34,.24);
     end.box(0x4d7c82,x*.56,2.19,.51,.94,4.51,.24);
    }
    for(const t of [-1,1]){
     end.box(pale,6.59*t,4.61,.42,.37,9.31,.44);
     for(let j=0;j<3;j++)end.box(j%2?0x207481:0xc68839,4.76*t,.56+j*.92,1.63,2.39,.87,2.05);
    }
    end.sign('白燈魚市',0x155771,0,5.57,.6,8.98,1.92);
   }
   p.box(0x283748,0,3.11,7.01,14.97,6.55,.22);
   for(const side of [-1,1]){
    p.box(roof,4.13*side,11.31,0,9.14,.57,16.91,0,0,-.384*side);
    p.box(pale,4.04*side,11.02,8.37,8.92,.38,.38,0,0,-.384*side);
    p.shape(4,0xe7b88c,0,9.54,7,7.88,3.17,.1,side>0?0:Math.PI);
    p.box(roof,side*7.62,4.61,7.53,.38,10.2,.71);
   }
   p.box(blue,0,6.4,8.01,16.12,.42,4.47,0,.17);
   p.shape(7,0xffbd6a,0,5.68,9.18,14.71,.21,.26);
   p.box(0x334053,0,8.21,7.26,14.52,2.26,.27);
   for(let x=-6;x<=6;x+=3){
    p.shape(7,(x+j)%3?0xffbb67:0x407d8b,x,8.22,7.44,2.36,1.61,.105);
    p.box(blue,x,2.71,9.61,.29,5.86,.35);
    if((j+x)%3)p.shape(7,0xffc084,x,3.28,7.19,2.45,2.46,.12);
   }
   p.pole(blue,0,11,8,.24,3.42);
   p.box(0x183b54,0,10.21,8.36,14,.34,.4);
   for(let i=0;i<3;i++){
    p.box(i===2?0xc6a474:0x43808a,i*1.44-5,.49,8.38,1.38,.87,1.49);
    p.box(0xe1c6a7,i*1.44-5,.95,8.38,1.43,.12,1.52);
   }
  }
 }
 // Open freight davits across the berths, with their cable and hook on
 // the water side. No bright source between the road and the lighthouse.
 for(const s of [21249,21332,21457,21627]){
  const p=onRoad(k,s,31);
  p.box(iron,0,-.12,0,5.85,1.12,7.13);
  p.box(0x1a4c5d,0,5.53,0,1.21,11.03,1.22);
  p.box(honey,3.62,10.63,0,14.9,1.07,1.36);
  p.box(blue,-2.23,9,0,3.3,2.29,2.63);
  p.shape(7,0xffce84,-2.22,9.17,1.35,2.84,.96,.12);
  p.beam(0xb4793d,p.at(0,5,0),p.at(7.12,10.35,0),.52);
  p.box(iron,10.24,7.54,0,.12,5.93,.12);
  p.box(honey,10.24,4.53,0,.64,.76,.54);
  for(const z of [-2.61,2.61]){
   p.pole(iron,1.44,.93,z,.75,1.1);
   p.pole(pale,1.44,1.57,z,1.01,.24);
  }
 }
 for(const side of [-1,1])for(const s of [21213,21273,21381,21465,21549,21633]){
  const p=onRoad(k,s,side*12.89,0,side*Math.PI/2);
  // Bunting strung along the crowd fence. The warm/cool cadence picks
  // up the original string lights above without adding any light sources.
  for(const t of [-1,1])p.box(wood,t*3.5,1.86,0,.127,3.79,.12);
  for(let j=-3;j<=3;j++){
   const y=3.19+.041*j*j;
   p.box(pale,j,y,0,1.09,.067,.081,0,0,j*.082);
   p.shape(4,j%2?0xfabc54:0x28bcc0,j-.41,y,0,.86,.82,.14,0,Math.PI);
  }
  if(side>0)ring(p,0,.65,.18,.52);
 }
}
export function islandLife(k:Kit){
 village(k);ridge(k);reef(k);lookouts(k);beach(k);harbour(k);
}
