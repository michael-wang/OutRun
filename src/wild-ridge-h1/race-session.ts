import {startCheckpointRace} from '../arcade/race-rules.mjs';
import {stepPresentedCheckpoint} from '../arcade/checkpoint-hud';
import {touring} from '../touring';
import {playerHalf} from '../player-footprint';
import {newDrive,advanceDrive} from './drive';
import {finish,rim} from './route';
import {raceGates} from './stages';
import {newFleet,newDriver,advanceFleet,roster,dispatchAt,type Driver} from './traffic';
import {resolveTraffic} from './contact';

export function newRace(start=0){
 const drive=newDrive(start);
 drive.clock=startCheckpointRace(raceGates,start);
 // Standing starts near a gate need the same run-up allowance as the grid.
 if(start>0)drive.clock.deadline+=6;
 return {drive,fleet:newFleet(start,touring)};
}
export type Race=ReturnType<typeof newRace>;
type Presenter=Parameters<typeof stepPresentedCheckpoint>[0];
export function raceStep({drive:d,fleet}:Race,dt:number,axis:number,gas:number,brake:number,
 hud:Presenter,cue:(bonus:boolean)=>void){
 if(d.clock.outcome!=='racing')return;
 const {s,elapsed,m}=d,x=m.lateral;
 advanceDrive(d,dt,axis,gas,brake);
 advanceFleet(fleet,d,dt,touring);
 const hit=resolveTraffic(d,s,x,fleet,dt,brake?0:gas);
 const rivals=fleet.cars.filter(a=>a.rival);
 const event=stepPresentedCheckpoint(hud,cue,d.clock,s,d.s,elapsed,d.elapsed,
  rivals.map(a=>({id:a.id,from:a.from,to:a.s})));
 if(event&&event.kind!=='gate'){
  d.elapsed=event.time;d.s=event.at;
  if(event.kind==='timeout')m.speed=0;
 }
 let pass=false;
 for(const a of rivals)if(!a.passed&&d.s>a.s+playerHalf.z+a.halfZ){
  a.passed=true;pass=true;
 }
 return {event,hit,pass};
}

const route='ridge-12000-v2',previousRoute='ridge-12000-v1';
export function saveRace({drive,fleet}:Race){
 const {clock,...player}=drive;
 const {deadline,awards,next,won,events}=clock;
 return {route:fleet.legacy?previousRoute:route,player,clock:{deadline,awards,next,won:[...won],events},fleet};
}

const between=(x:number,min:number,max:number)=>Number.isFinite(x)&&x>=min&&x<=max;
// The local slot can contain a previous route or a partial write. Rebuild
// the immutable gates and vehicle dimensions from the current course.
function shape(value:unknown,template:object):boolean{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 return Object.entries(template).every(([key,t])=>{
  const v=(value as Record<string,unknown>)[key];
  return typeof t==='number'?Number.isFinite(v):typeof t==='boolean'?typeof v==='boolean':
   typeof t==='object'?shape(v,t):v===t;
 });
}
function validDriver(a:Driver,elapsed:number,next:number){
 if(!a||!Number.isInteger(a.id)||a.id<0||a.id>=next)return false;
 const spec=newDriver(a.id);
 if(!shape(a,spec)||a.kind!==spec.kind||a.rival!==spec.rival||touring&&a.rival||
    a.dir!==spec.dir||a.halfX!==spec.halfX||a.halfZ!==spec.halfZ||a.cruise!==spec.cruise||
    !between(a.s,-25,finish+175)||!between(a.speed,0,90)||Math.abs(a.x)>rim(a.s,Math.sign(a.x))||
    !between(a.vx,-20,20)||!between(a.yieldX,-24,24)||(a.line!==0&&a.line!==1)||a.hitAt>elapsed)return false;
 if(a.refuge!==undefined&&(a.dir>0||!between(a.refuge,-24,24)))return false;
 if([a.hornAt,a.blockedAt].some(t=>t!==undefined&&!between(t,0,elapsed)))return false;
 return a.crash===undefined||((a.kind==='bicycle'||a.kind==='motorcycle')&&a.crash&&
  between(a.crash.time,0,elapsed)&&between(a.crash.speed,0,30)&&between(a.crash.closing,0,140)&&Math.abs(a.crash.push)===1);
}
export function restoreRace(value:unknown,elapsed:number):Race|undefined{
 const v=value as ReturnType<typeof saveRace>|null;
 const legacy=v?.route===previousRoute;
 if(!v||(!legacy&&v.route!==route)||!v.clock||!v.fleet||!v.player)return;
 const {player,clock:c,fleet:f}=v;
 const race=newRace();
 // Pre-verge slots resume on full grip. Never accept injected steering gains.
 const p={...player,verge:player.verge===undefined?race.drive.verge:player.verge};
 if(!p.verge||!between(p.verge.inward,0,1)||!between(p.verge.loss,0,.101)||!between(p.verge.release,0,.101))return;
 if(!shape(p,saveRace(race).player)||p.start!==0||p.elapsed!==elapsed||elapsed<=0||
    !between(p.s,0,finish-.000001)||!between(p.m.speed,0,101)||Math.abs(p.m.lateral)>rim(p.s,Math.sign(p.m.lateral))||
    !Number.isInteger(p.gear.gear)||!between(p.gear.gear,1,6)||Math.abs(p.m.heading)>.95||
    !between(c.deadline,0,300)||!touring&&c.deadline<=elapsed||
    c.next!==raceGates.findIndex(g=>g.at>p.s)||!Array.isArray(c.events)||c.events.length!==c.next||
    c.events.some((e,i)=>!e||e.at!==raceGates[i].at||e.kind!=='gate'||e.gate!==i+1||!between(e.time,0,elapsed))||
    !Array.isArray(c.won)||c.won.length>2||new Set(c.won).size!==c.won.length||
    c.won.some(id=>typeof id!=='number'||roster[id]?.[1]!=='rival')||c.awards!==2*c.won.length||touring&&c.awards!==0||
    !Number.isInteger(f.next)||!between(f.next,0,roster.length)||!between(f.decision,0,elapsed+.1)||
    !Array.isArray(f.cars)||f.cars.length>f.next||f.cars.some(a=>!validDriver(a,elapsed,f.next))||
    new Set(f.cars.map(a=>a.id)).size!==f.cars.length)return;
 // Replay the small award ledger, not the drive. A valid slot cannot
 // grant a future duel, skip the rest of the fleet, or extend a deadline.
 let deadline=race.drive.clock.deadline,awards=0,last=0;
 for(const e of c.events){
  if(e.time<=last||!Number.isInteger(e.bonus)||e.bonus<0||e.bonus%2)return;
  if(touring){if(e.bonus!==0)return;}
  else{
   if(e.time>deadline+1e-8)return;
   deadline=e.time+Math.min(6,Math.max(0,deadline-e.time))+raceGates[e.gate].seconds+e.bonus;
  }
  awards+=e.bonus;last=e.time;
 }
 const at=(i:number)=>dispatchAt(i,legacy);
 if(Math.abs(c.deadline-deadline)>1e-7||awards!==c.awards||
    c.won.some(id=>!f.cars.some(a=>a.id===id&&a.rival))||
    f.next>0&&at(f.next-1)>p.s+542||f.next<roster.length&&at(f.next)<=p.s+540||
    !touring&&!f.cars.some(a=>a.id===0))return;
 const clock={...race.drive.clock,next:c.next,events:c.events,deadline:c.deadline,awards:c.awards,won:new Set(c.won)};
 const fleet={next:f.next,cars:f.cars,decision:f.decision};
 return {drive:{...p,clock},fleet:legacy?{...fleet,legacy:true}:fleet};
}
