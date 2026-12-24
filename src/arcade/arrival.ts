/** The rendered road continues 600 m beyond the timing line. Slow finishes stop
 * sooner rather than accelerating to reach the usual 50 m salute. */
export function createArrival(speed:number,available:number){
 const entry=Math.max(0,speed);
 const length=Math.min(50,Math.max(0,available),entry*2);
 return {entry,length,duration:entry>0?2*length/entry:0,age:0};
}
export function stepArrival(a:ReturnType<typeof createArrival>,dt:number){
 a.age=Math.min(a.duration,a.age+Math.max(0,dt));
 const u=a.duration?a.age/a.duration:1;
 return {offset:a.length*u*(2-u),speed:a.entry*(1-u),stopped:u>=1};
}

const namespaces={ridge12:'outrun.mountain.ridge12.v1.finish.',coast:'outrun.coast.9800.standing.v2.finish.',city:'outrun.city.7110.standing.v2.finish.',mountain:'outrun.mountain.wild-ridge.v1.finish.','mountain-wild-ridge-r0':'outrun.mountain.wild-ridge.r0.finish.'};
type Store=Pick<Storage,'length'|'key'|'getItem'|'setItem'|'removeItem'>;
function rows(store:Store,prefix:string){
 const rows:{key:string;seconds:number}[]=[];
 for(let i=0;i<store.length;i++){
  const key=store.key(i);if(!key?.startsWith(prefix))continue;
  const seconds=Number(store.getItem(key));
  if(Number.isFinite(seconds)&&seconds>0)rows.push({key,seconds});
 }
 return rows.sort((a,b)=>a.seconds-b.seconds||a.key.localeCompare(b.key));
}
/** Separate run keys avoid overwriting another tab's finish. Return the podium
 * as it stood before this crossing. Old save / other stage keys are untouched. */
export function previousTimesFor(stage:keyof typeof namespaces,time:number|null,storage?:Store){
 const prefix=namespaces[stage];
 try{
  const store=storage??localStorage,previous=rows(store,prefix).slice(0,3).map(row=>row.seconds);
  if(time!==null&&Number.isFinite(time)&&time>0){
   const id=Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('-');
   store.setItem(prefix+id,String(time));
   for(const row of rows(store,prefix).slice(3))store.removeItem(row.key);
  }
  return previous;
 }catch{return [];}
}
