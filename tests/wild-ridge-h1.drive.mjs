// Start npm run trial:ridge first. Real-time desktop smoke drive with simulated analogue inputs.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';

const h1=process.argv.includes('--h1'),h2=process.argv.includes('--h2'),last=process.argv.includes('--finish');
const recover=process.argv.includes('--recover');
const attack=process.argv.includes('--line');
const folder='test-results/evidence/ridge-h3-04-launch/'+(h1?'h1/':h2?'h2/':'')+
 (attack?'line-':'')+(recover?'recovery-':process.argv.includes('--review')?'review-':'')+(last?'arrival':'full');
// Push onto alternate shoulders under real frame timing, then return to
// ordinary steering. Only the simulated stick is overridden, never the car.
const swerves=recover?[[1100,-1],[5320,1],[5990,-1],[6950,1],[7890,-1],[11400,1]]
 .filter(([at])=>!last||at>=10630):[];
const points=[
 65,125,190,250,325,400,450,510,560,600,675,725,820,895,980,1035,1110,1190,1320,1370,
 1460,1520,1540,1610,1690,1790,1870,1960,1985,2090,2140,2240,2340,2430,2550,2600,2660,2710,2760,2810,2860,2930,
 3000,3100,3200,3290,3350,3420,3460,3500,3540,3580,3610,3620,3640,3660,3685,3710,3740,
 3760,3785,3810,3840,3890,3960,4010,4060,4110,4150,4190,4225,4270,4290,4320,4340,
 4360,4385,4395,4405,4415,4425,4430,4435,4445,4470,4500,4540,4580,4620,4655,4690,4710,
 4730,4750,4780,4810,4850,4910,4960,4990,5050,5100,5160,5210,5260,5350,5450,5530,5660,5680,5740,5840,5930,6070,
 5960,6000,6030,6100,6120,6160,6200,6240,6280,6310,6340,6372,6420,6480,6510,6530,6580,6650,
 6720,6770,6810,6840,6870,6900,6940,6990,7030,7060,7110,7140,7180,7220,7280,7390,7440,7540,
 7650,7740,7800,7880,7910,7940,7990,8040,8090,8140,8190,8240,8280,8320,8370,8400,8440,8480,
 8520,8580,8600,8640,8670,8710,8740,8760,8780,8800,8820,8850,8870,8900,8920,8940,8965,8985,9000,9020,9030,
 9050,9070,9120,9160,9220,9240,9300,9340,9400,9500,9570,9630,9700,9720,9760,9780,9820,9860,9900,9950,9980,10010,10050,10090,
 10140,10200,10250,10300,10395,10460,10500,10650,10740,10800,10860,10880,10900,10920,10940,10960,10970,11040,11100,11180,11220,11290,11360,
 11440,11490,11580,11620,11680,11700,11760,11810,11860,11885,11900,11935,11965,11985,
];
for(const [at] of swerves)for(const x of [at+100,at+132])if(!points.includes(x))points.push(x);
points.sort((a,b)=>a-b);
await mkdir(folder,{recursive:true});
const init=await build({stdin:{resolveDir:process.cwd(),contents:`
 import {sample,turns,isSharp} from './src/wild-ridge-h1/route';
 import {pilot,racingPilot} from './tests/wild-ridge-h1.pilot.mjs';
 const controller=${attack?'racingPilot(turns,isSharp)':'pilot'};
 const K=Array.from({length:12200},(_,i)=>sample(i).k);
 const buttons=Array.from({length:17},()=>({pressed:false,touched:false,value:0}));
 const pad={id:'H1-QA',index:0,mapping:'standard',axes:[0,0,0,0],connected:true,buttons};
 window.samples=[];window.frames=[];
 const swerves=${JSON.stringify(swerves)};window.corrections=[];
 let next=${last?10630:0},previous;
 Object.defineProperty(navigator,'getGamepads',{value:()=>{
  const d=window.ridgeH1;
  if(d?.phase==='finished'){
   window.go=false;pad.axes[0]=0;
   for(const i of [6,7])Object.assign(buttons[i],{pressed:false,touched:false,value:0});
  }else if(d&&window.go){
   const {axis,gas,brake}=controller(d.s,d.m,K);
   pad.axes[0]=axis;
   if(swerves.length&&d.s>=swerves[0][0]){
    const [at,side]=swerves.shift();
    window.corrections.push({at,side,start:d.elapsed,peak:0,kmh:d.m.speed*3.6});
   }
   const turn=window.corrections.at(-1);
   if(turn&&d.elapsed-turn.start<4){
    if(d.elapsed-turn.start<1.16)pad.axes[0]=turn.side;
    turn.peak=Math.max(turn.peak,turn.side*d.m.lateral);
    turn.returnX=d.m.lateral;
   }
   for(const [i,value] of [[7,gas],[6,brake]])Object.assign(buttons[i],{pressed:!!value,touched:!!value,value});
   if(d.s>=next){window.samples.push(d);next+=50;}
  }
  return [pad];
 }});
 function record(now){
  if(window.go&&window.ridgeH1?.phase==='playing'){
   if(previous)window.frames.push(now-previous);
   previous=now;
  }
  requestAnimationFrame(record);
 }
 requestAnimationFrame(record);`},format:'iife',bundle:true,write:false});
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage({viewport:{width:1280,height:720}});
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url());});
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
const shot=name=>page.screenshot({path:folder+'/'+name+'.jpg',quality:89});
try{
 await page.addInitScript({content:init.outputFiles[0].text});
 await page.goto('http://127.0.0.1:46190/?phase='+(h1?'h1':h2?'h2':'h3')+'&start='+(last?10630:0));
 await page.waitForFunction(()=>window.ridgeH1?.phase==='ready');
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.playerCar),'Swallow62-R7');
 assert.match(await page.title(),h1?/H1 第八版/:h2?/H2 第五版/:/H3 山上人家/);
 await shot('grid');
 await page.evaluate(()=>window.go=true);
 await page.waitForFunction(()=>window.ridgeH1.phase==='playing',{timeout:4000});
 const start=Date.now();
 for(const s of points.filter(s=>!last||s>10630)){
  await page.waitForFunction(x=>window.ridgeH1.s>=x,s,{timeout:35000});
  await shot(String(s));console.log(s,await page.evaluate(()=>[window.ridgeH1.hits,window.ridgeH1.fps]));
 }
 await page.waitForFunction(()=>window.ridgeH1.phase==='finished');
 const wall=(Date.now()-start)/1000;
 await shot('finish');
 const report=await page.evaluate(()=>{
  const f=window.frames.slice().sort((a,b)=>a-b);
  return {result:window.ridgeH1,corrections:window.corrections,count:f.length,p50:f[Math.floor(f.length*.5)],p95:f[Math.floor(f.length*.95)],
   p99:f[Math.floor(f.length*.99)],max:f.at(-1),samples:window.samples};
 });
 console.log({...report,samples:undefined,wall,errors});
 await writeFile(folder+'/report.json',JSON.stringify({...report,wall,chrome:browser.version(),errors},null,2));
 assert.deepEqual(errors,[]);
 assert.equal(report.result.s,12000);
 assert.equal(report.result.gates,6);
 assert.equal(report.result.start,last?10630:0);
 assert.ok(Math.abs(report.result.elapsed-wall)<wall*.04);
 assert.equal(report.result.hits,0);
 assert.equal(report.corrections.length,swerves.length);
 for(const turn of report.corrections){
  assert.ok(turn.peak>8,'Did not reach the shoulder at '+turn.at);
  assert.ok(Math.abs(turn.returnX)<6.8,'Did not recover at '+turn.at);
 }
 await page.click('#retry');
 const after=await page.evaluate(()=>window.ridgeH1);
 assert.equal(after.s,last?10630:0);
 assert.equal(after.phase,'ready');
}finally{await browser.close();}
