import doc from '../content/stages/coast/farm-puddles.json';
import {coastSurfaceAt} from './coast-surface-profile';

export type FarmPuddle=readonly [station:number,x:number,longRadius:number,wideRadius:number,bend:number,power?:number,taper?:number,bell?:number];
export const FARM_BASIN_MARGIN=1.65;
export function readFarmPuddles(data:{schemaVersion:number;coordinateSpace:string;puddles:readonly number[][]}){
 if(data.schemaVersion!==1||data.coordinateSpace!=='absolute-road-meters')throw Error('Invalid farm puddle document');
 let last=-Infinity;
 const rows:Required<FarmPuddle>[]=[];
 for(const row of data.puddles){
  const [s,x,r,w,k,power=3,taper=0,bell=0]=row;
  const edge=r*1.04; // Broad phase encloses all shaped wet edges.
  if(![5,8].includes(row.length)||!row.every(Number.isFinite)||s<=last||r<7||r>16||w<1.1||w>2.25||Math.abs(x)+Math.abs(k)*r+w*1.3>8.6||
    Math.abs(k)>.26||power<1.8||power>4||Math.abs(taper)>.24||Math.abs(bell)>.22||coastSurfaceAt(s-edge,undefined,x).gravel<.99||coastSurfaceAt(s+edge,undefined,x).gravel<.99)
   throw Error('Invalid or unpaved farm puddle at '+s);
  // Adjacent tyre ruts may share stations, but their wet corridors must stay distinct.
  for(const [at,px,pr,pw,pk] of rows){
   const lo=Math.max(s-edge,at-pr*1.04),hi=Math.min(s+edge,at+pr*1.04);
   if(lo>hi)continue;
   const gap=(d:number)=>x+(d-s)*k-(px+(d-at)*pk);
   if(gap(lo)*gap(hi)<=0||Math.min(Math.abs(gap(lo)),Math.abs(gap(hi)))<(w+pw)*1.29)
    throw Error("Overlapping farm puddles at "+at+" and "+s);
  }
  last=s;rows.push([s,x,r,w,k,power,taper,bell]);
 }
 return rows;
}
export const COAST_FARM_PUDDLES=readFarmPuddles(doc);
export function farmBasinSpans(rows:readonly FarmPuddle[]){
 const spans:{from:number;to:number;rows:FarmPuddle[]}[]=[];
 const starts=rows.map(row=>({from:row[0]-row[2]*FARM_BASIN_MARGIN,to:row[0]+row[2]*FARM_BASIN_MARGIN,row})).sort((a,b)=>a.from-b.from);
 for(const {from,to,row} of starts){
  const span=spans.at(-1);
  if(span&&from<=span.to){span.to=Math.max(span.to,to);span.rows.push(row);}
  else spans.push({from,to,rows:[row]});
 }
 return spans;
}
export const COAST_FARM_BASIN_SPANS=farmBasinSpans(COAST_FARM_PUDDLES);
export const COAST_FARM_MIRRORS=doc.mirrorStations.map(station=>{
 const puddle=COAST_FARM_PUDDLES.find(p=>p[0]===station);
 if(!puddle)throw Error('Missing rut reflection at '+station);
 return puddle;
});

function puddleEdge(d:number,x:number,[s,c,r,w,k,power=3,taper=0,bell=0]:FarmPuddle,detail=true){
 const u=(d-s)/r,t=Math.max(-1,Math.min(1,u));
 const v=((x-c-(d-s)*k)/w-bell*.52*Math.sin(t*3.1416))/(1+taper*t+bell*(.5-t*t));
 // Add the longitudinal taper to the width instead of making a blunt oval cap.
 const edge=Math.pow(Math.abs(u),power)+Math.abs(v);
 if(!detail)return edge;
 return edge+.045*Math.sin(u*11.8+v*4.1+(s%17)*.47)*Math.min(1,Math.hypot(u,v)*2)+.024*Math.sin(u*29.3-v*6.7);
}
export type FarmBasinFrame=(d:number)=>{position:{y:number};right:{y:number}};
const roadHeight=(sample:FarmBasinFrame,d:number,x:number)=>{const f=sample(d);return f.position.y+x*f.right.y;};
/** A level cap stays beneath the lowest rim, including the downhill side.
 * Check both banks and both ends at the same authored pocket. */
export function farmPuddleLevel(row:FarmPuddle,sample:FarmBasinFrame){
 const [s,x,r,w,k,power=3,taper=0,bell=0]=row;
 let lowest=Infinity;
 for(let i=0;i<3;i++){
  const d=s+(i-1)*r;
  for(const side of [-1,1])lowest=Math.min(lowest,roadHeight(sample,d,x+(d-s)*k+side*w*1.65));
 }
 for(const side of [-1,1]){
  const d=s+side*r*1.2;
  lowest=Math.min(lowest,roadHeight(sample,d,x+(d-s)*k));
 }
 return Math.min(roadHeight(sample,s,x)-.047,lowest-.014);
}
export function farmBasinHeight(d:number,x:number,row:FarmPuddle,base:number,level:number,pavementHalfWidth=Infinity){
 // Keep the reflective core flat. Feather the cut through the surrounding
 // mud so the wet outline follows the rut, not the slope of a raised rim.
 const edge=puddleEdge(d,x,row,false);
 const boundary=Number.isFinite(pavementHalfWidth)?1-smooth(pavementHalfWidth-1.,pavementHalfWidth,Math.abs(x)):1;
 const blend=(1-smooth(.94,2.19,edge))*boundary;
 return base+blend*(Math.min(base,level)-base);
}
const smooth=(a:number,b:number,x:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export function coastPuddleAt(d:number,x:number,rows:readonly FarmPuddle[]=COAST_FARM_PUDDLES){
 let water=0;
 for(const row of rows){
  if(Math.abs(d-row[0])>row[2]*1.04||Math.abs(x-row[1]-(d-row[0])*row[4])>row[3]*1.3)continue;
  water=Math.max(water,1-smooth(.87,1.01,puddleEdge(d,x,row)));
 }
 return water;
}
const f=(n:number)=>n.toFixed(4);

/** Visual suspension compression only: wheel contact stays on the real road.
 * Front then rear axle successively compress over the same wet boundary. */
export class CoastFarmSuspension{
 heave=0;
 pitch=0;
 reset(){this.heave=this.pitch=0;}
 update(distance:number,lateral:number,speed:number,dt:number){
  const axle=(d:number)=>(coastPuddleAt(d,lateral-.83)+coastPuddleAt(d,lateral+.83))*.5;
  const front=axle(distance+1.32),rear=axle(distance-1.32);
  const weight=smooth(0,12,speed);
  const heave=-.086*(front+rear)*.5, pitch=.026*(front-rear)*weight;
  const blend=1-Math.exp(-12*Math.min(.10,Math.max(0,dt)));
  this.heave+=(heave-this.heave)*blend;
  this.pitch+=(pitch-this.pitch)*blend;
 }
}
const {band,puddles:rainRows}=doc.rainApproach;
export const COAST_PAVEMENT_RAIN={band,puddles:rainRows.map(([d,x,r,w,k,p,t,b])=>[d,x,r,w,k,p,t,b] as const)};
if(band.length!==4||band.some((v,i)=>!Number.isFinite(v)||(i>0&&v<=band[i-1]))||COAST_PAVEMENT_RAIN.puddles.some(([d,x,r,w,k,p,t,b])=>![d,x,r,w,k,p,t,b].every(Number.isFinite)||d-r<band[1]||d+r>band[2]||coastSurfaceAt(d+r,undefined,x).gravel>0))throw Error("Invalid asphalt wet approach");
const wetCells=(rows:readonly Required<FarmPuddle>[])=>rows.map(([s,x,r,w,k,power,taper,bell])=>`if(abs(d-${f(s)})<${f(r*1.16)}&&abs(x-(${f(x)})-(d-${f(s)})*(${f(k)}))<${f(w*1.95)}){
  float edge=farmPuddleEdge(vec2(d,x),vec2(${f(s)},${f(x)}),vec2(${f(r)},${f(w)}),${f(k)},vec3(${f(power)},${f(taper)},${f(bell)}),${f((s%17)*.47)});
  wet=max(wet,vec2(1.-smoothstep(.71,1.015,edge+(sediment-.68)*.12),1.-smoothstep(.74,1.55,edge+(sediment-.68)*.53)));
 }`).join('\n ');
export const coastPuddleGLSL=`
float farmPuddleEdge(vec2 p,vec2 center,vec2 radii,float k,vec3 profile,float phase){
 float u=(p.x-center.x)/radii.x,t=clamp(u,-1.,1.);
 float v=((p.y-center.y-(p.x-center.x)*k)/radii.y-profile.z*.52*sin(t*3.1416))/(1.+profile.y*t+profile.z*(.5-t*t));
 float e=pow(abs(u),profile.x)+abs(v)+.045*sin(u*11.8+v*4.1+phase)*min(1.,length(vec2(u,v))*2.)+.024*sin(u*29.3-v*6.7);
 return e;
}
// Visual masks: a feathered water edge and a wider, irregular wet-mud bank.
// Wheel contact and the actual basin continue to use coastPuddleAt.
vec2 coastFarmWetness(float d,float x,float sediment){
 vec2 wet=vec2(0.);
 ${wetCells(COAST_FARM_PUDDLES)}
 return wet;
}
float coastRainBand(float d){
 return smoothstep(${f(band[0])},${f(band[1])},d)*(1.-smoothstep(${f(band[2])},${f(band[3])},d));
}
vec2 coastPavementWetness(float d,float x,float sediment){
 vec2 wet=vec2(0.);
 ${wetCells(COAST_PAVEMENT_RAIN.puddles)}
 return wet;
}
`;
