import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {musicSettings,PauseAudio,ramp} from '../src/arcade/pause-audio';

function setup(noFilter=false){
 const param=(value=1)=>({value,cancelScheduledValues:vi.fn(),setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),exponentialRampToValueAtTime:vi.fn()});
 const node=()=>({connect:vi.fn(),disconnect:vi.fn()});
 const filter={...node(),frequency:param(),Q:param()};
 const ctx={state:'running',currentTime:5,sampleRate:48000,createGain:()=>({...node(),gain:param()}),
  createBiquadFilter:()=>{if(noFilter)throw Error('No filter');return filter;},
  addEventListener:vi.fn(),removeEventListener:vi.fn()};
 const mix=new PauseAudio(),target=node();
 const graph=mix.attach(ctx as unknown as AudioContext,target as unknown as AudioNode);
 const silence=vi.fn();
 mix.menu(silence);
 return {mix,ctx,filter,graph,silence,target};
}
beforeEach(()=>{vi.useFakeTimers();vi.stubGlobal('window',globalThis);});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});

it('keeps a pending automatic resume retryable by the first throttle gesture after iframe focus',()=>{
 const {mix,ctx}=setup();
 const resume=vi.fn(()=>new Promise<void>(()=>{}));
 Object.assign(ctx,{state:'suspended',resume});
 const listeners=new Map<string,(e:{isTrusted:boolean})=>void>();
 const target={hidden:false,addEventListener:(name:string,cb:(e:{isTrusted:boolean})=>void)=>listeners.set(name,cb)};
 vi.stubGlobal('window',target);
 vi.stubGlobal('document',target);
 vi.stubGlobal('navigator',{userActivation:{isActive:true}});
 mix.watch(new AbortController().signal,()=>false,()=>{});
 listeners.get('focus')!({isTrusted:true});
 listeners.get('pageshow')!({isTrusted:true});
 expect(resume).toHaveBeenCalledOnce();
 listeners.get('keydown')!({isTrusted:true});
 expect(resume).toHaveBeenCalledTimes(2);
 mix.dispose();
});

it('restores the approved pause mix without overwriting personal tuning',()=>{
 expect(musicSettings()).toEqual({
  lowpass:true,volume:60,cutoff:900,q:.7,preview:1.5,enter:.35,leave:.5,fadeOut:.15,fadeIn:.25,
 });
 expect(musicSettings({volume:30}).volume).toBe(30);
});

it('keeps the player level separate, opens the filter at Nyquist and waits to release road voices',()=>{
 const {mix,graph,filter,silence}=setup();
 expect(graph.music.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(.6,5.35);
 expect(filter.frequency.exponentialRampToValueAtTime).toHaveBeenLastCalledWith(900,5.35);
 expect(filter.Q.value).toBe(.7);
 expect(graph.drive.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0,5.15);
 vi.advanceTimersByTime(130);expect(silence).not.toHaveBeenCalled();
 vi.advanceTimersByTime(50);expect(silence).toHaveBeenCalledOnce();
 mix.resume();
 expect(graph.drive.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(1,5.25);
 expect(filter.frequency.exponentialRampToValueAtTime).toHaveBeenLastCalledWith(24000,5.5);
 expect(graph.music.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(1,5.5);
});
it('extends a held preview, rearms the timeout on input and cancels it on direct resume',()=>{
 const {mix,graph,silence}=setup();
 mix.preview(true);vi.advanceTimersByTime(3000);expect(mix.listening).toBe(true);
 mix.preview();vi.advanceTimersByTime(1200);mix.preview();vi.advanceTimersByTime(1499);
 expect(mix.listening).toBe(true);vi.advanceTimersByTime(1);expect(mix.listening).toBe(false);
 mix.preview();mix.resume();vi.runAllTimers();
 expect(graph.music.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(1,5.085);
 expect(silence).toHaveBeenCalledOnce();
});
it('does not silence the engine after a rapid resume and cancels previews on teardown',()=>{
 const {mix,graph,silence,filter}=setup();
 mix.resume();
 for(let i=0;i<12;i++){mix.menu(silence);vi.advanceTimersByTime(50);mix.resume();}
 vi.runAllTimers();expect(silence).not.toHaveBeenCalled();
 mix.menu(silence);mix.preview();mix.dispose();
 expect(vi.getTimerCount()).toBe(0);
 for(const node of [graph.drive,graph.music,filter])expect(node.disconnect).toHaveBeenCalledOnce();
});
it('falls back to native gain ramps without a filter, including zero length transitions',()=>{
 const {mix,graph,target}=setup(true);
 expect(graph.music.connect).toHaveBeenCalledWith(target);
 mix.tune({...mix.settings,volume:0,enter:0});
 mix.compare(false);
 expect(graph.music.gain.setValueAtTime).toHaveBeenLastCalledWith(0,5);
 mix.reset();expect(graph.music.gain.setValueAtTime).toHaveBeenLastCalledWith(1,5);
});
it('anchors a reversed ramp at the current intrinsic value on older browsers',()=>{
 const param={value:.44,cancelScheduledValues:vi.fn(),setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn()};
 ramp(param as unknown as AudioParam,7,1,.25);
 expect(param.cancelScheduledValues).toHaveBeenCalledWith(7);
 expect(param.setValueAtTime).toHaveBeenCalledWith(.44,7);
 expect(param.linearRampToValueAtTime).toHaveBeenCalledWith(1,7.25);
});
it('bounds saved settings and ignores corrupt values',()=>{
 expect(musicSettings({cutoff:-80,enter:Infinity,volume:120,q:NaN,lowpass:false})).toEqual(
  {...musicSettings(),cutoff:200,volume:100,lowpass:false});
});
