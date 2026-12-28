import {it,expect} from 'vitest';
import {TrafficLanes} from '../src/traffic-lanes';
it('signals precede smooth adjacent moves, unsafe approaches postpone, and reset is deterministic',()=>{
 const run=(blocked=false)=>{const lanes=new TrafficLanes(1),a={id:0,distance:1000,speed:30,lateral:-1.75,signal:0,changing:false,unsignaled:false},rows=[];for(let t=0;t<20;t+=.05){lanes.update(t,[a],()=>7,{distance:blocked?960:880,lateral:-1.75,speed:blocked?60:30},()=>false);rows.push({...a,t});}return rows;};
 const a=run(),moving=a.find(r=>r.changing)!;expect(moving).toBeDefined();expect(a.some(r=>r.t<moving.t&&r.signal!==0)).toBe(true);for(let i=1;i<a.length;i++)expect(Math.abs(a[i].lateral-a[i-1].lateral)).toBeLessThan(.15);expect(run()).toEqual(a);expect(run(true).every(r=>!r.changing&&r.signal===0)).toBe(true);
 const lanes=new TrafficLanes(1);lanes.update(0,[{id:1,distance:100,speed:20,lateral:1.75}],()=>7,{distance:0,lateral:0,speed:0},()=>false);lanes.reset();expect(lanes.inspect()).toEqual([]);
});
