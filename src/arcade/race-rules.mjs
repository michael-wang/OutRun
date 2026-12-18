export function startCheckpointRace(gates,entry=0,start=0){
 const next=gates.findIndex(g=>g.at>entry);
 if(next<0)throw Error('Race entry must be before finish');
 const from=gates[next-1]?.at??start,gate=gates[next];
 const budget=Math.max(8,Math.ceil(gate.seconds*(gate.at-entry)/(gate.at-from)));
 return {gates,next,deadline:budget,outcome:'racing',awards:0,won:new Set(),events:[],rank:0};
}
// Interpolate the crossing inside a rendered frame. Equality at the deadline counts.
export function advanceCheckpoints(s,from,to,begin,end,rivals,untimed=false){
 if(s.outcome!=='racing')return;
 const gates=s.gates,gate=gates[s.next];
 const crossed=to>=gate.at&&from<gate.at;
 const fraction=crossed?(gate.at-from)/(to-from):1;
 const at=begin+(end-begin)*fraction;
 if(!untimed&&((crossed&&at>s.deadline+1e-8)||(!crossed&&end>=s.deadline))){
  s.outcome='timeout';
  const progress=end>begin?Math.max(0,Math.min(1,(s.deadline-begin)/(end-begin))):0;
  return {kind:'timeout',time:s.deadline,at:from+(to-from)*progress};
 }
 if(!crossed)return;
 const ahead=rivals.filter(r=>r.from+(r.to-r.from)*fraction<gate.at-1e-6);
 const finish=s.next===gates.length-1;
 let bonus=0;
 if(!finish&&!untimed)for(const r of ahead){if(s.awards+bonus<4&&!s.won.has(r.id)){s.won.add(r.id);bonus+=2;}}
 const event={kind:finish?'finish':'gate',gate:s.next+1,time:at,at:gate.at,bonus,rank:1+rivals.length-ahead.length};
 s.events.push(event);s.awards+=bonus;s.next++;
 if(finish){s.outcome='finish';s.rank=event.rank;}
 else if(!untimed){s.deadline=at+Math.min(6,Math.max(0,s.deadline-at))+gates[s.next].seconds+bonus;}
 return event;
}

/** Dissipate speed normal to the barrier; sustained contact is latched by the caller. */
export function barrierSpeedLoss(speed,closing){
 const normal=Math.max(0,closing),u=Math.max(0,Math.min(1,(normal/Math.max(1,speed)-.07)/.41));
 return Math.min(speed*.32,speed*.010+normal*(.38+.62*u*u*(3-2*u)));
}
