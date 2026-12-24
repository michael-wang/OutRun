// Local Chrome test. Observe the game's existing output analyser, including
// before the first activation. A Playwright evaluate can itself grant one.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';

const url='http://127.0.0.1:46190/?start=';
const folder='test-results/evidence/ridge-h3-04-launch/';
await mkdir(folder,{recursive:true});
const b=await chromium.launch({headless:true,channel:'chrome',args:['--autoplay-policy=document-user-activation-required']});
const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:true});
const errors=[],readings=[];
p.on('pageerror',e=>errors.push(e.message));
try{
 await p.addInitScript(()=>{
  const make=AudioContext.prototype.createAnalyser,meters=[];
  AudioContext.prototype.createAnalyser=function(){
   const node=make.call(this);meters.push(node);return node;
  };
  const buttons=Array.from({length:17},()=>({pressed:false,value:0}));
  const pad={buttons,index:0,id:'Audio QA',connected:true,mapping:'standard',axes:[0,0,0,0]};
  const params=new URL(location.href).searchParams;
  if(params.get('start')==='3810')buttons[7]={pressed:true,value:1};
  if(params.has('ramp')){
   buttons[7]={pressed:false,value:.31};
   // A JS gamepad cannot grant browser activation. Use a real test key but
   // swallow both events before any game listener can see them. Only the
   // changed trigger and the browser activation are observable to the game.
   for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
    if(e.code!=='KeyQ')return;
    e.preventDefault();e.stopImmediatePropagation();
    buttons[7]={pressed:true,value:1};
   },true);
  }
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
  let resumes=0;
  const resume=AudioContext.prototype.resume;
  AudioContext.prototype.resume=function(){resumes++;return resume.call(this);};
  setInterval(()=>{
   const d=window.ridgeH1;
   if(!d)return;
   const a=meters[0],buf=new Float32Array(a?.fftSize??256);
   a?.getFloatTimeDomainData(buf);
   const bounds=document.getElementById('mute').getBoundingClientRect();
   console.log('sound:'+JSON.stringify({s:d.s,wet:d.wet,phase:d.phase,contexts:meters.length,resumes,
    x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2,
    activated:navigator.userActivation.hasBeenActive,caption:document.getElementById('mute').textContent,
    state:a?.context.state,peak:Math.max(...buf.map(Math.abs))}));
  },100);
 });
 const wait=async (stage,test)=>{
  const m=await p.waitForEvent('console',{predicate:m=>m.text().startsWith('sound:')&&test(JSON.parse(m.text().slice(6)))});
  const row={stage,...JSON.parse(m.text().slice(6))};
  console.log(stage,Math.round(row.s),row.state,row.peak,row.caption);
  readings.push(row);assert.ok(row.contexts<=1);
  return row;
 };
 const audible=(label)=>wait(label,r=>r.phase==='playing'&&r.peak>.002&&r.state==='running'&&r.caption==='聲音開');
 const quiet=(label,caption)=>wait(label,r=>r.caption===caption&&r.peak<.0001);
 // No page evaluation or input between initial navigation and first sample.
 for(const how of ['ramp','key','button']){
  const init=wait('controller '+how,r=>r.phase==='playing'&&r.s>3810.1);
  await p.goto(url+3810+(how==='ramp'?'&ramp':''));const before=await init;
  assert.equal(before.activated,false);
  if(before.state==='suspended'){
   assert.equal(before.caption,'點此開聲');
   assert.equal(before.peak,0);
  }
  if(how==='ramp')await p.keyboard.press('q');
  else if(how==='key')await p.keyboard.press('ArrowLeft');
  else if(before.state==='suspended'){
   // Locating a selector can activate the page before pointerdown. Use a
   // raw press held across frames and verify release doesn't re-mute.
   await p.mouse.move(before.x,before.y);await p.mouse.down();
   await p.waitForTimeout(230);await p.mouse.up();
  }
  const dry=await audible('dry road '+how);
  assert.ok(dry.s<4200);assert.equal(dry.wet,0);
  if(how==='ramp'){
   assert.ok(dry.s<3820&&dry.activated);
   const held=await wait('hold RT',r=>r.s>3825);
   assert.equal(held.resumes,dry.resumes);
   assert.ok(held.resumes<=2);
  }
  await p.keyboard.press('m');await quiet('mute','已靜音');
  await p.keyboard.press('ArrowRight');await quiet('still muted','已靜音');
  await p.click('#mute');await audible('restore');
  await p.keyboard.press('Escape');
  await wait('pause',r=>r.phase==='paused'&&r.peak<.0001);
 }
 for(const [n,kind] of [[1040,'keyboard'],[5180,'touch'],[9200,'keyboard']]){
  await p.goto(url+n);await wait('grid',r=>r.phase==='ready'&&r.s===n);
  if(kind==='touch')await p.tap('[data-control=gas]');
  else await p.keyboard.down('w');
  const r=await audible(kind);assert.ok(r.s>=n&&r.s<n+50);
  await p.keyboard.up('w');
  await p.keyboard.press('r');await p.click('#accept');
  await p.selectOption('#startAt','10630');
  await p.keyboard.down('ArrowUp');const retry=await audible('reselected');await p.keyboard.up('ArrowUp');
  assert.ok(retry.s>=10630&&retry.s<10680);
 }
 assert.deepEqual(errors,[]);
 await writeFile(folder+'sound.json',JSON.stringify({readings,errors},null,2));
}finally{await b.close();}
