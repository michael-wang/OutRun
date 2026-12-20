import {access,rim,oldStreet,valley,islandHomes} from '../../src/homeward/network';
import type {Kit} from '../../src/homeward/kit';
import {point,sample,crossfall} from '../../src/homeward/route';
const {sin,cos,abs,hypot,max,min,exp,floor}=Math;
export const clamp=(t:number)=>min(1,max(0,t));
export function smooth(t:number){t=clamp(t);return t*t*(3-2*t)}
export function mix(a:number,b:number,t:number){return a+(b-a)*t}
let seed=1539;
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
// Sample the footprint, including each wall midpoint. A level pad retains
// the uphill cut and extends down to the downhill side even on a cross-slope.
export function footing(a:Kit,width:number,depth:number){
 const elevations=[];
 for(const i of [-.5,0,.5])for(const j of [-.5,0,.5]){
  const p=a.at(width*i,0,depth*j);
  elevations.push(land(p.x,-p.z));
 }
 const low=min(...elevations),high=max(...elevations);
 return {top:high+.23,drop:high-low};
}
function hash(a:number,b:number){
 let i=Math.imul(a,163741)^Math.imul(b,17981);i=Math.imul(i^(i>>>15),0x7feb352d);
 return ((i^(i>>>13))>>>0)/2147483648-1;
}
export function noise(x:number,y:number){
 const a=floor(x),b=floor(y),p=smooth(x-a),q=smooth(y-b);
 return mix(mix(hash(a,b),hash(a+1,b),p),mix(hash(a,b+1),hash(a+1,b+1),p),q);
}
export function line(nodes:number[][],n:number){
 for(let i=1;i<nodes.length;i++){
  const [a,b]=nodes[i-1],[c,d]=nodes[i];
  if(n<=c)return mix(b,d,clamp((n-a)/(c-a)));
 }
 return nodes.at(-1)![1];
}
// Local east/north survey, independent of the racing line.
const mainland=[[-2400,-1420],[-1040,-820],[-260,-180],[0,-122],[310,-111],[540,-72],
 [820,-43],[1100,78],[1360,96],[1680,43],[1960,36],[2170,61],[2380,32],
 [2710,58],[2910,39],[3190,-245],[3450,-312],[3680,-221],[3880,-104],[4100,-205],
 [4550,-530],[5000,-702],[5570,-1640],[5920,-1360],[6940,-1800],[8800,-3500]];
function ellipse(x:number,y:number,a:number,b:number,w:number,d:number,k=0){
 return (1-hypot((x-a)/w,(y-b-k*(x-a))/d))*min(w,d);
}
// Inlet, slipway and quay share a straight survey line with the fish market.
const quay=sample(3200);
function basin(x:number,n:number){
 const a=x-quay.x,b=n+quay.z;
 const u=a*cos(quay.h)-b*sin(quay.h),v=a*sin(quay.h)+b*cos(quay.h);
 return max(u+32,-v-118,v-392,-u-492);
}
// In the last straight's local frame, the quay turns out to the beacon at +128 m.
function marina(x:number,n:number){
 const dx=x+1222,dn=n-2182;
 const u=-.4695*dx-.8829*dn,v=.8829*dx-.4695*dn;
 return max(29-u,-v-314,v-166, u-403);
}
export function outerShore(x:number,n:number){
 const ne=noise(x/189,n/167)*15+noise(n/63,x/78)*8+noise(x/20,n/19)*3;
 const isle=max(ellipse(x,n,-1990,2780,1040,540,-.27),ellipse(x,n,-1325,2480,582,521,.09),
  ellipse(x,n,-2620,2890,305,460,-.2),ellipse(x,n,-1110,2200,218,195,-.23),
  ellipse(x,n,-3540,3570,240,198,.23),ellipse(x,n,-3050,2140,145,212),ellipse(x,n,-1980,1800,85,70));
 const margin=max(x-line(mainland,n),isle+noise(x/91,n/110)*41)+ne;
 if(x<-680&&n<2610)return min(margin,marina(x,n));
 return n>2460&&n<3550&&x<250?min(margin,basin(x,n)):margin;
}
export const riverAxis=[[-750,3610],[-100,3780],[120,3900],[522,4110],[951,4090],[1160,4240],
 [1290,4520],[1430,4920],[2020,5050],[2420,5400],[3060,5600],[3580,6210],[4500,6670],[5400,7900]];
export function creek(x:number){
 return line(riverAxis,x)+noise(x/140,8)*34+noise(x/44,2)*9;
}
export function waterLevel(x:number){return max(0,line([[-115,0],[150,.45],[600,6],[1250,24],[1830,37],[2340,60],[3190,115],[4650,243]],x))}
export function waterWidth(x:number){return 21+21*clamp(1-x/1200)+noise(x/96,55)*6}
const bins=new Map<number,number[]>();
const survey=Array.from({length:2181},(_,id)=>sample(id*10));
for(let j=0;j<survey.length;j++){
 if(j>1570&&j<1735)continue; // Exclude suspended deck from land cuts at the underpass.
 const a=survey[j],cx=floor(a.x/100),cn=floor(-a.z/100);
 for(let i=-3;i<=3;i++)for(let k=-3;k<=3;k++){
  const id=(cx+i)*1000+cn+k;let b=bins.get(id);
  if(!b)bins.set(id,b=[]);b.push(j);
 }
}
export function closest(x:number,n:number){
 let dist=250**2,s=-999,side=0,high=0;
 const choices=bins.get(floor(x/100)*1000+floor(n/100));
 if(choices)for(const i of choices){
  const a=survey[i],dx=x-a.x,dn=n+a.z,d2=dx*dx+dn*dn;
  if(d2<dist){s=i*10;dist=d2;side=dx*cos(a.h)-dn*sin(a.h);high=a.y}
 }
 if(s>=0){
  const a=survey[s/10],along=(x-a.x)*sin(a.h)+(n+a.z)*cos(a.h);
  if(abs(along)<6){s+=along;high+=along*a.g;dist=side**2}
 }
 return {dist:Math.sqrt(dist),s,side,high};
}
// Track is elevated above the station yard and tidal flats. No grade changes on the lower road.
export function railBed(x:number,n:number){
 const a=point(15150), dx=x-a.x,dn=n+a.z;
 return {d:dx*.6+dn*.8, along:dx*.8-dn*.6};
}
export function upland(x:number,n:number,near=closest(x,n)){
 const {dist:d,s,high}=near,shoreline=outerShore(x,n);
 const a=noise(x/244,n/288),b=noise(n/99,x/118),c=noise(x/37,n/33);
 function ridge(cx:number,cy:number,w:number,h:number,tilt:number){
  return exp(-(((x-cx)/w)**2+((n-cy-(x-cx)*tilt+74*a+37*b)/h)**2));
 }
 const island=x<-600&&n<4100;
 const mtn=island?
  94*ridge(-1700,3130,630,250,-.3)+68*ridge(-2360,2960,410,130,.12)+48*ridge(-1500,2640,370,146,-.2):
  372*ridge(4760,7250,2700,1050,-.32)+227*ridge(1200,6460,1820,680,-.15)+
  460*ridge(-1260,6400,1900,690,.82)+382*ridge(5450,3020,1330,2800,.05)+
  338*ridge(3280,1630,1630,846,-.25)+62*ridge(2590,2960,1200,370,.08)+
  137*ridge(1860,1160,800,480,.58)+80*ridge(2750,5160,1200,520,.3)+
  460*ridge(700,-2020,2600,860,.27);
 let y=(island?18:9)+.022*max(0,x-440)+mtn*(.98+.25*a+.12*b+.057*c)+
  (a*5+b*2+c)*clamp(shoreline/120);
 // Smooth foothills beyond the bay, with a saddle behind the hairpin.
 if(!island){
  const low=9.4+Math.max(0,x-510)*.026+Math.max(0,n-2940)*.009;
  const plain=1-smooth((x-530)/1250);
  y=mix(y,low+1.3*a+.6*b,plain*smooth((4640-n)/1350)*smooth((n+380)/610));
  y+=35*ridge(1510,2620,378,141,.1)+42*ridge(2190,4350,690,135,-.07)+29*ridge(2690,4600,590,167,.37)
    +48*ridge(2050,3130,460,141,.46)+29*ridge(1750,2900,298,142,-.26);
  y+=ridge(3880,5290,678,879,-.2)*76;
  y=mix(y,38+noise(x/93,n/130)*5+Math.abs(x-1270)*.037,ridge(1270,4510,488,345,.42));
  y=mix(y,54+noise(x/210,n/230)*6,ridge(1390,2680,422,320,.1));
 }
 const beach=x>-350&&n<3730;
 y=mix(min(9,shoreline*(beach?.065:.32)),y,smooth((shoreline-(beach?35:5))/(beach?130:98)));
 if(n>3200&&x>-400){
  const bank=abs(n-creek(x))-waterWidth(x);
  const surface=waterLevel(x);
  y=mix(surface+max(-3,bank*.26),max(surface+5,y),smooth((bank-6)/158));
 }
 if(s>=0){
  // Blended cuts on land, abutments only for long spans. Leave an open line through the valley.
  const spans=[[15520,17485],[3810,4300],[5500,5940],[14940,15280]];
  let bed=1;
  for(const [l,u] of spans)bed*=1-smooth((s-l+75)/90)*smooth((u-s+75)/90);
  if(s>3730&&s<4400||s>5350&&s<6020)bed*=smooth((abs(n-creek(x))-waterWidth(x)-2)/25);
  const garden=s>11000&&s<12000&&near.side>0;
  const width=garden?40:s<3600?59:125+42*a+14*b;
  const grade=high-.22-max(0,d-12)*.095;
  y=mix(y,grade,bed*(1-smooth((d-16)/width)));
  const roll=max(0,d-15);
  y=min(y,high-.28-(1-bed)*4.1+roll*(.39+.15*b+.1*c)+.000095*roll**2);
 }
 // Coast, village and port lots have room for foundations above the high water mark.
 if(x>245&&x<1040&&n<2480&&n>0)y=mix(y,9.8+.001*(x-240),smooth((x-245)/46)*smooth((1040-x)/160)*smooth((2480-n)/180));
 if(x>770&&x<1850&&n>2290&&n<3450){
  const rail=railBed(x,n),f=smooth((220-abs(rail.d))/135)*smooth((410-abs(rail.along))/120);
  y=mix(y,63.94+.001*rail.along,f);
 }
 // A broken wooded bank on either side of the canopy road. Keep the stream bed open.
 if(s>4480&&s<5540&&d>16){
  const cover=smooth((s-4480)/200)*smooth((5540-s)/145)*smooth((d-16)/38)*smooth((184-d)/71);
  y+=cover*(8+11*b+3*c+(near.side<0?7:0));
 }
 if(s>1420&&s<1686&&near.side>15){
  const field=smooth((s-1420)/34)*smooth((1686-s)/36)*smooth((d-15)/6)*smooth((162-d)/33);
  y=mix(y,8.61,field);
 }
 if(s>=14715&&s<15050&&near.side>12){
  const apron=smooth((s-14715)/42)*smooth((15050-s)/50)*smooth((d-12)/6);
  y=mix(y,min(y,high-2.52-(d-15)*.115),apron);
 }
 if(s>=11000&&s<11900&&near.side>12&&d>17)y=mix(y,min(y,high-.23-(d-17)*.198),smooth((s-11000)/210)*smooth((11900-s)/175)*smooth((248-d)/106));
 // Cultivated hillside on the uphill side of each field, kept clear of the carriageway.
 if(near.side>0&&s>6800&&s<7950||near.side<0&&s>12550&&s<12840){
  const weight=near.side>0?
   smooth((s-6800)/110)*smooth((7180-s)/118)+smooth((s-7600)/110)*smooth((7920-s)/130):
   smooth((s-12550)/118)*smooth((12840-s)/70);
  const rise=smooth((d-15)/59)*(1-smooth((d-74)/97));
  y=mix(y,high+16*rise+2*b,weight*smooth((d-16)/10)*(1-smooth((d-74)/85)));
 }
 if(s>12800&&s<13360&&near.side<0){
  const face=smooth((s-12800)/175)*smooth((13360-s)/186);
  const cover=smooth((d-16)/41)*(1-smooth((d-56)/153));
  y+=face*cover*(29+15*b+8*c);
 }
 if(x<250&&n>2460&&n<3550){
  const edge=basin(x,n);
  y=mix(min(y,-4),y,smooth((edge+3)/12));
 }
 if(island&&n<2610)y=mix(min(y,-4),y,smooth((marina(x,n)+5)/9));
 if(s>=0&&d<27){
  const slope=crossfall(s);
  const c=slope*Math.max(-20,Math.min(20,near.side));
  y=min(y,high-.32+c-1.2*abs(slope)+.16*max(0,d-20));
 }
 if(s>=18100&&d<34&&d>12&&islandHomes.some(([u,x])=>Math.sign(x)===Math.sign(near.side)&&abs(s-u)<16))
  y=min(y,high-.55-.072*(d-12));
 if(near.side>0&&s>valley.fork-130&&s<valley.end+104){
  const side=oldStreet(s);
  const road=smooth((s-6230)/100)*smooth((valley.end+56-s)/48)*smooth((side+32-d)/24);
  const court=smooth((88-hypot(s-valley.end,d-valley.offset))/47);
  const target=mix(high-.48,sample(valley.end).y-.4,court);
  y=mix(y,target,max(road,court)*smooth((d-10)/6));
 }
 if(s>0&&s<15520){
  const lane=access(s,Math.sign(near.side));
  if(lane!==undefined&&abs(d-lane)<11)y=min(y,high-.34+max(0,abs(d-lane)-5)*.28);
 }
 return y;
}

// Subtract the two sea-facing coves after grading. The same cut drives the terrain,
// shoreline colours and boat placement. Preserve the road bench at the headlands.
function cove(x:number,n:number,near:ReturnType<typeof closest>){
 if(x>-1480||x< -3460||n<1550||n>3850)return 1000;
 const coast=Math.max(
  ellipse(x,n,-2630,3575,565,364,.09),ellipse(x,n,-3020,3000,316,545,-.14),
  ellipse(x,n,-2520,2410,313,405,-.05),ellipse(x,n,-2000,1980,432,474,.02));
 const r=noise(x/67,n/81)*12+noise(n/23,x/27)*4.8+noise(x/11,n/15)*1.6;
 const shoulder=near.s>20200?31:42;
 return Math.max(-coast+r,shoulder-near.dist+.52*r);
}
// Widen just the straight valley floor. A fixed survey axis avoids the
// discontinuity in closest() where the two arms of the hairpin meet.
const dairy=sample(10240);
export function pastureWeight(x:number,n:number){
 if(x<4090||x>4410||n<5140||n>5470)return 0;
 const east=x-dairy.x,north=n+dairy.z;
 const along=east*sin(dairy.h)+north*cos(dairy.h);
 const right=east*cos(dairy.h)-north*sin(dairy.h);
 return smooth((along+84)/48)*smooth((135-along)/58)*smooth((right-24)/21)*smooth((185-right)/56);
}
export function grazingLand(x:number,n:number,y:number){
 const weight=pastureWeight(x,n);
 if(!weight)return y;
 const right=(x-dairy.x)*cos(dairy.h)-(n+dairy.z)*sin(dairy.h);
 const floor=dairy.y-.6+.029*(right-24)+.64*noise(x/46,n/58);
 return mix(y,floor,weight);
}

// Tidal cuts for the art pass. Leave the quays, the town behind the small
// channel and the 2.60 km side road intact, including a full 5 m mesh cell
// outside the driving surface. On the island preserve the lookout abutment.
export function tideline(x:number,n:number,y:number){
 // The northern fade of the arch inlet extends past the mainland survey.
 if(n<2200||n>(x< -1510?3380:3250)||x>220||x< -2980||x<0&&x> -1510)return y;
 const {s,side,dist}=closest(x,n);
 // The survey distance includes the distance along the road at the tightest
 // bends. Only the lateral component measures clearance past the runoff.
 const branch=s>2816&&s<3060?(access(s,-1)??0)+3.9:0;
 const margin=abs(side)-max(rim(s,Math.sign(side)),branch);
 if(margin<=5)return y;
 let cut=0;
 if(side<0&&s>2378&&s<3050){
  const town=smooth((x-154)/17);
  cut=smooth((s-2378)/33)*smooth((3050-s)/36)*smooth((abs(s-2600)-21)/31)
      *max(town,smooth((s-2487)/32));
 }else if(side>0&&s>19238&&s<19478){
  // Open the view below the arch, outside the full runoff and a mesh cell.
  // Taper to the original bed before the lookout and below the offshore stacks.
  cut=smooth((s-19238)/55)*smooth((19478-s)/58)*smooth((170-dist)/61);
 }else if(side>0&&s>19637&&s<21099){
  cut=smooth((s-19637)/67)*smooth((21099-s)/72)*smooth((abs(s-20044)-23)/30)
     *smooth((248-dist)/53);
 }
 const drop=smooth((margin-5)/(8+noise(x/28,n/28)*2.6));
 return mix(y,min(y,-6),cut*drop);
}
export function shore(x:number,n:number){
 const edge=outerShore(x,n);
 return x< -1480?Math.min(edge,cove(x,n,closest(x,n))):edge;
}
export function land(x:number,n:number,near=closest(x,n)){
 const y=upland(x,n,near);
 if(x> -1480||near.dist<=16)return y;
 const edge=cove(x,n,near);
 if(edge>44)return y;
 const shoreHeight=Math.max(-12,Math.min(4.6,edge*.53));
 return mix(Math.min(y,shoreHeight),y,1-smooth((42-edge)/42)*smooth((near.dist-16)/20));
}
