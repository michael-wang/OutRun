// Exercise the shipping menu and stage with a real-time, simulated standard controller.
// Run with the local Vite development server. Only the development telemetry is read.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';

const tour=process.argv.includes('--tour');
const base=process.env.RIDGE_URL||'http://127.0.0.1:46196/';
const folder='test-results/evidence/ridge-race-02/'+(process.env.RIDGE_RUN||(tour?'tour':'race'));
await mkdir(folder,{recursive:true});
const init=await build({stdin:{resolveDir:process.cwd(),contents:`
 import {sample,turns,isSharp} from './src/wild-ridge-h1/route';
 import {pilot,racingPilot} from './tests/wild-ridge-h1.pilot.mjs';
 const controller=${tour?'pilot':'racingPilot(turns,isSharp)'};
 const K=Array.from({length:12200},(_,i)=>sample(i).k);
 const buttons=Array.from({length:18},()=>({pressed:false,touched:false,value:0}));
 const pad={id:'Wild Ridge QA',index:0,mapping:'standard',axes:[0,0,0,0],connected:true,buttons};
 window.horns=[];
 const start=OscillatorNode.prototype.start;
 OscillatorNode.prototype.start=function(...args){
  const hz=this.frequency.value;
  if(this.type==='custom'&&[414,508,319,398].includes(hz)){
   const d=window.mountainGreybox?.();
   if(d)window.horns.push({hz,state:this.context.state,s:d.drive.s,time:d.drive.elapsed});
  }
  return start.apply(this,args);
 };
 window.samples=[];window.frames=[];let next=0,previous,hits=0;
 Object.defineProperty(navigator,'getGamepads',{value:()=>{
  if(!window.go)return [];
  const d=window.mountainGreybox?.();
  if(!d)return [];
  const {s,m,elapsed}=d.drive;
  const {axis,gas,brake}=controller(s,m,K);
  pad.axes[0]=axis;
  for(const [i,value] of [[7,gas],[6,brake]])Object.assign(buttons[i],{pressed:!!value,touched:!!value,value});
  if(s>=next||d.drive.hits>hits){
   window.samples.push({s,x:m.lateral,kmh:m.speed*3.6,elapsed,hits:d.drive.hits,rail:d.drive.impact,gate:d.clock.next,
    time:d.clock.deadline-elapsed,views:[d.geometries,d.textures,d.triangles,d.calls],
    near:d.traffic.filter(a=>Math.abs(a.s-s)<125).map(a=>[a.id,a.s,a.x,a.speed,a.hitAt,a.kind,a.dir,a.hornAt])});
   if(s>=next)next+=20;hits=d.drive.hits;
  }
  return [pad];
 }});
 function frame(now){
  if(window.go&&window.mountainGreybox?.().phase==='playing'){
   if(previous)window.frames.push(now-previous);
   previous=now;
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);`},format:'iife',bundle:true,write:false});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror',e=>{console.log('pageerror',e.message);errors.push(String(e));});
page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url());});
page.on('console',msg=>{if(msg.type()==='error'){console.log(msg.text().slice(0,320));errors.push(msg.text());}});
const shot=name=>page.screenshot({path:folder+'/'+name+'.jpg',quality:89});
try{
 await page.addInitScript({content:init.outputFiles[0].text});
 await page.goto(base);
 await page.locator('button[data-stage=canyon]').click();
 await page.locator(tour?'#start-tour':'#start-race').click();
 await page.waitForFunction(()=>window.mountainGreybox?.().phase==='ready',undefined,{timeout:60000});
 await page.locator('#game-loading').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.playerCar),tour?'Mandarin-SUN-062-R7':'Swallow62-R7');
 await shot('grid');
 await page.evaluate(()=>window.go=true);
 await page.waitForFunction(()=>window.mountainGreybox().drive.s>0,undefined,{timeout:5000});
 const start=Date.now();
 for(const s of [340,520,647,690,737,860,1230,1440,1582,1616,1760,2100,2210,2243,2272,2480,2750,3080,3520,3840,4010,4230,4400,4710,5310,5475,5600,5890,6250,6317,6420,6690,6790,7130,7460,7840,8080,8440,8780,8900,9040,9240,9520,9760,10030,10400,10462,10502,10750,10980,11027,11127,11210,11750,11920]){
  await page.waitForFunction(at=>{const d=window.mountainGreybox();return d.drive.s>=at||d.phase==='timeout';},s,{timeout:35000});
  const status=await page.evaluate(()=>{const d=window.mountainGreybox();return [d.phase,d.drive.hits,d.drive.elapsed,d.clock.deadline-d.drive.elapsed];});
  console.log(s,...status);
  if(status[0]==='timeout')break;
  await shot(s);
 }
 await page.waitForFunction(()=>['finish','timeout'].includes(window.mountainGreybox().phase),undefined,{timeout:25000});
 const wall=(Date.now()-start)/1000;
 await shot('result');
 const report=await page.evaluate(()=>{
  const f=window.frames.sort((a,b)=>a-b),r=window.mountainGreybox();
  return {result:r.drive,phase:r.phase,count:f.length,p50:f[Math.floor(f.length*.5)],p95:f[Math.floor(f.length*.95)],
   p99:f[Math.floor(f.length*.99)],max:f.at(-1),samples:window.samples,horns:window.horns,
   rankings:Object.keys(localStorage).filter(k=>k.includes('.ridge12.')),saves:Object.keys(localStorage).filter(k=>k.includes('race-checkpoint'))};
 });
 console.log({phase:report.phase,hits:report.result.hits,wall,p95:report.p95,errors});
 await writeFile(folder+'/report.json',JSON.stringify({...report,wall,chrome:browser.version(),errors},null,2));
 assert.deepEqual(errors,[]);
 assert.equal(report.phase,'finish');
 assert.equal(report.result.clock.next,6);
 assert.equal(report.saves.length,0);
 assert.equal(report.rankings.length,tour?0:1);
 assert.ok(Math.abs(report.result.elapsed-wall)<wall*.05);
} catch(e){await shot('failure');throw e;}finally{await browser.close();}
