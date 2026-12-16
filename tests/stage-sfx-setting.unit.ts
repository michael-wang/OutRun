import {afterEach,expect,it,vi} from 'vitest';
import {createStageSfxBus,readStageSfxLevel,saveStageSfxLevel} from '../src/stage-sfx-setting';

afterEach(()=>vi.unstubAllGlobals());

it('persists one effects level and leaves music preferences independent',()=>{
 const values=new Map([['outrun.musicLevel','0.45']]);
 vi.stubGlobal('localStorage',{
  getItem:(key:string)=>values.get(key)??null,
  setItem:(key:string,value:string)=>values.set(key,value),
 });
 expect(readStageSfxLevel()).toBe(1);
 saveStageSfxLevel(0);
 expect(readStageSfxLevel()).toBe(0);
 saveStageSfxLevel(.35);
 expect(readStageSfxLevel()).toBe(.25);
 expect(values.get('outrun.sfxLevel')).toBe('0.35');
 expect(values.get('outrun.musicLevel')).toBe('0.45');
 saveStageSfxLevel(-.5);
 expect(readStageSfxLevel()).toBe(0);
 values.set('outrun.sfxLevel','broken');
 expect(readStageSfxLevel()).toBe(1);
});

it('initialises the real effects gain before audio unlock and changes only that bus',()=>{
 const master={gain:{value:.35}};
 const gain={value:1,setTargetAtTime:vi.fn()},connect=vi.fn();
 const context={currentTime:12,createGain:()=>({gain,connect})};
 const effect=createStageSfxBus(context as unknown as BaseAudioContext,master as unknown as GainNode,.2);
 expect(gain.value).toBe(.2);
 expect(effect.bus.gain).toBe(gain);
 expect(connect).toHaveBeenCalledExactlyOnceWith(master);
 effect.setLevel(0);
 expect(gain.setTargetAtTime).toHaveBeenCalledExactlyOnceWith(0,12,.025);
 expect(master.gain.value).toBe(.35);
});
