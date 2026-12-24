// Real-time Chrome timing at the game's output analyser. A JS controller
// cannot grant activation, so the browser receives an isolated test key.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const baseline=process.argv.includes('--baseline'),port=baseline?46189:46190;
const dir='test-results/evidence/ridge-h3-04-launch/';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=document-user-activation-required']});
const errors=[],runs=[];
try{
 for(const [start,mode] of [[3810,'full'],[3810,'ramp'],[0,'full'],[9200,'full']]){
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const buttons=Array.from({length:18},()=>({value:0,pressed:false}));
   const pad={id:'Launch',index:0,mapping:'standard',connected:true,axes:[0,0,0,0],buttons};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
   let meter,t0,ready=false;
   const create=AudioContext.prototype.createAnalyser;
   AudioContext.prototype.createAnalyser=function(){
    meter=create.call(this);
    this.addEventListener('statechange',()=>sample('audio'));
    return meter;
   };
   const buf=new Float32Array(256);
   function sample(event){
    if(t0===undefined)return;
    const d=window.ridgeH1,ctx=meter?.context,out=ctx?.getOutputTimestamp();
    meter?.getFloatTimeDomainData(buf);
    console.log('frame '+JSON.stringify({
     ms:Math.round(performance.now()-t0),event,rt:buttons[7].value,active:navigator.userActivation.isActive,
     phase:d.phase,s:d.s,speed:d.m.speed,elapsed:d.elapsed,signal:document.getElementById('lights')?.dataset.step,
     audio:ctx?.state,clock:ctx?.currentTime,out:out?.contextTime,latency:ctx?.outputLatency,
     peak:+Math.max(...buf.map(Math.abs)).toFixed(5)
    }));
   }
   function throttle(value){
    t0??=performance.now();buttons[7]={value,pressed:value>.5};sample('trigger');
   }
   for(const type of ['keydown','keyup'])addEventListener(type,e=>{
    if(e.code!=='KeyQ')return;
    e.stopImmediatePropagation();e.preventDefault();
    if(type==='keydown')throttle(1);
   },true);
   function observe(){
    if(!ready&&window.ridgeH1?.phase==='ready'){
     ready=true;
     if(location.search.includes('ramp'))throttle(.31);
     console.log('at grid');
    }
    sample('frame');requestAnimationFrame(observe);
   }
   requestAnimationFrame(observe);
  });
  const frames=[];
  p.on('console',m=>{if(m.text().startsWith('frame '))frames.push(JSON.parse(m.text().slice(6)));});
  const waitFor=text=>p.waitForEvent('console',{predicate:m=>m.text()===text});
  const grid=waitFor('at grid');
  await p.goto('http://127.0.0.1:'+port+'/?start='+start+'&'+mode);await grid;
  if(mode==='ramp')await p.waitForTimeout(180);
  await p.keyboard.press('q');
  await p.waitForTimeout(1450);await p.close();
  const first=frames.find(r=>r.peak>.002),move=frames.find(r=>r.elapsed>0),full=frames.find(r=>r.rt===1);
  assert.ok(move&&first&&full?.active,JSON.stringify(frames.at(-1)));
  const summary={start,mode,full:full.ms,firstPeak:first.ms,firstMotion:move.ms,lead:move.ms-first.ms,
   outputLead:Math.round(1000*(move.out-first.clock)),peakAtMotion:move.peak};
  runs.push({summary,frames});console.log(JSON.stringify(summary));
  if(!baseline){
   assert.ok(first.ms<move.ms&&first.s===start&&first.speed===0);
   assert.equal(move.signal,'go');assert.ok(move.speed>0&&move.s>start);
   assert.ok(summary.outputLead>0,'output clock must have crossed first non-silent sample');
   assert.ok(frames.filter(r=>r.ms<move.ms).every(r=>!r.elapsed&&r.s===start&&!r.speed));
   assert.ok(move.peak>.002&&move.ms<1200);
   assert.equal(frames.at(-1).signal,undefined);
  }
 }
 if(!baseline){
  // Check interruptions on the real trial, with live keyboard input.
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  p.on('pageerror',e=>errors.push(e.message));
  const phase=name=>p.waitForFunction(name=>window.ridgeH1?.phase===name,name,{timeout:15000});
  const state=()=>p.evaluate(()=>({...window.ridgeH1,hidden:document.getElementById('lights').hidden}));
  await p.goto('http://127.0.0.1:'+port+'/?start=3810');await phase('ready');
  for(const action of ['Escape','blur','KeyR']){
   await p.keyboard.down('w');await phase('launch');
   assert.equal((await state()).elapsed,0);
   if(action==='blur')await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
   else await p.keyboard.press(action);
   await p.keyboard.up('w');await p.waitForTimeout(560);
   const d=await state();
   assert.ok(d.hidden&&d.elapsed===0&&d.s===3810);
   if(action!=='KeyR'){assert.equal(d.phase,'paused');await p.keyboard.press('Escape');}
   await phase('ready');
  }
  // A tap may start the engine but must not continue applying throttle.
  await p.keyboard.press('w');await phase('playing');
  assert.equal((await state()).m.previousGas,0);
  await p.keyboard.down('w');await p.waitForTimeout(300);await p.keyboard.up('w');
  const driven=await state();assert.ok(driven.s>3810);
  await p.keyboard.press('Escape');await phase('paused');await p.keyboard.press('Escape');
  const resume=await state();
  assert.ok(resume.hidden&&resume.phase==='playing'&&resume.elapsed>=driven.elapsed);
  await p.close();
  console.log('Launch pause, blur, reset, throttle release and immediate resume passed');
 }
 assert.deepEqual(errors,[]);
}finally{
 await writeFile(dir+'launch-'+port+'.json',JSON.stringify({chrome:browser.version(),runs,errors},null,1));
 await browser.close();
}
