import surfaceData from '../content/stages/coast/road-surfaces.json';

export type CoastRoadSurface=Readonly<{id:string;start:number;end:number;blend:number}&
 ({material:'gravel';entry?:'pavement-end'}|{material:'concrete';jointSpacing:number})>;
type SurfaceDocument={schemaVersion:number;coordinateSpace:string;sections:readonly {
 id:string;material:string;start:number;end:number;blend:number;jointSpacing?:number;entry?:string
}[]};

/** The same validated bands are sampled by the view/effects and compiled into the road shader. */
export function readCoastRoadSurfaces(data:SurfaceDocument):readonly CoastRoadSurface[]{
 if(data.schemaVersion!==1||data.coordinateSpace!=='absolute-road-meters')throw Error('Unknown Coast surface format');
 const ids=new Set<string>();let previousEnd=0;
 return data.sections.map(row=>{
  const {id,material,start,end,blend,jointSpacing,entry}=row;
  if(!id||ids.has(id)||![start,end,blend].every(Number.isFinite)||start<previousEnd||blend<=0||end-start<=blend*2)
   throw Error('Invalid or overlapping Coast surface: '+id);
  previousEnd=end;ids.add(id);
  const base={id,start,end,blend};
  if(material==='gravel'&&(entry===undefined||entry==='pavement-end'))return {...base,material,entry};
  if(material==='concrete'&&entry===undefined&&jointSpacing!==undefined&&Number.isFinite(jointSpacing)&&jointSpacing>2)
   return {...base,material,jointSpacing};
  throw Error('Unknown Coast material or spacing: '+id);
 });
}

export const COAST_ROAD_SURFACES=readCoastRoadSurfaces(surfaceData);
/** The main pavement ends in an asymmetric, broken edge. A wider analysis
 * envelope keeps the dust, audio and geometric pebbles aligned with its shape. */
export const COAST_GRAVEL_EDGE_REACH=14;
export const coastGravelEdgeGLSL=`
float coastPavementOffset(float x){
 return min(abs(x)*.64,6.4)+clamp(x,-11.,11.)*.34+
  1.35*(sin(x*.72+.5)-sin(.5))+.72*sin(x*2.65)+.32*sin(x*6.2);
}
float coastGravelOffset(float x){return 1.5*sin(x*.88)+.55*sin(x*2.15);}
`;
export function coastGravelOffset(x:number,entry?:'pavement-end'){
 if(entry!=='pavement-end')return 1.5*Math.sin(x*.88)+.55*Math.sin(x*2.15);
 return Math.min(Math.abs(x)*.64,6.4)+Math.max(-11,Math.min(11,x))*.34+
  1.35*(Math.sin(x*.72+.5)-Math.sin(.5))+.72*Math.sin(x*2.65)+.32*Math.sin(x*6.2);
}
const smooth=(a:number,b:number,x:number)=>{
 const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);
};
function band(station:number,{start,end,blend}:CoastRoadSurface){
 return smooth(start,start+blend,station)*(1-smooth(end-blend,end,station));
}
export function coastSurfaceAt(station:number,sections=COAST_ROAD_SURFACES,lateral=0){
 let gravel=0,concrete=0,joint=0;
 for(const section of sections){
  if(station<section.start-COAST_GRAVEL_EDGE_REACH)break;
  const d=section.material==='gravel'?station+coastGravelOffset(lateral,section.entry):station;
  if(d<section.start||d>section.end)continue;
  const weight=band(d,section);
  if(section.material==='gravel')gravel=Math.max(gravel,weight);
  else{
   const phase=(station-section.start)/section.jointSpacing;
   const jointDistance=Math.abs(phase-Math.round(phase))*section.jointSpacing;
   concrete=weight;joint=weight*(1-smooth(.09,.85,jointDistance));
  }
 }
 return {gravel,concrete,joint};
}

export function coastSurfaceRide(station:number,speed:number,gravel:number,joint:number){
 const motion=smooth(3,55,speed);
 if(!motion||(!gravel&&!joint))return {heave:0,pitch:0};
 return {
  heave:motion*(gravel*(.024*Math.sin(station*1.15)+.009*Math.sin(station*2.7))+.018*joint),
  pitch:motion*(gravel*(.009*Math.cos(station*1.05)+.004*Math.sin(station*2.2))+.006*joint),
 };
}

/** Visual-only road response shared by the player and Coast traffic. */
export function coastVehicleRide(station:number,lateral:number,speed:number){
 const {gravel,joint}=coastSurfaceAt(station,undefined,lateral);
 return coastSurfaceRide(station,speed,gravel,joint);
}
