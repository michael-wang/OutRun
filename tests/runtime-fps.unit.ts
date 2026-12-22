import {expect,it,vi} from 'vitest';
import {setRuntimeFps} from '../src/runtime-fps';
import {mountRuntimeReadout} from '../src/runtime-readout';

it('uses strict thresholds on the shown FPS and clears warnings on recovery or missing samples',()=>{
 const value={textContent:''};
 const node={firstElementChild:value,dataset:{}} as unknown as HTMLElement;
 for(const [sample,shown,level] of [
  [null,'\u2014',undefined],[60,60,undefined],[30,30,undefined],[29,29,'low'],
  [20,20,'low'],[19,19,'warning'],[10,10,'warning'],[9,9,'critical'],
  [0,0,'critical'],[29.6,30,undefined],[9.2,9,'critical'],[NaN,'\u2014',undefined],
 ] as const){
  setRuntimeFps(node,sample);
  expect(value.textContent).toBe(String(shown));
  expect(node.dataset.level).toBe(level);
 }
});

it('starts fresh at the grid and on return, but counts slow driving frames',()=>{
 const value={textContent:''},fps={firstElementChild:value,dataset:{level:undefined}};
 let frame:FrameRequestCallback,loading:()=>void,visibility:()=>void;
 let now=0;
 const doc={
  hidden:false,documentElement:{},
  getElementById:(id:string)=>id==='drive-fps'?fps:{dataset:{}},
  addEventListener:(name:string,cb:()=>void)=>{if(name==='visibilitychange')visibility=cb;}
 };
 try{
  vi.stubGlobal('document',doc);
  vi.stubGlobal('performance',{now:()=>now});
  vi.stubGlobal('requestAnimationFrame',(cb:FrameRequestCallback)=>{frame=cb;});
  vi.stubGlobal('MutationObserver',class{
   constructor(cb:()=>void){loading=cb;}
   observe(el:unknown,options:MutationObserverInit){
    expect(el).toBe(doc.documentElement);
    expect(options.attributeFilter).toEqual(['data-loading']);
   }
  });
  mountRuntimeReadout();
  const tick=(ms:number)=>frame(now+=ms);
  loading!();tick(1000);
  expect(fps.dataset.level).toBe('critical');
  tick(790);loading!();
  expect(value.textContent).toBe('—');
  expect(fps.dataset.level).toBeUndefined();
  for(let i=0;i<43;i++)tick(20);
  expect(value.textContent).toBe('50');
  tick(900);
  expect(fps.dataset.level).toBe('critical');
  doc.hidden=true;visibility!();now+=60000;doc.hidden=false;visibility!();
  for(let i=0;i<43;i++)tick(20);
  expect(value.textContent).toBe('50');
 }finally{vi.unstubAllGlobals();}
});
