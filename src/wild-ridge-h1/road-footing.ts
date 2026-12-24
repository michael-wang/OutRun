import {MathUtils,type Scene,Vector3} from 'three';
import type {CliffLight} from './cliff-light';
import {type Land,windowAt} from './land';
import {Faces} from './mesh';
import {seed,type Grove} from './ravine-grove';
import {point,rim} from './route';

const {sin,cos,min,max}=Math;
const {lerp,clamp}=MathUtils;
// Only replace the exposed outside of the highway. Both ends fall on
// existing two-metre cross sections, entirely within the open ledge.
const runs=[[2190,2650],[2990,3490],[9740,10200]] as const;
export const hasFooting=(s:number)=>runs.some(([lo,hi])=>s>=lo&&s<hi);

export function footingSection(land:Land,s:number,blend:number){
 const edge=-rim(s,-1);
 const cap=point(s,edge-1.8,-.22);
 const at=(d:number)=>point(s,edge-d);
 const below=(d:number,drop:number)=>at(d).setY(cap.y-drop);
 const soil=(p:Vector3)=>land.at(p.x,p.z);
 const cut=cap.y-soil(at(3));
 const depth=clamp(cut+.33*sin(s*.17),3,6.8);
 const old=point(s,edge-4.6,-10.22);
 const heel=old.clone().lerp(below(2.58,depth+1),blend);
 const wall=[cap,cap.clone().lerp(below(1.8,.34),blend),cap.clone().lerp(below(1.62,.39),blend),
  cap.clone().lerp(below(1.68,.69),blend),heel];
 // A shale shelf laps *into* the battered wall. Its first exposed
 // ledge stays above the coarse valley grid even on the inside of a turn.
 const apron=land.apron(s,-1);
 const fold=sin(s*.137+.61*sin(s*.33))+.53*cos(s*.41)+.29*sin(s*1.41);
 const lip=min(cut-1.05,depth-.7)-.37*fold;
 const crag=[old.clone().lerp(below(1.89,lip+.35),blend),
  old.clone().lerp(below(3.41+.38*fold,lip),blend)];
 for(const d of [5,7,10,14,19,25,32,42]){
  const r=d+min(.09*d,1.3)*sin(d*3.14+s*.34+.37*fold);
  const p=at(r);
  const slip=sin(.23*s+.21*d+fold)+.72*cos(.83*s-.22*d);
  const lift=max(.97,windowAt(d,10,26,15)*(4.6+1.12*slip+1.36*fold)+.37*slip);
  p.y=min(cap.y-lip-.62,soil(p)+lift-(d===42?7:0));
  const start=d<16?old.clone().lerp(apron,(d-4.6)/11.4):apron.clone();
  const q=start.lerp(p,blend);
  // The last point crosses a hollow while tapering into the old apron.
  // Seat it on the ground at its final position, not on the chord above.
  if(d===42)q.y=min(q.y,soil(q)-.5);
  crag.push(q);
 }
 return {wall,crag,fold};
}

export function roadFootings(scene:Scene,land:Land,art:CliffLight,g:Grove){
 for(const [lo,hi] of runs){
  const cast=new Faces(),rock=new Faces();
  let previous:Vector3[]=[],lastPanel=0;
  for(let s=lo;s<=hi;s+=2){
   const blend=windowAt(s,lo+18,hi-18,18);
   const {wall,crag,fold}=footingSection(land,s,blend);
   const tone=.87+.1*cos(s*.092)+.09*seed(Math.floor(s/8));
   // Ribs and scuppers share the draw call. Their vertices may intervene
   // between two wall sections, so remember the previous section's index.
   let panel=0;
   for(let j=0;j<wall.length;j++){
    const n=cast.vertex(wall[j],[0xbebfb2,0x9f9c8a,0x46453d,0x706f62,0x615f4f][j],tone);
    if(!j)panel=n;
    else if(s>lo)cast.pair(lastPanel+j-1,lastPanel+j,n-1,n);
   }
   lastPanel=panel;
   for(let j=0;j<crag.length;j++){
    const p=crag[j],k=s*.82+j*6.1;
    const seam=cos(.32*p.y-.084*s+.45*fold);
    const shade=.86+.16*fold+.13*seam+.13*sin(s*.47+j*2.1);
    const c=seam<-.46?0x454f4d:fold>.4?0x827b70:0x636966;
    const n=rock.vertex(p,c,j<2?shade*.58:shade);
    if(s>lo&&j)rock.pair(n-crag.length-1,n-crag.length,n-1,n);
    if(blend<1||j<2||j>6||fold+sin(.071*s+.92*j)+seed(k)<1.68)continue;
    if(j>3)g.crown(p,1.5+seed(k+11)*2.48,k);
    else if(seed(k)>.66)g.fern(p,.52+.45*seed(k+3),k);
    else g.scrub(p,1.18+.96*seed(k+12),k);
   }
   if(blend===1&&s%12===6){
    const outlet=(u:number,y:number)=>{
     const p=previous[3].clone().lerp(wall[3],u),q=previous[4].clone().lerp(wall[4],u);
     const outward=wall[3].clone().sub(previous[3]).cross(q.clone().sub(p)).normalize();
     return p.lerp(q,y/(p.y-q.y)).addScaledVector(outward,.082);
    };
    cast.quad(outlet(.35,.14),outlet(.64,.14),outlet(.35,.44),outlet(.64,.44),0x272f30);
   }
   previous=wall;
   if(blend<1||s%12!==0)continue;
   // Recesses below the cap drain between the tapered concrete ribs.
   const pos=(u:number,d:number,y:number)=>point(s+u,-rim(s+u,-1)-d)
    .setY(point(s+u,-rim(s+u,-1)-1.8,-.22).y-y);
   const front=(u:number)=>pos(u,1.97,.31),foot=(u:number)=>pos(u,3.41,wall[0].y-wall[4].y);
   cast.quad(front(-.36),front(.36),foot(-.64),foot(.64),0x968e7f,tone,.47);
   for(const side of [-1,1]){
    const a=.36*side,b=.64*side;
    cast.quad(front(a),pos(a,1.46,.31),foot(b),pos(b,2.14,wall[0].y-wall[4].y),0x56594e,.91,.52);
   }
   cast.quad(front(-.36),front(.36),pos(-.36,1.64,.25),pos(.36,1.64,.25),0xbeb5a3);
  }
  cast.flush(scene,art.concrete);rock.flush(scene,art.shale);g.flush();
 }
}
