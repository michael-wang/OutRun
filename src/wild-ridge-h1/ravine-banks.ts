import * as T from 'three';
import {gallery,point,rim,sample} from './route';
import {cut,riverX,type Land} from './land';
import {plot} from './plots';
import {riverBed,streamAxis} from './ford';
import {wallPoint} from './relief';
import {seed,type Grove} from './ravine-grove';
import {Faces,Props} from './mesh';
import type {CliffLight} from './cliff-light';

const {sin,cos,abs,max,min}=Math;
const V=T.Vector3;

// The back of the gutter is a collecting shelf below the seams. A lifted
// curb and short covers leave a channel for water at the foot of the cut.
function channels(scene:T.Scene,art:CliffLight){
 const ditch=new Faces(),cover=new Props();
 const rows=[[.21,.04],[.38,.08],[.5,-.032],[.96,-.078],[1.13,.07],[1.45,.12],[1.89,.24],[3.8,-.68]];
 const tone=[0xa5a293,0x514e47,0x34515a,0x575857,0x9a9b90,0x776d5f,0x515047];
 for(let s=1540;s<4030;s+=2){
  const edge=(at:number,j:number)=>point(at,rim(at,1)+rows[j][0],rows[j][1]);
  for(let j=0;j<tone.length;j++){
   const d=.71+.08*sin(s*.113)+.07*cos(s*.34+j);
   ditch.quad(edge(s,j),edge(s,j+1),edge(s+2,j),edge(s+2,j+1),tone[j],d,d*.92);
  }
  if(s%24===0)for(let i=0;i<11;i++){
   const at=s+.138*i;
   cover.put(point(at,rim(at,1)+.77,.086),.91,.062,.063,0x3c4241,sample(at).h);
  }
  if(s%420===0){ditch.flush(scene,art.concrete);cover.flush(scene);}
 }
 ditch.flush(scene,art.concrete);cover.flush(scene);
}

export function cliffGarden(scene:T.Scene,land:Land,art:CliffLight,g:Grove){
 channels(scene,art);
 for(let s=1540;s<3500;s+=3){
  const galleryRoof=s>=gallery[0]-1&&s<=gallery[1];
  const {h}=sample(s);
  if(galleryRoof){
   const d=rim(s,1);
   // Plant pockets only on the roof apron, with intermittent grass trailing
   // over the lip. No hanging objects inside the covered driving clearance.
   for(const dx of [-d-3,-d*.33,d*.65]){
    const u=seed(s+dx);
    if(u<.35)continue;
    g.scrub(point(s,dx,8.76),.58+1.67*u,s);
    if(dx< -d)g.reed(point(s,dx,8.8),.95,s);
   }
  }
  if(cut(s)<.31)continue;
  for(const j of [3,5,7,10,11,12,13]){
   if(galleryRoof&&j<10)continue;
   const k=s*1.19+8.37*j,stone=wallPoint(land,s,j,true,true);
   const pocket=sin(s*.038-j*.88)+.83*cos(s*.126+j*1.71)+.27*sin(s*.315+.5*j);
   const lip=stone.y-sample(s).y;
   if(lip<2.8||pocket<-.47)continue;
   const large=j>9&&lip>19,span=large?3.1+2.41*seed(k):.77+.61*seed(k);
   const overhang=s>2740&&s<3050;
   if(overhang&&j>5&&lip<22)continue;
   const size=overhang?min(span,1.19):span;
   const w=large?.82:.49;
   g.ledge(stone,w*size,.65*size,1.68*size,h+.184*sin(k),-.21+.27*seed(k+11));
   if(pocket>.12){
    const plant=stone.clone();plant.y+=.17*size;
    plant.x-=cos(h)*size*.41;plant.z-=sin(h)*size*.41;
    const height=(large?2.7:1.12)*(.51+.64*seed(k-13));
    g.scrub(plant,height*1.45,k);
    if(j<8){
     g.fern(plant,.5+.37*seed(k),k+2);
     if(pocket>.72){
      const down=plant.clone();down.y-=.88;
      g.scrub(down,1.14,k+.44);
     }
    }else if(pocket>.91&&large&&!overhang){
     g.crown(plant,2.45+2.1*seed(k-5),k);
    }
   }
  }
  if(s%216===0)g.flush();
 }
 g.flush();
 // The window to the river is on the left of the descent. Stagger trees
 // in groups on the other side and taper to shrubs before the bridge head.
 for(let s=3435;s<4196;s+=3){
  const wave=sin(s*.037)+.61*sin(s*.115)+.56*cos(.083*s);
  for(const d of [16,27,38,53]){
   const k=s+d*21;
   if(wave+seed(k)<.23||s>4105&&d<20||d<20&&s>3775&&s<4035)continue;
   const v=plot(land,s,1,d+2*cos(k));
   const h=d<20?6.4+2.8*seed(k+123):6.6+5.7*seed(k+123)+d*.14;
   if(!land.clear(v,1.36*h))continue;
   g.tree(v,h,k);
   if(d<23)g.scrub(v,3.1+seed(k)*2.71,k);
  }
  if(s<4125&&wave>-.68&&(s<3810||s>4010)){
   const p=plot(land,s,1,5.68);
   g.ledge(p,2.21,1.4+seed(s)*2.45,3.8,sample(s).h,.32*sin(s));
   g.fern(plot(land,s-1,1,4.58),1.36+seed(s)*.48,s);
   g.scrub(plot(land,s,1,6.61),3.4+1.46*seed(s+9),s);
  }
  // Keep the immediate inside of the turn bare. Clothe the higher slope
  // behind the braking boards, following the ground at each root.
  if(s<4090)for(const d of [14,25,41]){
   const k=s*1.33+d,m=seed(k);
   if(m<.16||d===14&&(s>3780&&s<4010))continue;
   const v=plot(land,s,1,d+2.5*cos(k));
   if(d>20&&!land.clear(v,9))continue;
   if(m>.7&&d>20)g.crown(v,3.8+2.9*seed(k-1),k);
   else g.scrub(v,2.1+2.86*m,k);
   if(s%6===0&&m<.52)g.ledge(v,3,1.5+3*m,4.1,k,.3*sin(k));
  }
  if(s%255===0)g.flush();
 }
 g.flush();
}

// The waterside trees yield to open cedar trunks as the road climbs.
// The left-hand cascade and the outside bend signs keep their own gaps.
function cedarMouth(land:Land,g:Grove){
 for(let s=4800;s<5030;s+=3){
  for(const side of [-1,1]){
   if(side<0&&s<4890)continue;
   for(const d of [9,17,32,47]){
    const k=s+31.9*d+side*7.8;
    if(seed(k)<.21||s>4990&&d<20)continue;
    const x=side*(rim(s,side)+d+2*cos(k));
    const {v,shore}=riverBed(land,Math.min(4976,s),x);
    if(s<4976&&shore<(side<0?17:5))continue;
    const base=s>=4976?plot(land,s,side,d):v;
    if(d>24&&!land.clear(base,12))continue;
    if(d>24&&s<4980&&seed(k+8)>.45)g.tree(base,5+6*seed(k+12),k);
    if(d>12&&s%2===0&&seed(k+9)>.46){
     g.ledge(base,2.2+2*seed(k-2),3+3*seed(k),4.8,k,.43*cos(k));
    }
    g.scrub(base,1.8+d*.062+seed(k)*1.65,k);
    if(d<12&&s<4980)g.fern(base,1.1+.9*seed(k-5),k);
   }
  }
 }
 g.flush();
}

// Keep the three pier stations, setting the whole ruin back from the
// sightline to the first gravel bend. Leave the landing between the
// parapets open for a future walk-up scene.
export function oldCrossing(scene:T.Scene,land:Land,g:Grove,concrete:T.Material){
 const f=new Faces(),bars=new Props(),h=.875;
 const iron=0x73452e,cap=0xaea48b;
 for(const [s,head,tail] of [[4154,-8,12],[4184,-5,6],[4214,-11,13]]){
  const c=point(s,-35-(s-4154)*.54,5);
  const at=(x:number,y:number,z:number)=>new V(c.x+x*cos(h)+z*sin(h),c.y+y,c.z+x*sin(h)-z*cos(h));
  const base=land.at(c.x,c.z)-c.y-2;
  // A formwork joint and rain scars continue around the corners.
  function block(x:number,y:number,z:number,w:number,height:number,l:number,tint:number){
   const ring=(dy:number)=>[at(x-w,y+dy,z-l),at(x+w,y+dy,z-l),at(x+w,y+dy,z+l),at(x-w,y+dy,z+l)];
   const a=ring(0),b=ring(height);
   f.quad(b[0],b[1],b[3],b[2],tint,1.18);
   f.quad(a[0],a[1],a[3],a[2],tint,.3);
   for(let i=0;i<4;i++){
    const j=(i+1)%4,shade=[.69,1.02,.85,.52][i];
    f.quad(a[i],a[j],b[i],b[j],tint,shade*.68,shade);
   }
  }
  block(0,base,0,2.1,-2.56-base,1.33,0x81796a);
  block(0,-2.78,0,3.36,.65,1.46,0x685e50);
  block(0,-2.13,0,4.19,.58,1.66,cap);
  for(const x of [-3,-1,1,3]){
   block(x,-1.55,0,.51,.32,.65,0x393732);
   block(x,-1.23,(head+tail)/2,.37,.96,(tail-head)/2,0x817d68);
  }
  // Shattered lip, exposed narrow bars and an old drainage pipe.
  for(let i=0;i<18;i++){
   const x=i*.5-4.25,a=head+.76*seed(s+i),b=tail-.58*seed(s+5*i);
   block(x,-.32,(a+b)/2,.25,.74,(b-a)/2,0xaaa18c);
   if(i%3===1){
    const t=at(x,.19,a-.52);
    bars.beam(at(x,.13,a+.16),t,.049,iron);
    bars.beam(t,at(x+.14,.48*seed(i),a-.91),.044,iron);
   }
  }
  for(const side of [-1,1]){
   const x=side*4.17;
   bars.beam(at(x,-.62,head+1),at(x,-.62,tail-1),.28,0x60402d);
   for(let z=head+1;z<tail-1;z+=2){
    const k=s+z*1.2+side*24;
    block(x,.42,z+.86,.28,.28,.98,0xbdb7a4);
    if(seed(k)>.27){
     block(x,.68,z,.18,.83,.21,cap);
     if(z<tail-3&&seed(k+2.4)>.27){
      block(x,1.32,z+1,.18,.22,1.01,0xafa58e);
      bars.beam(at(x,.99,z),at(x,.99,z+2),.11,iron);
     }
    }
    if(seed(k+8)<.61){
     g.fern(at(x*.88,.44,z),1.16,k);
     g.scrub(at(x,.44,z),1.73,k);
     for(let j=0;j<3;j++)g.scrub(at(x*1.09,.05-.52*j,z+.15*j),1.18-.16*j,k+j);
    }
   }
  }
  for(let i=0;i<18;i++){
   const v=at(5*sin(i*2.4),0,5*cos(i*2.4));
   v.y=land.at(v.x,v.z)-.14;
   g.ledge(v,1.74,1+seed(i)*1.71,1.87,i,.35*sin(i));
   g.scrub(v,2.38+1.96*seed(s+i),i);
  }
 }
 f.flush(scene,concrete);bars.flush(scene);g.flush();
}

// Outlying islands have a low crown limit, preserving the view from the
// descent across both crossings. High trees grow behind the fast water.
export function valleyTrees(land:Land,g:Grove){
 for(let x=1440;x<2900;x+=10){
  if(x%260===0)g.flush();
  for(let z=1680;z<2440;z+=10){
   const k=x*.355+z*1.63,u=x+5*sin(k),v=z+5*cos(13*k);
   const y=land.at(u,v),base=new V(u,y-.46,v);
   const wet=abs(u-riverX(v))<53;
   if(wet||!land.clear(base,65))continue;
   const cluster=sin(u*.026+v*.032)+.68*cos(.043*v+.009*u)+.54*sin(.061*u-.053*v);
   if(cluster+.69*seed(k)<.37)continue;
   const open=v<2040&&u<2360;
   const h=open?min((602-y)*.65,3.3+4*seed(k)):8+12*seed(k);
   if(h<2.8)continue;
   if(y>682&&seed(k-17)>.63)g.pine(base,1.4*h,k);
   else g.tree(base,h,k);
  }
 }
 g.flush();
}

export function sculptBanks(land:Land,g:Grove,wake:(s:number,x:number,r:number)=>void){
 cedarMouth(land,g);
 for(let s=4205;s<4976;s++){
  if(s%156===0)g.flush();
  for(const side of [-1,1]){
   const lip=rim(s,side),k=s+17.32*side;
   const bed=(d:number)=>riverBed(land,s,side*(lip+d));
   const shoal=sin(s*.051+side*2.7)+.49*sin(s*.126-side);
   const stair=side>0&&s>4395&&s<4486;
   const board=side>0&&s>4488&&s<4618||side<0&&(s>4765&&s<4875||s>4270&&s<4350);
   // Ragged pockets of water-worn stone, not a constant width border.
   for(let j=0;j<5;j++){
    const t=k+j*91.36,u=seed(t),d=1.08+j*3.36+1.98*seed(t-3);
    if(j>0&&u<.27||j===0&&shoal<-.54&&u<.72)continue;
    const {v,wet}=bed(d);
    const large=.86+.49*shoal;
    const size=min((.34+u*u*3.57)*large,d*.72)*(stair?.47:1)*(wet>.22?.52:1);
    const r=board?min(.82,size):size;
    v.y-=r*.063;
    g.cobble(v,r,t,wet>.23);
    if(wet>.23)wake(s,side*(lip+d),r);
    if(j<2&&!stair&&!board&&s%2===0&&wet<.2&&shoal>.66){
     g.reed(v,.52+.48*seed(t-8),t);
    }
   }
   if(s%3===0&&!stair&&!board){
    const {v,wet}=bed(13.1+8*seed(k+23));
    if(wet<.07&&shoal>.05){
     g.scrub(v,1.25+seed(k)*1.42,k);
     if(shoal>.56)g.fern(v,.76+seed(k+2),k);
    }
   }
   if(s%5===0&&side>0&&!stair){
    const v=point(s,43+29*seed(k));
    v.y=land.at(v.x,v.z)-.41;
    if(land.clear(v,21)&&shoal>-.45&&(!board||s<4512||s>4575)){
     g.tree(v,6.2+10*seed(k-9),k);
     g.scrub(v,3.4+5*seed(k),k);
    }
   }
  }
  if(s<4335&&s%3===0)for(let x=-141;x<-43;x+=4){
   const {v,shore}=riverBed(land,s,x);
   if(shore< -4||shore>12)continue;
   const r=(1.1+4.7*seed(s*3+x))*(shore<0?.36:1);
   g.cobble(v,r,x+s,shore<2);
   if(shore<1)wake(s,x,r);
  }
  if(s>4804&&s%2===0){
   const axis=streamAxis(s),k=s*.43;
   for(const side of [-1,1]){
    const x=axis+side*(14+8*seed(k+side));
    const room=-x-rim(s,-1);
    if(room<5)continue;
    const {v}=riverBed(land,s,x);
    const window=side>0&&s>=4848&&s<=4958;
    const width=min(room*.52,(2+4*seed(k-1))*(1+.62*T.MathUtils.smoothstep(s,4830,4960)))*(window?.38:1);
    g.ledge(v,width,width*(1.05+.73*seed(k)),width*1.22,k,.37*sin(k));
    if(s%4===0&&room>10){
     const q=v.clone();q.y+=.29*width;
     g.scrub(q,(3.2+2.7*seed(s))*(window?.42:1),k);
     if(s>4840&&!window)g.pine(v,10+16*seed(k+6),k);
    }
   }
   if(s>4836){
    const x=axis+9*cos(.42*s);
    if(x< -rim(s,-1)-6){
     const {v}=riverBed(land,s,x),r=2+6.2*seed(k+7);
     g.cobble(v,r,k,true);wake(s,x,r);
    }
   }
  }
 }
 g.flush();
}
