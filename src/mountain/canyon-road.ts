import {obstacleUse,roadUse} from '../road-object-use';
import {draggedLeafRibbon} from './leaf-ribbon';
import {wildRidgeLocalQuery} from './wr-local-query';
import first from '../../content/stages/mountain/first-three.json' with {type:'json'};
import tail from '../../content/stages/mountain/last-five.json' with {type:'json'};

export const legacyMap={...first,...tail,previousFinishZ:first.finishZ,previousEndZ:first.knots.at(-1)![0],
 regions:[...first.regions.map((r,i)=>({...r,seconds:[27,28,32][i]})),...tail.regions],
 knots:[...first.knots,...tail.knots],river:[...first.river,...tail.river],
 ridgeWest:[...first.ridgeWest,...tail.ridgeWest],ridgeEast:[...first.ridgeEast,...tail.ridgeEast],
 warnings:[...first.warnings,...tail.warnings]};
import integrated from '../../content/stages/mountain/integrated-r0.json' with {type:'json'};
const selection = typeof location==='undefined' ? null : wildRidgeLocalQuery().get('integrated');
export const integration=(import.meta.env.DEV||import.meta.env.PROD) && (selection==='1'||(selection===null&&import.meta.env.VITE_WR_LOCAL_DEFAULT==='1'))?integrated:null;
export const map:typeof legacyMap=integration?{...legacyMap,runZ:integration.runZ,finishZ:integration.finishZ,previousFinishZ:integration.previousFinishZ,
 regions:integration.regions,knots:integration.knots,wideSections:integration.wideSections,crossfall:integration.crossfall,
 obstacles:integration.obstacles as typeof legacyMap.obstacles,bypass:integration.bypass,detour:integration.detour,fordBed:integration.fordBed,fordWiden:integration.fordWiden,
 fordLeftFlare:[1e6,1e6+1,1e6+2,1e6+3,0],wetZ:[1e6,1e6+1,1e6+2,1e6+3],
 brokenPatches:[],washedRoad:[1e6,1e6+100],fordMud:[],fordBoulderPieces:[],mudPools:[],leafBeds:[],bore:[1e6,1e6+20],boreDrips:[],warnings:[]
}:legacyMap;
function widthAt(z:number,k:'half'|'shoulder'){
 if(!integration)return k==='half'?ROAD_HALF:SHOULDER;
 for(const a of integration.widths)if(z<=a.to){
  const j=integration.joints.find(j=>z>=j.start&&z<=j.end);
  if(j)return mix(j.first[k],j.last[k],smooth((z-j.start)/(j.end-j.start)));
  return a[k];
 }
 return integration.widths.at(-1)![k];
}
let bridgeSeconds=-1,bridgeLoad=-Infinity;
export function bridgeState(seconds:number,station:number,reduce:boolean){
 bridgeSeconds=reduce?-1:seconds;bridgeLoad=reduce?-Infinity:sample(station).z;
}
export function bridgeMotion(z:number){
 if(!integration)return [0,0] as const;
 const start=integration.bridge.start+integration.bridge.z,end=integration.bridge.end+integration.bridge.z;
 if(bridgeSeconds<0||z<=start||z>=end)return [0,0] as const;
 const t=(z-start)/(end-start),shape=Math.sin(Math.PI*t)**1.4;
 const load=bridgeLoad>start&&bridgeLoad<end?Math.exp(-(((z-bridgeLoad)/32)**2)):0;
 return [shape*(1.25*Math.sin(bridgeSeconds*1.62+1.1*t)+.49*Math.sin(bridgeSeconds*.74-2.4*t)),
 shape*(.135*Math.sin(bridgeSeconds*2.21-2.1*t)+load*(-.56+.34*Math.sin(bridgeSeconds*8.5-1.9*t)))] as const;
}
export function bridgeChassis(z:number){
 const start=(integration?.bridge.start??0)+(integration?.bridge.z??0),end=(integration?.bridge.end??0)+(integration?.bridge.z??0);
 if(bridgeSeconds<0||z<=start||z>=end)return [0,0] as const;
 const t=(z-start)/(end-start),shape=Math.sin(Math.PI*t)**1.4,wave=bridgeSeconds*8.5-1.9*t;
 const slope=(bridgeMotion(z+2)[1]-bridgeMotion(z-2)[1])/4;
 return [shape*.044*Math.sin(wave-.90),Math.max(-.065,Math.min(.065,shape*.038*Math.sin(wave-.30)-Math.atan(slope)))] as const;
}
export function getBridgeUniforms(){return {seconds:bridgeSeconds<0?-1:bridgeSeconds,load:bridgeLoad};}

export const KNOTS=map.knots;
export const ROAD_HALF=map.roadHalf,SHOULDER=map.edge-ROAD_HALF;
export const beats=map.regions.map(({entryZ,name,id})=>({z:entryZ,name,key:id}));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function smooth(n:number){const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);}
import a4Alignment from './a4-alignment.json';
import a5Alignment from './a5-alignment.json';
const alignment=(import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1')?a5Alignment:a4Alignment;
const a4Route = (import.meta.env.DEV||import.meta.env.PROD) && (import.meta.env.VITE_WR_A4_ROUTE === '1'||(import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1')) && Boolean(integration);
function a4Component(z:number,k:1|2){
 if(!a4Route || z<alignment[0][0] || z>alignment.at(-1)![0]) return;
 let i=0,j=alignment.length-1;
 while(j-i>1){const m=(i+j)>>1;if(z>=alignment[m][0])i=m;else j=m;}
 const a=alignment[i],b=alignment[j],len=b[0]-a[0],t=(z-a[0])/len;
 return mix(a[k],b[k],t*t*(3-2*t))+len*t*(1-t)*((1-t)*a[k+2]-t*b[k+2]);
}
function component(z:number,k:1|2){
 const override=a4Component(z,k); if(override!==undefined) return override;
 let i=0,hi=KNOTS.length-1;while(hi-i>1){const j=(i+hi)>>1;if(z>=KNOTS[j][0])i=j;else hi=j;}
 const a=KNOTS[i],b=KNOTS[i+1],p=KNOTS[Math.max(0,i-1)],n=KNOTS[Math.min(KNOTS.length-1,i+2)];
 const len=b[0]-a[0],t=(z-a[0])/len;
 let va=(b[k]-p[k])/(b[0]-p[0]),vb=(n[k]-a[k])/(n[0]-a[0]);
 if(k===2){const delta=b[k]-a[k];if(va*delta<=0)va=0;if(vb*delta<=0)vb=0;}
 return mix(a[k],b[k],t*t*(3-2*t))+len*t*(1-t)*((1-t)*va-t*vb);
}
export function roadAtZ(z:number){return {x:component(z,1),y:component(z,2),z};}
const marks:{s:number;x:number;y:number;z:number;heading:number;curve:number;grade:number}[]=[];
for(let z=map.runZ;z<=KNOTS.at(-1)![0];z+=((integration?z>=map.detour[0]-30&&z<map.detour[1]+30:z>=4480&&z<4930))?.4:2){
 const step=.6;
 const {x,y}=roadAtZ(z),prev=marks.at(-1),dx=component(z+step,1)-component(z-step,1);
 const length=Math.hypot(dx,step*2);
 marks.push({x,y,z,s:prev?prev.s+Math.hypot(x-prev.x,z-prev.z):0,heading:-Math.atan2(dx,step*2),curve:0,grade:(component(z+step,2)-component(z-step,2))/length});
}
const zMark=(z:number)=>{
 let i=0,j=marks.length-1;while(j-i>1){const k=(i+j)>>1;if(z>=marks[k].z)i=k;else j=k;}
 return z-marks[i].z<=marks[j].z-z?marks[i]:marks[j];
};
const zero=integration?stationAtZ(0):zMark(0).s;
for(let i=0,lo=0,hi=0;i<marks.length;i++){
 while(lo+1<i&&marks[i].s-marks[lo].s>7)lo++;
 while(hi+1<marks.length&&marks[hi].s-marks[i].s<7)hi++;
 const a=marks[lo],b=marks[hi];
 marks[i].curve=(b.heading-a.heading)/(b.s-a.s);
}
for(const m of marks)m.s-=zero;
export const RUN_IN=marks[0].s,FINISH=stationAtZ(map.finishZ),END=marks.at(-1)!.s;
export function stationAtZ(z:number){
 let lo=0,hi=marks.length-1;
 while(hi-lo>1){const k=(lo+hi)>>1;if(z>=marks[k].z)lo=k;else hi=k;}
 const a=marks[lo],b=marks[hi],t=Math.max(0,Math.min(1,(z-a.z)/(b.z-a.z)));
 return mix(a.s,b.s,t);
}
export const gates=map.regions.map((r,i)=>({at:i+1<map.regions.length?stationAtZ(map.regions[i+1].entryZ):FINISH,seconds:r.seconds+(r.id==='ford'?20:0)}));
export const obstacles=map.obstacles.map(o=>({...o,...obstacleUse(o.kind),at:stationAtZ(o.z)}));
type RoadObstacle=(typeof obstacles)[number];
export const isFordBoulder=(o:RoadObstacle)=>o.kind==='boulder'&&o.width>5&&o.z>=map.fordBed[0]&&o.z<=map.fordBed[1];
export function fordPassCenters(o:RoadObstacle){
 const {leftHalf,rightHalf}=sample(o.at),left=o.u-o.width*.5,right=o.u+o.width*.5;
 return [(-leftHalf+left)*.5,(rightHalf+right)*.5] as const;
}
function pavedHalf(z:number){
 if(integration?.joints.some(j=>z>=j.start&&z<=j.end))return widthAt(z,"half");
 const f=map.fordWiden;
 return widthAt(z,"half")+wideRoad(z)+f.offset*smooth((z-f.startZ)/(f.fullZ-f.startZ))*(1-smooth((z-f.taperZ)/(f.endZ-f.taperZ)));
}
function fordLeftExtra(z:number){
 const [start,full,taper,end,offset]=map.fordLeftFlare;
 return offset*smooth((z-start)/(full-start))*(1-smooth((z-taper)/(end-taper)));
}
export const halfForSide=(p:{leftHalf:number;rightHalf:number},u:number)=>u<0?p.leftHalf:p.rightHalf;
export function wideRoad(z:number){
 for(const [a,b,c,d,offset] of map.wideSections)
  if(a<z&&z<d)return offset*smooth((z-a)/(b-a))*(1-smooth((z-c)/(d-c)));
 return 0;
}
export function crossfall(z:number){
 const f=map.crossfall;
 for(let i=1;i<f.length;i++)if(z>=f[i-1][0]&&z<=f[i][0]){
  const [a,x]=f[i-1],[b,y]=f[i];
  return mix(x,y,smooth((z-a)/(b-a)));
 }
 return 0;
}
export function roughnessAt(z:number){
 let n=0;
 for(const [a,b] of map.brokenPatches)if(z>=a&&z<=b)n=Math.max(n,smooth((z-a)/28)*(1-smooth((z-b+28)/28)));
 return n;
}
export function mudWater(z:number,u:number){
 for(const [c,x,along,across] of map.mudPools){
  const d=((z-c)/along)**2+((u-x)/across)**2;
  if(d<1)return smooth((1-d)/.48);
 }
 return 0;
}
const h3Version=(import.meta.env.DEV||import.meta.env.PROD) && integration && typeof location!=='undefined'
  ? wildRidgeLocalQuery().get('wrH3Repair') : null;
export const h3RoadUse=h3Version==='2';
export const h3Repair=h3Version==='1'||h3RoadUse;
const r8=h3RoadUse?wildRidgeLocalQuery().get('wrH3R8'):null;
export const r8Engineering=r8==='engineering'||r8==='1';
export const r8Art=r8==='1';
export const h3Beats=h3RoadUse && wildRidgeLocalQuery().get('wrH3Beats')==='1';
// Downhill/side offsets in the road frame. Both the native pile and its swept contact use this rim.
export const h3PileRing=[[-1.65,-.42],[-.94,-.95],[.75,-.90],[1.65,-.27],[1.33,.63],[.25,.95],[-1.16,.79]] as const;
export const h3Pile=h3Beats?{...roadUse.slide,kind:'slide',z:6010,at:stationAtZ(6010),u:-7.58,width:1.9,span:3.3}:undefined;
if(h3Pile)obstacles.push(h3Pile);
// Separate visible slab in the outer travel lane, not an invisible extension of the shoulder pile.
export const h3LaneRockRing=[[-1.15,-.67],[-.45,-.96],[.74,-.76],[1.20,-.18],[.82,.66],[-.27,.91],[-1.05,.53]] as const;
const laneRockAt=stationAtZ(6006.5);
export const h3LaneRock=h3Pile?{...roadUse.slide,kind:'slide',z:6006.5,at:laneRockAt,u:-sample(laneRockAt).leftHalf+1.45,width:1.96,span:2.42}:undefined;
if(h3LaneRock)obstacles.push(h3LaneRock);
export const cedarCarpet=h3RoadUse && wildRidgeLocalQuery().get('wrH3R10')==='1';
export const naturalLeafBed=cedarCarpet && wildRidgeLocalQuery().get('wrH3LeafNatural')==='1';
const legacyCarpetStart=7664,legacyCarpetEnd=7792;
export const a4LegacyLeafShift=a4Route ? stationAtZ(6291.056715998521)-legacyCarpetStart : 0;
export const carpetStart=legacyCarpetStart+a4LegacyLeafShift,carpetEnd=legacyCarpetEnd+a4LegacyLeafShift;
export function litterDepth(s:number,u:number){
 s-=a4LegacyLeafShift;
 if(naturalLeafBed&&(import.meta.env.PROD||import.meta.env.VITE_WR_A5_NATIVE==='1')){
  return draggedLeafRibbon(s,-u,legacyCarpetStart,legacyCarpetEnd,15,-1.6);
 }
 if(naturalLeafBed){
  if(s<=legacyCarpetStart||s>=legacyCarpetEnd||u< -24||u>2.15)return 0;
  // Station / lateral coordinates of the mounted Cedar groves. Each lee pocket
  // feeds a shorter and narrower tongue across the shoulder.
  const pocket=(at:number,root:number,tip:number,drift:number,extent:number)=>{
   const across=smooth((u-root)/(tip-root));
   const axis=at+drift*across+1.5*Math.sin(4*across);
   const spread=extent*(1-.48*across);
   const along=(s-axis)/spread;
   const lip=tip-.65*along-1.4*along*along+.38*Math.sin(.74*(s-at));
   const bank=smooth(1-((s-at)/extent)**2-((u-root)/4.8)**2);
   const tongue=smooth((1-Math.abs(along))/.62)
    *smooth((u-root+3)/4)*smooth((lip-u)/1.8)*(.92-.13*across+.08*Math.sin(.72*(s-axis)+.44*u));
   return Math.max(bank,tongue);
  };
  const main=Math.max(pocket(7682,-16.4,-1.35,6.4,9.3),
   pocket(7719.5,-18.9,2.05,10.2,12.4),pocket(7743,-15.2,-2.70,4.2,8.0)*.76);
  const stray=(at:number,side:number)=>.15*smooth(1-((s-at)/3.7)**2-((u-side)/1.55)**2);
  return Math.max(main,stray(7760,-6.6),stray(7774,-7.7),.72*stray(7785,-8.4));
 }
 if(!cedarCarpet || s<=legacyCarpetStart || s>=legacyCarpetEnd || u<=-6 || u>=2.25)return 0;
 const t=s-legacyCarpetStart;
 const tongue=(at:number,span:number)=>smooth(1-Math.abs(t-at)/span);
 const lip=-2.6+2.25*tongue(28,22)+4.85*tongue(68,29)+2.95*tongue(103,19);
 return smooth(t/10)*smooth((legacyCarpetEnd-s)/12)*smooth((u+6)/.75)*smooth((lip-u)/2.1)
  *(.69+.31*tongue(68,37));
}
export const h3LeafBeds=h3Repair?[[5285,1.58,14,1.55],...(cedarCarpet?[]:[[h3RoadUse?6351:6220,-1.64,16,1.60]])]:[];
export const leafCoverAt=(z:number,u:number)=>leafBedAt(z,u,h3Repair?h3LeafBeds:map.leafBeds);
export function leafBedAt(z:number,u:number,beds=map.leafBeds){
 for(const [s,x,span,breadth] of beds){
  const t=(z-s)/span;
  if(Math.abs(t)>.96)continue;
  const mid=x+(x<0?-1:1)*(.45*t+.30*Math.sin(t*2.8+s*.07));
  if(Math.abs(u-mid)<breadth*(1-t*t)**.77*.83)return true;
 }
 return false;
}
export const watershedLevel=(z:number)=>94-.0106*z+.0072*Math.max(0,z-3500);
export function roadSurface(z:number,u:number,centerY=roadAtZ(z).y,heading=zMark(z).heading){

 if(integration && z>=map.detour[0] && z<=map.detour[1]){
  const local=integration.ford; const c=local.creek, y0=c.waterHead+local.y, a=c.approach;
  const x=roadAtZ(z).x-local.x-Math.cos(heading)*u, zz=z-local.z-Math.sin(heading)*u;
  const center=c.base+c.bend*Math.sin(zz/c.length)+.38*c.bend*Math.sin(zz/(c.length*.55));
  const widen=c.crossingWidth;const bonus=widen?widen.add*Math.max(...widen.centers.map((v:number)=>1-smooth((Math.abs(zz-v)-widen.full)/widen.fade))):0;
  const width=c.width*(1+.13*Math.sin(zz*.024)+.1*Math.sin(zz*.013))+bonus;
  const dist=Math.abs(x-center), water=y0-c.waterDrop*zz;
  if(z>=map.detour[0]&&z<=map.detour[1]){
   const r=Math.sin(zz*.37)*Math.cos(u*.89)*.044+Math.sin(zz*.14+u*.71)*.035;
   const rut=(-.026+.05*Math.cos(zz*.151))*Math.exp(-Math.pow((Math.abs(u)-2.13)/.73,2));
   const saturation=smooth((zz-a[0])/(a[1]-a[0]))*(1-smooth((zz-a[2])/(a[3]-a[2])));
   const dip=(1-smooth((dist-width*.64)/(width*.57)))*saturation;
   const h=Math.max(water-.205,water-.155+r*.36);
   const depression=(h-centerY)*dip;
   const emergence=saturation*(smooth((dist-width*.61)/(width*.43))*(1-smooth((dist-width*1.4)/(width*.6))));
   const ramp=smooth((z-map.detour[0])/23)*(1-smooth((z-map.detour[1]+32)/32));
   const terrain=centerY+ramp*(depression+r*(1-dip*.79)+rut+.09*emergence*Math.sin(zz*.22+u*.17));
   const depth=dist<width && dip>.05?water-terrain:0;
   if(depth>.012)return {label:'淺溪',loose:.99,drag:3.6,lift:terrain-centerY,audio:4,waterDepth:depth};
   const muddy=(saturation>.13&&(dist<width*1.9 || Math.sin(zz*.022)<.27)) || zz<355 || zz>1270;
   return {label:muddy?'泥石路':'礫石河灘',loose:muddy?.88:.79,drag:muddy?2.18:1.78,lift:terrain-centerY,audio:3};
  }
 }

 const [a,b,c,d]=map.wetZ;
 const wet=smooth((z-a)/(b-a))*(1-smooth((z-c)/(d-c)));
 const detour=z>=map.detour[0]&&z<=map.detour[1];
 const ford=z>=map.fordBed[0]&&z<=map.fordBed[1];
 const muddy=map.fordMud.some(([lo,hi])=>lo<=z&&z<=hi);
 const [r1,r2]=map.washedRoad;
 const washed=.80*smooth((z-r1)/75)*(1-smooth((z-r2+80)/80));
 const wetSide=smooth((-u-.3)/4.1);
 const rough=roughnessAt(z);
 const climb=smooth((z-6950)/100)*(1-smooth((z-7230)/100));
 const bumps=rough*(.047+.075*Number(detour))*(.62*Math.sin(z*.49+u*.93)+.38*Math.sin(z*.91-u*.75));
 const pool=mudWater(z,u);
 const original=u*crossfall(z)+bumps-.115*pool;
 // Grade independently of crossfall against the same downstream-sloped
 // water plane as the rendered watershed. The wide wet-track shoulders
 // cannot drop below the cap, even under worst-case bank and roughness.
 const water=watershedLevel(z-Math.sin(heading)*u)-centerY;
 const cut=wet*wetSide;
 const wetted=wet>0 && u<-.45;
 const graded=original+(water+.055-(.055+.19)*wetSide-original)*cut;
 const lift=wetted?Math.max(water-.205,graded):original;
 if(ford&&wet>.90&&water-lift>.025&&u<-2.4)return {label:'淺溪',loose:.99,drag:3.6,lift,audio:4,waterDepth:water-lift};
 if(ford&&pool>.24)return {label:'泥石積水',loose:.93,drag:2.3+pool*.65,lift,audio:4};
 if(ford&&u>2.25)return {label:muddy?'河床碎石泥':'碎石',loose:muddy?.92:.85,drag:2.3,lift,audio:3};
 if(detour)return {label:muddy?(pool>.24?'泥石與水窪':'碎石泥路'):ford?'河床砂':'粗碎石路',loose:ford?muddy?.83:.73:.88+climb*.12,drag:ford?muddy?1.85:1.4:2.25+climb*2.4+pool*.65,lift,audio:pool>.24?4:3};
 if(leafBedAt(z,u))return {label:'濕落葉',loose:Math.max(washed,.53),drag:.72,lift,audio:5};
 return {label:washed>.11?'濕柏油':rough>.30?'破損柏油':'柏油',loose:Math.max(washed,rough*.45),drag:rough*.5,lift,audio:0};
}
// The public road shares the approach and return, but keeps its own
// contour across the valley. The Blender deck is baked from this same path.
export function highwayCenter(z:number){
 const p=map.bypass, start=p[0][0], end=p.at(-1)![0], main=roadAtZ(z);
 if(z<=start||z>=end)return main;
 const i=p.findIndex(([k],i)=>i>0&&z<=k);
 const [a]=p[i-1],[b]=p[i],h=b-a,t=(z-a)/h;
 const prev=p[Math.max(0,i-2)],next=p[Math.min(p.length-1,i+1)];
 const A=i===1?roadAtZ(a):{x:p[i-1][1],y:p[i-1][2]};
 const B=i===p.length-1?roadAtZ(b):{x:p[i][1],y:p[i][2]};
 const derivative=(at:number,key:'x'|'y')=>(roadAtZ(at+.05)[key]-roadAtZ(at-.05)[key])/.1;
 const hermite=(l:number,r:number,m0:number,m1:number)=>mix(l,r,t*t*(3-2*t))+h*t*(1-t)*((1-t)*m0-t*m1);
 const bx=hermite(A.x,B.x,i===1?derivative(a,'x'):(B.x-prev[1])/(b-prev[0]),i===p.length-1?derivative(b,'x'):(next[1]-A.x)/(next[0]-a));
 const by=hermite(A.y,B.y,i===1?derivative(a,'y'):(B.y-prev[2])/(b-prev[0]),i===p.length-1?derivative(b,'y'):(next[2]-A.y)/(next[0]-a));
 return {x:bx,y:by,z};
}
export function bypassAt(z:number,u=0){
 const c=highwayCenter(z),a=highwayCenter(z-.5),b=highwayCenter(z+.5);
 const heading=Math.atan2(b.x-a.x,1),grade=(b.y-a.y)*Math.cos(heading);
 const x=c.x+u*Math.cos(heading),worldZ=z-u*Math.sin(heading);
 const main=roadAtZ(z),separate=smooth(Math.hypot(c.x-main.x,c.y-main.y)/5);
 const publicY=c.y+mix(roadSurface(z,-u).lift,.06,separate);
 // Match the unsealed running surface where the paths actually overlap.
 // This makes a grounded fork/rejoin without flattening the independent
 // civil carriageway above the valley or putting an asphalt lip over mud.
 const local=roadAtZ(worldZ),h=zMark(worldZ).heading;
 const lateral=(local.x-x)*Math.cos(h);
 const trackZ=worldZ+Math.sin(h)*lateral;
 const raceY=roadAtZ(trackZ).y+roadSurface(trackZ,lateral).lift;
 const merge=smooth((Math.abs(lateral)-ROAD_HALF-SHOULDER-.5)/6);
 if(integration){const inside=pavedHalf(trackZ)+widthAt(trackZ,"shoulder");const align=1-smooth((Math.abs(lateral)-inside-.35)/4.2);return {x,y:mix(publicY,raceY-.075,align),z:worldZ,heading,grade};}
 const boundary=worldZ>=map.detour[1]-110&&worldZ<=map.detour[1]+14;
 const atMouth=worldZ>=map.detour[0]-3&&worldZ<=map.detour[0]+83;
 const mergeHeight=atMouth?Math.max(publicY,mix(raceY+.008,publicY,merge)):publicY;
 return {x,y:boundary?mix(raceY,publicY,merge):mergeHeight,z:worldZ,heading,grade};
}
export function sample(s:number){
 let lo=0,hi=marks.length-1;
 while(hi-lo>1){const m=(lo+hi)>>1;if(marks[m].s<=s)lo=m;else hi=m;}
 const a=marks[lo],b=marks[hi],t=Math.max(0,Math.min(1,(s-a.s)/(b.s-a.s)));
 const z=mix(a.z,b.z,t),half=pavedHalf(z);
 let beat:typeof beats[number]=beats[0];for(const item of beats)if(z>=item.z)beat=item;
 return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z,heading:mix(a.heading,b.heading,t),bank:-Math.atan(crossfall(z)),
 curve:mix(a.curve,b.curve,t),grade:mix(a.grade,b.grade,t),half,leftHalf:half+fordLeftExtra(z),rightHalf:half,shoulder:widthAt(z,"shoulder"),lanes:wideRoad(z)>1.72?4:3,name:beat.name,beat:beat.key};
}
export const worldYaw=(heading:number)=>-heading;
export function point(s:number,lateral:number,lift=0){
 const p=sample(s),[dx,dy]=bridgeMotion(p.z);return [p.x-Math.cos(p.heading)*lateral+dx,p.y+roadSurface(p.z,lateral,p.y,p.heading).lift+lift+dy,p.z-Math.sin(p.heading)*lateral] as const;
}
/** The same shallow-water depth that determines tyre surface physics. */
export function fordWaterAt(s:number,lateral:number){
 const p=sample(s);
 if(p.z<map.detour[0]||p.z>map.detour[1])return 0;
 return roadSurface(p.z,lateral,p.y,p.heading).waterDepth??0;
}
export const curvatureAt=(s:number)=>sample(s).curve;
/** A local, smooth estimate of the physical turn around the car, in metres. */
export function mountainHairpin(s:number){
 const a=curvatureAt(s-10),b=curvatureAt(s),c=curvatureAt(s+10);
 const turn=(a*a+2*b*b+c*c)*.25;
 return smooth((Math.sqrt(turn)-.014)/.021);
}
