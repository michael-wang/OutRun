import {MathUtils,Vector3,type Scene} from 'three';
import {type Land,windowAt} from './land';
import {Faces} from './mesh';
import {type Grove,seed} from './ravine-grove';
import type {Crops} from './ridge-crops';
import type {CliffLight} from './cliff-light';

const {sin,cos,abs,max,min}=Math;
const {smoothstep:sm,lerp}=MathUtils;
// A bend in a grower's track around the head of the ravine. Positive v
// descends towards the race. The same contour sets the cut and the rows.
const track=(x:number)=>-482-91*(1-sm(x,2280,2425))+31*sm(x,2410,2670)
 +9*sin((x-2410)*.044)+4*cos((x-2390)*.078)+20*windowAt(x,2504,2530,51);
const level=(x:number)=>1009-.062*(x-2390)+2.3*cos((x-2420)*.032);
const runnel=(x:number,v:number)=>sin(.082*x+.55*sin(.083*v)+.13*sin(x*.31-v*.19))+
 .64*cos(.197*x-.037*v)+.37*sin(.132*x+.095*v);
export function inTeaSpur(x:number,z:number){
 return x>2320&&x<2680&&z< -381&&z> -627&&abs(z-track(x)+9)<83;
}

// Regrade only the distant bank. Write into the actual triangulated land
// before either side of the valley places a tree, so there is just one surface.
export function shapeTeaSpur(land:Land){
 const {height,x0,z0,nx,step,near}=land;
 for(let x=2260;x<2750;x+=step)for(let z=-660;z< -360;z+=step){
  const i=(z-z0)/step*nx+(x-x0)/step,v=z-track(x);
  const w=windowAt(x,2340,2650,76)*windowAt(z,-590,-408,46)*sm(near[i],53,85);
  if(!w)continue;
  const seams=runnel(x,v);
  const fold=sin(x*.043+v*.018)+.53*cos(.117*x-.043*v);
  const fall=sm(v,4,56);
  const bank=level(x)-.43*v-sm(v,10,93)*(64+11*fold)+
    (3.7*seams+7.9*fold)*fall+sm(-v,24,78)*(2.8*seams-7);
  height[i]=lerp(height[i],max(884,bank),w);
 }
}

// The ochre cut is just wide enough for a small truck. Pin both verges
// into the ground and let the darker downhill stonework take up the fill.
export function upperTeaGarden(scene:Scene,land:Land,g:Grove,crops:Crops,rock:CliffLight){
 const lane=new Faces(),beds=new Faces(),shale=new Faces();
 const foot=(x:number,v:number,lift=0)=>{
  const z=track(x)+v;
  return new Vector3(x,land.at(x,z)+lift,z);
 };
 for(let x=2350;x<=2650;x+=2){
  const a=foot(x,-2.2),b=foot(x,2.2),y=max(a.y,b.y)+.24;
  const end=windowAt(x,2366,2638,12);
  const lift=lerp(-2.6,.15,end);
  const shade=.78+.095*sin(x*.13)+.04*cos(x*1.8);
  const strip=[foot(x,-3.5,-1.4),a.setY(y+lift),b.setY(y+lift-.09),foot(x,2.65).setY(y+lift-.36),foot(x,3.6,-1.6)];
  for(let j=0;j<strip.length;j++){
   const n=lane.vertex(strip[j],[0x52452b,0xb89868,0xd4b98a,0x8e7960,0x514736][j],shade);
   if(x>2350&&j)lane.pair(n-6,n-5,n-1,n);
  }
 }
 lane.flush(scene,rock.concrete);
 // Stagger the parcels, with a belt of trees between them.
 for(const [a,b,count] of [[2385,2476,8],[2499,2610,10]]){
  for(let j=0;j<count;j++){
   const start=a+.15*j*j+3*sin(j*.84),end=b-1.65*j-2*cos(j);
   for(let x=start;x<=end;x+=2){
    const v=-7-j*3.65+.88*cos(.074*x+.35*j);
    const h=1.55+.11*cos(x*.84+j);
    const row=[[-1.17,-.49],[-1.58,.51],[-1.33,.87],[-.57,1],[.48,.97],[1.28,.79],[1.58,.42],[1,-.66]]
     .map(([d,r])=>foot(x,v+d,h*r));
    crops.hedge(beds,row,x===start,j,x,a);
   }
  }
  crops.flushRows(beds);
 }
 // In the shade of the cut, alternating ledges and vegetated channels
 // break the long face. Bury each border in the same hillside.
 function outcrop(west:boolean){
  const start=west?2000:2280;
  const lip=(x:number)=>west?-29-158*sm(x,2110,2330):track(x);
  const bottom=west?-50:5,rows=25;
  for(let x=start;x<=start+400;x+=4)for(let i=0;i<rows;i++){
   const k=x*.71-i*3.12,u=x+1.04*cos(k*3),v=bottom+4*i+1.13*sin(k);
   const z=lip(u)+v,p=new Vector3(u,land.at(u,z),z);
   const f=runnel(u,v),axis=u+.55*v+8*sin(v*.08+u*.027)+6*cos(u*.093+v*.042);
   const mask=windowAt(x,start+22,start+378,22)*windowAt(i,3,19,3)*
    (west?sm(p.y,849,898):sm(-z,374,425));
   const ledge=sin(.038*u+.23*p.y+.63*f);
   const rockiness=.75*f+cos(.093*axis)+.4*ledge;
   const split=sin(p.y*.4+.18*u+f);
   const relief=max(5.4,7+3.07*rockiness+1.98*ledge+seed(k)*2);
   const lift=mask*(west?relief:min(relief,3.5+.54*max(0,v-7)))-4;
   p.y+=lift;
   const n=shale.vertex(p,ledge>.48?0x736e5c:f>.4?0x514e43:0x414f45,.7+.16*ledge+.11*f+.21*split);
   if(x>start&&i)shale.pair(n-rows-1,n-rows,n-1,n);
   if(mask<.36||seed(k+7)<.49)continue;
   p.y-=min(0,lift);
   const water=cos(.079*axis+.68*sin(v*.069)+.26*sin(k))-.27*rockiness+.43*split;
   if(water>.23+seed(k-2)*.66||west&&v< -3){
    const r=4+6*seed(k+11);
    g.crown(p,r,k);
    if((west||v>27)&&seed(k+2)>.51)g.tree(p,1.38*r,k+.6);
    if(west&&v< -9&&seed(k+3)>.83)g.pine(p,2.1*r,k);
   }else if(water>-.51&&ledge>.18)g.crown(p,2.24+seed(k)*3.58,k);
  }
 }
 outcrop(true);
 outcrop(false);
 shale.flush(scene,rock.shale);
 // Small breaks in the windbreak let the rows catch the morning sun.
 for(const [cx,v,r,h] of [[2356,-5,28,18],[2405,-53,32,16],[2488,-23,14,14],[2546,-62,38,17],[2633,-10,31,15],[2666,18,19,13]]){
  for(let i=0;i<r*1.2;i++){
   const k=cx+3.37*i,x=cx+r*sin(k)*seed(k+7),d=v+r*.83*cos(k)*seed(k+11);
   if(x>2360&&x<2640&&(abs(d)<5||d> -42&&d<0&&(x>2382&&x<2479||x>2496&&x<2611)))continue;
   const p=foot(x,d,-.5);
   // The road beyond the finish folds back behind this windbreak.
   if(!land.clear(p,12))continue;
   if(i%4===0)g.pine(p,h*(.9+.66*seed(k+9)),k);
   else g.tree(p,h*(.48+.55*seed(k+19)),k);
  }
 }
 g.flush();
}
