// Exercise a running trial. Keyboard, mouse and controller simulation are separate tests.
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const h1=process.argv.includes('--h1'),h2=process.argv.includes('--h2');
const url='http://127.0.0.1:46190/'+(h1?'?phase=h1&':h2?'?phase=h2&':'?');
const folder='test-results/evidence/ridge-h3-04-launch/'+(h1?'h1/':h2?'h2/':'');
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const p=await browser.newPage({viewport:{width:1280,height:720}});
const snap=name=>p.screenshot({path:folder+name+'.jpg',quality:88});
try{
 const errors=[];
 p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
 p.on('pageerror',err=>errors.push(String(err)));
 p.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url())});
 const state=()=>p.evaluate(()=>window.ridgeH1);const press=key=>p.keyboard.press(key);
 const nav=async n=>{await p.goto(url+'start='+n);
 await p.waitForFunction(()=>window.ridgeH1?.phase==='ready');assert.equal((await state()).start,n);};
 await nav(3810);
 assert.match(await p.title(),h1?/H1 第八版/:h2?/H2 第五版/:/H3 山上人家/);
 const store=await p.evaluate(()=>({...localStorage}));const rows=[],views=new Map();
 for(let i=0;i<2;i++)for(let n of [0,1040,1940,3290,3810,5180,7900,8150,9200,10630]){
  await p.selectOption('#startAt',String(n));
 await p.waitForTimeout(90);
  const r=await state();assert.equal(r.s,n);assert.equal(r.phase,'ready');assert.equal(r.elapsed,0);
  rows.push([n,r.geometries,r.textures]);
  if(!h1){
   // Revisit the same sky, slopes and road, excluding the HUD and car.
   const view=await p.screenshot({clip:{x:350,y:95,width:580,height:275}});
   if(i)assert.ok(views.get(n).equals(view),'Light changed on returning to '+n);
   else views.set(n,view);
  }
 }
 // After visiting every section, cycling the same starts reuses the scene.
 assert.deepEqual(rows[19].slice(1),rows[9].slice(1));
 await p.selectOption('#startAt','9200');
 if(h1)assert.equal(await p.isVisible('#compare'),false);
 else for(const phase of (h2?['h3','h2']:['h2','h3'])){
  await Promise.all([
   p.waitForURL(u=>u.searchParams.get('phase')===phase&&u.searchParams.get('start')==='9200'),
   p.click('#compare')
  ]);
  await p.waitForFunction(()=>window.ridgeH1?.phase==='ready');
  assert.match(await p.title(),phase==='h2'?/H2 第五版/:/H3 山上人家/);
  assert.equal((await state()).s,9200);
 }
 await p.click('#pause');assert.equal((await state()).phase,'paused');
 await press('Escape');assert.equal((await state()).phase,'ready');
 await p.keyboard.down('w');
 await p.waitForTimeout(950);
 await p.keyboard.down('a');
 await p.waitForTimeout(190);assert.ok((await state()).m.steering<0);
 await p.keyboard.up('a');
 await p.keyboard.up('w');const before=await state();
 await p.keyboard.down('s');
 await p.waitForTimeout(250);
 await p.keyboard.up('s');assert.ok((await state()).m.speed<before.m.speed);
 await press('r');assert.equal(await p.evaluate(()=>document.activeElement.id),'cancel');const saved=await state();
 await press('r');
 await p.waitForTimeout(320);assert.equal((await state()).elapsed,saved.elapsed);
 await press('Enter');
 await p.waitForTimeout(100);
 assert.equal((await state()).s,saved.s);assert.equal((await state()).phase,'paused');
 await snap('check-pause');
 await p.click('#resume');
 await p.keyboard.down('ArrowUp');
 await p.waitForTimeout(600);
 await p.keyboard.up('ArrowUp');assert.ok((await state()).elapsed>saved.elapsed);
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal((await state()).phase,'paused');
 await p.click('#retry');
 await p.click('#accept');assert.equal((await state()).s,9200);
 await p.click('#mute');
 await p.mouse.move(...await p.locator('[data-control=gas]').evaluate(g=>{const r=g.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}));
 await p.mouse.down();
 await p.waitForTimeout(780);
 await p.mouse.up();
 assert.ok((await state()).m.speed>2);
 await press('Escape');
 await p.click('#reset');
 await p.click('#accept');assert.equal((await state()).s,0);
 assert.deepEqual(await p.evaluate(()=>({...localStorage})),store);
 for(let n of [1040,1940,3290,7900,8150,9200,10630])await nav(n);
 assert.deepEqual(errors,[]);
 console.log('Keyboard, mouse pedals, pause/cancel/retry, jumps, direct starts, focus loss and storage passed',rows);
 await writeFile(folder+'controls.json',JSON.stringify({rows,errors,keyboard:true,mouse:true,pause:true,storage:true,compare:!h1,matchedViews:views.size}));
}finally{await browser.close();}
