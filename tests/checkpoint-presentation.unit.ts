import {expect,it} from 'vitest';
import {checkpointAward} from '../src/arcade/checkpoint-hud';
import {advanceCheckpoints,startCheckpointRace} from '../src/arcade/race-rules.mjs';
import {playCheckpointCue} from '../src/arcade/checkpoint-audio';

it('attributes the actual deadline change to the checkpoint and bonus separately',()=>{
 const clock=startCheckpointRace([{at:100,seconds:10},{at:200,seconds:13}]);
 const previous=clock.deadline;
 const e=advanceCheckpoints(clock,90,110,7,9,[{id:'R',from:45,to:65}])!;
 if(e.kind!=='gate')throw Error('expected gate');
 expect(checkpointAward(e,previous,clock.deadline)).toEqual({gate:1,seconds:13,bonus:2});
 expect(checkpointAward({...e,bonus:0},30,26.5)).toEqual({gate:1,seconds:-3.5,bonus:0});
});

it('schedules a checkpoint ascent once, then a different rival fanfare only when awarded',()=>{
 const play=(state:string,bonus:boolean|'overtake')=>{
  const starts:{type:string;frequency:number;time:number}[]=[];
  const context={state,currentTime:2,createGain:()=>({gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},disconnect(){}}),createOscillator:()=>{
   const voice={type:'',frequency:{value:0},connect(){},disconnect(){},start(time:number){starts.push({type:voice.type,frequency:voice.frequency.value,time});},stop(){}};
   return voice;
  }};
  playCheckpointCue(context as unknown as AudioContext,{} as AudioNode,bonus);return starts;
 };
 const base=play('running',false),both=play('running',true);
 expect(base.map(s=>s.type)).toEqual(['triangle','triangle','triangle']);
 expect(both.slice(0,3)).toEqual(base);
 expect(both.slice(3).every(s=>s.type==='square'&&s.time>base.at(-1)!.time)).toBe(true);
 expect(both).toHaveLength(6);
 const pass=play('running','overtake');
 expect(pass.map(s=>s.frequency)).toEqual(both.slice(3).map(s=>s.frequency));
 expect(pass[0].time).toBe(2);
 expect(play('suspended',true)).toEqual([]);
});
