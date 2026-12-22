import {afterEach,expect,it,vi} from 'vitest';
import {prepareTireRoll} from '../src/arcade/prepare-tire-roll';
import {MATERIALS,tireRollSample,tireRollVoice,type TireSamples} from '../src/arcade/tire-roll-audio';

let job:TestWorker;
class TestWorker {
 constructor(){job=this;}
 postMessage=vi.fn();
 terminate=vi.fn();
 onmessage!:(event:{data:TireSamples})=>void;
 onerror!:(event:{preventDefault:()=>void})=>void;
}
function fixture(){
 const buffers:Float32Array[]=[];
 const node=()=>({connect(){},start(){},gain:{}});
 const context={
  sampleRate:24000,createGain:node,createBufferSource:node,
  createBuffer:(_:number,n:number)=>{
   const data=new Float32Array(n);buffers.push(data);
   return {getChannelData:()=>data};
  }
 } as unknown as BaseAudioContext;
 return {context,buffers,play:()=>tireRollVoice(context,{} as AudioNode)};
}
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

it('hands the four transferred samples to the matching context once',async()=>{
 vi.stubGlobal('Worker',TestWorker);
 const a=fixture(),b=fixture();
 const ready=prepareTireRoll(a.context,new AbortController().signal);
 expect(job.postMessage).toHaveBeenCalledWith(a.context.sampleRate);
 const data=Object.fromEntries(MATERIALS.map((key,i)=>[key,new Float32Array([i+1])])) as TireSamples;
 job.onmessage({data});
 await ready;
 expect(job.terminate).toHaveBeenCalledOnce();
 b.play();a.play();a.play();
 expect(a.buffers.slice(0,4)).toEqual(Object.values(data));
 for(const [i,key] of MATERIALS.entries()){
  const expected=tireRollSample(key,a.context.sampleRate);
  expect(a.buffers[4+i].buffer).toEqual(expected.buffer);
  expect(b.buffers[i].buffer).toEqual(expected.buffer);
 }
});

it.each(['error','abort','timeout','unsupported','blocked'])('settles loading on %s',async reason=>{
 vi.useFakeTimers();
 const abort=new AbortController();
 vi.stubGlobal('Worker',reason==='unsupported'?undefined:reason==='blocked'?class{constructor(){throw Error('blocked');}}:TestWorker);
 const ready=prepareTireRoll(fixture().context,abort.signal);
 if(reason==='error')job.onerror({preventDefault(){}});
 if(reason==='abort')abort.abort();
 if(reason==='timeout')vi.advanceTimersByTime(6000);
 await ready;
 if(reason!=='unsupported'&&reason!=='blocked')expect(job.terminate).toHaveBeenCalledOnce();
 expect(vi.getTimerCount()).toBe(0);
});
