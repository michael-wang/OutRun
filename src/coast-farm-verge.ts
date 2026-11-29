import {COAST_ROAD_SURFACES} from './coast-surface-profile';

/** Only authored end-of-seal farm lanes receive the rural roadside kit.
 * Ordinary quarry or beach experiments with gravel keep their own roadside. */
const farmBands=COAST_ROAD_SURFACES.filter(s=>s.material==='gravel'&&s.entry==='pavement-end');
export const coastFarmVergeAt=(d:number)=>farmBands.some(s=>d>=s.start&&d<s.end);
export function coastFarmVergeRanges(start:number,end:number,farm:boolean):[number,number][]{
 if(end<=start)return [];
 const cuts=[start,end,...farmBands.flatMap(s=>[s.start,s.end]).filter(d=>d>start&&d<end)].sort((a,b)=>a-b);
 return cuts.slice(1).flatMap((b,i)=>b>cuts[i]&&coastFarmVergeAt((cuts[i]+b)/2)===farm?[[cuts[i],b]]:[]);
}
export const farmSwaleCenter=(d:number)=>12.04+.26*Math.sin(d*.067)+.13*Math.sin(d*.144);
