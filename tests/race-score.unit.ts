import {expect,it,vi} from 'vitest';
import {raceScore} from '../src/arcade/race-score.mjs';

it('keeps the whole song intact across districts and resumes the exact paused phase',async()=>{
 const param=()=>({value:0,setTargetAtTime:vi.fn(),cancelScheduledValues:vi.fn(),setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn()});
 const makeGain=()=>({gain:param(),connect:vi.fn(),disconnect:vi.fn()});
 const source=()=>({connect:vi.fn(),disconnect:vi.fn(),start:vi.fn(),stop:vi.fn(),loop:false,loopStart:0,loopEnd:0});
 const first=source(),second=source(),third=source();
 const audio={currentTime:0,createGain:makeGain,createBufferSource:vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second).mockReturnValueOnce(third),
  decodeAudioData:vi.fn().mockResolvedValue({duration:132})};
 const fetchMock=vi.fn().mockResolvedValue({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});
 vi.stubGlobal('fetch',fetchMock);
 try{
  const music=raceScore(audio as unknown as AudioContext,makeGain() as unknown as GainNode,'/test.ogg','music',.6,null);
  music.start();await vi.waitFor(()=>expect(music.state().musicPlaying).toBe(true));
  expect(first.loop).toBe(true);expect(first.loopStart).toBe(0);expect(first.loopEnd).toBe(132);
  audio.currentTime=42.5;music.scene(3);
  expect(audio.createBufferSource).toHaveBeenCalledTimes(1);
  expect(music.state().offset).toBe(42.5);
  music.pause();audio.currentTime=52.5;
  expect(music.state().offset).toBe(42.5);expect(music.state().musicPlaying).toBe(false);
  music.resume();expect(second.start).toHaveBeenCalledWith(52.5,42.5);
  audio.currentTime=150;expect(music.state().offset).toBe(8);
  music.start();expect(third.start).toHaveBeenCalledWith(150,0);
  music.reset();
  expect(music.state()).toMatchObject({musicPlaying:false,offset:0,active:false});
  expect(third.stop).toHaveBeenCalledWith();
  expect(fetchMock).toHaveBeenCalledOnce();
  music.dispose();
 }finally{vi.unstubAllGlobals();}
});
