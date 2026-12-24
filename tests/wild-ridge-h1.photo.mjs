// Private trial. Test the game's downloaded PNG, not a Playwright screenshot.
import {chromium} from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const {version}=JSON.parse(await readFile('package.json','utf8'));
const folder='test-results/evidence/ridge-h3-04-launch/photos/';
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'chrome'});
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},acceptDownloads:true});
 const errors=[],uploads=[],photos=[],downloads=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('Could not capture'))errors.push(m.text());});
 p.on('request',r=>{if(r.method()!=='GET')uploads.push(r.url());});
 p.on('download',d=>downloads.push(d.suggestedFilename()));
 await p.addInitScript(()=>{
  // Permission changes and writes are restricted to this disposable test origin.
  Object.defineProperty(window,'showDirectoryPicker',{value:async()=>{
   const root=await navigator.storage.getDirectory();
   return root.getDirectoryHandle('trial-photos',{create:true});
  }});
  Object.defineProperty(FileSystemDirectoryHandle.prototype,'queryPermission',{
   value:async()=>window.revoked?'prompt':'granted',
  });
  const buttons=Array.from({length:18},()=>({pressed:false,value:0}));
  const pad={id:'DualShock standard',index:0,connected:true,mapping:'standard',buttons,axes:[0,0,0,0]};
  window.key=(i,on)=>{buttons[i]={pressed:on,value:+on};};
  window.pad=pad;
  Object.defineProperty(navigator,'getGamepads',{value:()=>window.paired?[pad]:[]});
 });
 const key=(i,on)=>p.evaluate(([i,on])=>window.key(i,on),[i,on]);
 const phase=value=>p.waitForFunction(v=>window.ridgeH1?.phase===v,value);
 async function download(label,press){
  const before=downloads.length;
  const saved=p.waitForEvent('download',{timeout:12000});
  await press();
  const file=await saved,name=file.suggestedFilename();
  assert.ok(name.startsWith('極速漫遊_野脊線_')&&name.includes('km_v'+version+'_')&&name.endsWith('.png'),name);
  await file.saveAs(folder+label+'.png');
  const bytes=await readFile(folder+label+'.png');
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[1280,720]);
  assert.ok(bytes.length>100000,'expected populated game image');
  assert.equal(downloads.length,before+1);
  photos.push({label,name,bytes:bytes.length});
  console.log(label,name,bytes.length);
  return name;
 }
 await p.goto('http://127.0.0.1:46190/?start=3810');await phase('ready');
 await p.waitForTimeout(120);
 // The controller first becomes visible on this click. Hold it past encoding.
 const grid=await download('first',()=>p.evaluate(()=>{window.key(17,true);window.paired=true;}));
 assert.ok(grid.includes('3.81km'));
 await p.waitForTimeout(650);assert.equal(downloads.length,1);
 await key(17,false);await key(7,true);await phase('playing');
 await p.waitForFunction(()=>window.ridgeH1.s>3840);
 const at=await p.evaluate(()=>window.ridgeH1);
 await download('touchpad',()=>key(17,true));
 await p.waitForTimeout(450);await key(17,false);
 const after=await p.evaluate(()=>window.ridgeH1);
 assert.ok(after.s>at.s&&after.phase==='playing'&&after.m.previousGas>0);
 assert.equal(downloads.length,2);
 await key(9,true);await phase('paused');await key(9,false);await key(7,false);
 const paused=await p.evaluate(()=>window.ridgeH1);
 await download('paused',()=>key(17,true));await key(17,false);
 // L3 is free on an 18-button controller. Removing button 17 makes it the shutter.
 await key(10,true);await p.waitForTimeout(200);await key(10,false);await p.waitForTimeout(100);
 assert.equal(downloads.length,3);
 await p.evaluate(()=>window.pad.buttons.length=17);
 await download('l3',()=>key(10,true));await key(10,false);
 assert.equal((await p.evaluate(()=>window.ridgeH1)).elapsed,paused.elapsed);
 await p.click('#photo-help');await p.click('#tp-photo-folder');
 await p.waitForSelector('#tp-photo-default');
 await p.keyboard.press('F8');
 await p.waitForFunction(()=>document.querySelector('#race-photo-result').textContent.includes('已存入「trial-photos」'));
 const stored=await p.evaluate(async()=>{
  const root=await navigator.storage.getDirectory(),dir=await root.getDirectoryHandle('trial-photos');
  const list=[];for await(const f of dir.values())list.push([f.name,(await f.getFile()).size]);
  return list;
 });
 assert.equal(stored.length,1);assert.ok(stored[0][1]>100000);
 await p.evaluate(()=>window.revoked=true);
 await download('fallback',()=>p.keyboard.press('F8'));
 assert.match(await p.innerText('#race-photo-result'),/改用下載/);
 await p.click('#tp-photo-default');await p.waitForSelector('#tp-photo-default',{state:'hidden'});
 await p.keyboard.press('Escape');assert.equal((await p.evaluate(()=>window.ridgeH1)).phase,'paused');
 await p.click('#reset');await p.click('#accept');await phase('ready');
 await p.selectOption('#startAt','9200');
 const again=await download('camera',()=>p.click('#photo-button'));
 assert.ok(again.includes('9.20km'));
 assert.equal(downloads.length,6);assert.deepEqual(uploads,[]);assert.deepEqual(errors,[]);
 await writeFile(folder+'report.json',JSON.stringify({version,chrome:browser.version(),photos,stored,uploads,errors},null,2));
}finally{await browser.close();}
