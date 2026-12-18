import {advanceCheckpoints,startCheckpointRace,type Clock} from '../arcade/race-rules.mjs';
import {checkpoints,finish} from './route';

const seconds=[70,53,44,54,20,57];
export const homewardGates=[...checkpoints,finish].map((at,i)=>({at,seconds:seconds[i]}));
export const overtakeSeconds=2;

export function homewardRace(entry=0){
 const clock=startCheckpointRace(homewardGates,entry);
 // Only the opening budget includes the standing start. A practice jump or
 // checkpoint retry starts from rest, even in the middle of the bridge sprint.
 if(entry>0){
  const {at,seconds}=clock.gates[clock.next],from=clock.gates[clock.next-1]?.at??0;
  clock.deadline=Math.max(8,Math.ceil(seconds*(at-entry)/(at-from))+6);
 }
 return clock;
}

// Bound physics too: even the last substep cannot coast past zero, reach
// the clamped finish late or pick up an expired overtake.
export function raceStep(clock:Clock,elapsed:number,remaining:number,untimed:boolean){
 if(clock.outcome!=='racing')return 0;
 return Math.min(1/120,remaining,untimed?Infinity:Math.max(0,clock.deadline-elapsed));
}

type Pass={id:number;time:number};
function award(clock:Clock,pass:Pass){
 clock.won.add(pass.id);
 clock.awards+=overtakeSeconds;
 clock.deadline+=overtakeSeconds;
}

export function advanceHomeward(clock:Clock,from:number,to:number,begin:number,end:number,pass:Pass|undefined,untimed:boolean){
 // Resolve a pass in the last fraction of a tick before applying the
 // carry cap or timing out. A tied gate goes first. No second lead award.
 if(untimed||!pass||clock.outcome!=='racing'||clock.won.has(pass.id))
  return advanceCheckpoints(clock,from,to,begin,end,[],untimed);
 const gate=clock.gates[clock.next].at;
 const crossing=to>=gate&&to>from?begin+(end-begin)*(gate-from)/(to-from):Infinity;
 const first=pass.time<crossing;
 if(first&&pass.time<clock.deadline)award(clock,pass);
 const event=advanceCheckpoints(clock,from,to,begin,end,[]);
 if(!first&&clock.outcome==='racing'&&pass.time<clock.deadline)award(clock,pass);
 return event;
}
