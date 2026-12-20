import {gzipSync} from 'node:zlib';
import {countryside} from './countryside';
import {islandLife} from './island-life';
import {isletArt} from './islet-art';
import {postcards} from './postcards';
import {Kit,type Label} from '../../src/homeward/kit';
import {island,outsidePlots,seaGate} from './island';
import {uplands} from './uplands';
import {fair} from './fair';
import {district} from './district';
import {links} from './links';
import {terrain} from './terrain';
import {settlements,vegetation,portLanes} from './settlement';
import {waterfront} from './waterfront';
import {hills,teaStreet} from './hills';
import {views} from './detail';
import {boats,bridges,trains} from './landmarks';
import {creek,waterLevel,waterWidth,land,shore,tideline,grazingLand} from './land';
import {point,under,tower,crossing,finish} from '../../src/homeward/route';
const tileSize=400;
export function bake(save:(name:string,data:string|Uint8Array)=>void){
 // Keep the raw surveys for tools and older browsers. Only the three large
 // full-journey downloads need compressed copies, never the individual tiles.
 const gzip:Record<string,number>={};
 function saveSurvey(name:string,values:Float32Array){
  const bytes=new Uint8Array(values.buffer,values.byteOffset,values.byteLength);
  save(name+'.bin',bytes);
  save(name+'.bin.gz',gzipSync(bytes));
  gzip[name]=bytes.byteLength;
 }
 const blocks=new Map<string,number[]>(),far:number[]=[],labels:Label[]=[];
 const detail=new Kit(v=>{
  const key=Math.floor(v[2]/tileSize)+'_'+Math.floor(-v[4]/tileSize);
  if(!blocks.has(key))blocks.set(key,[]);
  blocks.get(key)!.push(...v);
 },undefined,0,t=>labels.push(t));
 const accents=new Map<string,number[]>(),lettering:Label[]=[];
 const art=new Kit(v=>{
  const key=Math.floor(v[2]/tileSize)+'_'+Math.floor(-v[4]/tileSize);
  if(!accents.has(key))accents.set(key,[]);
  accents.get(key)!.push(...v);
 },undefined,0,t=>lettering.push(t));
 const main=new Kit(v=>far.push(...v),undefined,0,t=>labels.push(t));
 bridges(main,detail);boats(main,detail);trains(main,detail);
 settlements(main,detail,art);
 const wild=outsidePlots(detail);
 vegetation(outsidePlots(main),wild);views(wild,main);
 const boats07:number[]=[],ride:number[]=[];
 waterfront(main,detail,new Kit(v=>boats07.push(...v)));hills(detail);links(main,detail);district(main,detail);fair(main,detail,art,new Kit(v=>ride.push(...v)));uplands(main,detail);
 const {rotors,anchors}=island(main,detail);
 teaStreet(detail,art);
 postcards(art);isletArt(art);countryside(art);portLanes(art);islandLife(art);
 for(const key of accents.keys())if(!blocks.has(key))blocks.set(key,[]);
 // One checked survey for a whole run. Only the neighbouring tiles are
 // instantiated. Keep separate tile files for the earlier review modes.
 let cursor=0;
 const tiles=[...blocks].map(([key,v])=>{
  const [i,j]=key.split('_').map(Number);
  if(!v.every(Number.isFinite))throw new Error(key);
  save(key+'.bin',new Uint8Array(new Float32Array(v).buffer));
  const extra=accents.get(key);
  if(extra){
   if(!extra.every(Number.isFinite))throw new Error('Non-finite art '+key);
   save('art-'+key+'.bin',new Uint8Array(new Float32Array(extra).buffer));
  }
  const offset=cursor;
  cursor+=v.length+(extra?.length??0);
  return {key,offset,art:extra?.length,x:(i+.5)*tileSize,z:-(j+.5)*tileSize,count:v.length/12};
 });
 const survey=new Float32Array(cursor);
 for(const {key,offset,count} of tiles){
  survey.set(blocks.get(key)!,offset);
  const extra=accents.get(key);
  if(extra)survey.set(extra,offset+count*12);
 }
 saveSurvey('journey',survey);
 const wheelStart=far.length;far.push(...ride);
 const fleetStart=far.length;far.push(...boats07);
 saveSurvey('far',new Float32Array(far));
 const ground:number[]=[];
 for(let x=-4400;x<8000;x+=400)for(let n=-2800;n<9600;n+=400){
  const {vertices,triangles}=terrain(x,n);
  if(!vertices.length)continue;
  ground.push(vertices.length/5,triangles.length);
  for(let i=0;i<vertices.length;i+=5)ground.push(...vertices.slice(i,i+4));
  for(const t of triangles)ground.push(t);
 }
 // Tideline cuts apply to the shore mesh only. The arch is an independent
 // section above the water even where it overlaps the inlet in plan view.
 const shoreEnd=ground.length;
 seaGate(ground);
 const river=[];
 for(let x=-220;x<4460;x+=6)river.push([x,waterLevel(x)+.15,-creek(x),waterWidth(x)+1]);
 save('land.bin',new Uint8Array(new Float32Array(ground).buffer));
 for(let i=0;i<shoreEnd;){
  const count=ground[i++],indices=ground[i++];
  for(let j=0;j<count;j++,i+=4){
   const x=ground[i],n=-ground[i+2];
   ground[i+1]=grazingLand(x,n,ground[i+1]);
   const y=tideline(x,n,ground[i+1]);
   if(y<ground[i+1]-.05){
    ground[i+1]=y;
    ground[i+3]=ground[i]<0?0x887462:0xbeab8b;
   }
  }
  i+=indices;
 }
 saveSurvey('journey-land',new Float32Array(ground));
 save('atlas.json',JSON.stringify({wheelStart,fleetStart,tiles,labels,lettering,river,rotors,anchors,gzip}));
 console.log({slots:tiles.length,local:tiles.reduce((s,t)=>s+t.count,0),permanent:far.length/12,labels:labels.length,landMB:ground.length*4/1e6});
 for(const [s,d] of [[under,0],[crossing,0],[tower,0],[finish,0],[21728,100],[15150,0],[3910,0],[5700,0]]){
  const p=point(s,d);console.log(s,'road, ground, dry margin',p.y.toFixed(1),land(p.x,-p.z).toFixed(1),shore(p.x,-p.z).toFixed(1));
 }
}
