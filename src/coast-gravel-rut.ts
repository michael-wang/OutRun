const smooth=(a:number,b:number,v:number)=>{
 const t=Math.min(1,Math.max(0,(v-a)/(b-a)));
 return t*t*(3-2*t);
};
// Worn paths are not lanes. A farm truck and lighter vehicles drive different
// lines, leave different gauges and wander where the road dries out.
const paths=[
 {x:-5.45,gauge:.91,phase:.42,strength:.78,drift:.67},
 {x:-.55,gauge:.77,phase:2.51,strength:1,drift:.9},
 {x:4.37,gauge:.85,phase:4.77,strength:.88,drift:.82},
] as const;
export function gravelRutAt(station:number,x:number){
 let track=0,lip=0;
 for(const p of paths){
  const phase=p.phase,s=station;
  const center=p.x+p.drift*Math.sin(s*.031+phase)+.27*Math.sin(s*.071-phase)+.085*Math.sin(s*.249+phase);
  const gauge=p.gauge+.079*Math.sin(s*.048+phase);
  const nx=x-center;
  const d=Math.abs(Math.abs(nx)-gauge-.05*Math.sin(s*.085+nx*4.4));
  const wear=p.strength*smooth(.16,.69,.56+.26*Math.sin(s*.103+2.3*phase)+.21*Math.sin(s*.249+nx*4.0)+.18*Math.sin(s*.031-phase));
  const width=.20+.09*Math.sin(s*.082+phase)*Math.sin(s*.168+nx*6);
  track=Math.max(track,wear*(1-smooth(width*.36,width*1.48,d)));
  lip=Math.max(lip,wear*smooth(width*.65,width*1.4,d)*(1-smooth(width*1.62,width*2.4,d)));
 }
 return {track,lip};
}
const gl=(v:number)=>Number.isInteger(v)?v.toFixed(1):String(v);
export const gravelRutGLSL=`
vec2 coastOneMudPath(float s,float x,float centerX,float baseGauge,float phase,float strength,float drift){
 float center=centerX+drift*sin(s*.031+phase)+.27*sin(s*.071-phase)+.085*sin(s*.249+phase);
 float gauge=baseGauge+.079*sin(s*.048+phase),nx=x-center;
 float d=abs(abs(nx)-gauge-.05*sin(s*.085+nx*4.4));
 float wear=strength*smoothstep(.16,.69,.56+.26*sin(s*.103+2.3*phase)+.21*sin(s*.249+nx*4.)+.18*sin(s*.031-phase));
 float w=.20+.09*sin(s*.082+phase)*sin(s*.168+nx*6.);
 return wear*vec2(1.-smoothstep(w*.36,w*1.48,d),smoothstep(w*.65,w*1.4,d)*(1.-smoothstep(w*1.62,w*2.4,d)));
}
vec2 coastMudTracks(float station,float x){
 vec2 r=vec2(0.);
 ${paths.map(p=>`r=max(r,coastOneMudPath(station,x,${[p.x,p.gauge,p.phase,p.strength,p.drift].map(gl).join(',')}));`).join('\n ')}
 return r;
}
`;
