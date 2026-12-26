import {describe,expect,it,vi} from 'vitest';
import type {EngineSound} from '../src/sound';
import {mountStartLights} from '../src/wild-ridge-h1/start-lights';

function grid(){
 const label={textContent:''},root={hidden:true,querySelector:()=>label,dataset:{step:''}};
 const ctx={currentTime:3,state:'running',output:2.97,outputLatency:.25,baseLatency:.01,
  getOutputTimestamp:()=>({contextTime:ctx.output})};
 const sound={cueContext:ctx,update:vi.fn(),raceStartCue:vi.fn()};
 const lights=mountStartLights(root as unknown as HTMLElement,sound as unknown as EngineSound);
 lights.begin(0);
 const frame=(ms:number,gas=1,muted=false)=>lights.step(ms,1/60,gas,muted);
 return {root,ctx,sound,lights,frame};
}

describe('Wild Ridge starting lights',()=>{
 it('waits for actual output, even when the audio graph is running ahead',()=>{
  const {root,frame,ctx,sound,lights}=grid();
  for(const ms of [10,140,280])expect(frame(ms)).toBe(false);
  ctx.currentTime=3.42;
  expect(frame(420)).toBe(false);
  expect(root.dataset.step).toBe('3');
  expect(sound.raceStartCue).not.toHaveBeenCalled();
  ctx.output=3.10;
  expect(frame(520,.4)).toBe(true);
  expect(sound.update.mock.lastCall?.slice(0,3)).toEqual([0,0,.4]);
  expect(root.dataset.step).toBe('go');
  expect(sound.raceStartCue).toHaveBeenCalledExactlyOnceWith('GO','soft');
  lights.fade(940);expect(root.hidden).toBe(true);
 });
 it('bounds the wait for a blocked context and never schedules a late cue',()=>{
  const {ctx,frame,sound}=grid();
  ctx.state='suspended';
  for(const ms of [12,140,280,420,1000])expect(frame(ms)).toBe(false);
  expect(frame(1100)).toBe(true);
  expect(sound.raceStartCue).not.toHaveBeenCalled();
 });
 it('still shows the three lights in order on slow frames and honours mute',()=>{
  const {root,frame,sound}=grid();
  for(const [ms,value] of [[0,1],[330,2],[415,2],[430,3]]){
   expect(frame(ms,1,true)).toBe(false);expect(root.dataset.step).toBe(String(value));
  }
  expect(frame(525,1,true)).toBe(true);
  expect(sound.update).not.toHaveBeenCalled();expect(sound.raceStartCue).not.toHaveBeenCalled();
 });
 it('falls back to device latency if the output timestamp is unavailable',()=>{
  const {ctx,frame}=grid();
  Reflect.deleteProperty(ctx,'getOutputTimestamp');
  frame(12);frame(140);frame(280);
  ctx.currentTime=3.18;expect(frame(420)).toBe(false);
  ctx.currentTime=3.36;expect(frame(610)).toBe(true);
 });
});
