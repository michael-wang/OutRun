import {it,expect,vi} from 'vitest';
import {GamepadInput} from '../src/gamepad';
import {nextPaint} from '../src/car-paint-picker';

it('cycles paint in both directions',()=>{
 expect(nextPaint('pure-white',1)).toBe('seafoam-green');
 expect(nextPaint('pure-white',-1)).toBe('ferrari-red');
 expect(nextPaint('seafoam-green',1)).toBe('ferrari-red');

});

it('accepts held accelerator and steering immediately on resuming from OPTIONS',()=>{
 const pad:{connected:boolean;mapping:string;id:string;buttons:{pressed:boolean;value:number}[];axes:number[]}={
  connected:true,mapping:'standard',id:'Mock DS4',
  buttons:Array.from({length:18},()=>({pressed:false,value:0})),
  axes:[0,0],
 };
 const input={release:vi.fn(),press:vi.fn(),setAnalog:vi.fn()};
 const actions:string[]=[];
 const fakeStatus:Record<string,unknown>={hidden:true,textContent:'',setAttribute:()=>{}};
 vi.stubGlobal('document',{
  createElement:()=>({...fakeStatus}),
  querySelector:()=>({append:()=>{}}),
  getElementById:()=>null,
  hasFocus:()=>true,hidden:false,
 });
 vi.stubGlobal('window',{addEventListener:()=>{}});
 vi.stubGlobal('navigator',{getGamepads:()=>[pad]});
 try{
  const controller=new GamepadInput(input as any,action=>actions.push(action));
  pad.buttons[7]={pressed:true,value:1};pad.axes[0]=.6;
  controller.neutralize();controller.poll(true);
  expect(input.press).toHaveBeenCalledWith('pad:gas','gas');
  expect(input.setAnalog).toHaveBeenCalledWith('pad:axis',.6);
  controller.poll(false);
  pad.buttons[14]={pressed:true,value:1};controller.poll(false);
  expect(actions).toContain('left');
 }finally{vi.unstubAllGlobals();}
});
