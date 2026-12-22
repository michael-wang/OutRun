import {test,expect,type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
const {version}=JSON.parse(readFileSync('package.json','utf8'));

test.use({isMobile:true,hasTouch:true,viewport:{width:732,height:329},serviceWorkers:'block'});

async function pauseCoast(page:Page){
 await page.goto('/');
 await page.locator('#boot-enter').tap();
 await page.locator('button[data-stage=coast]').tap();
 await page.locator('#start-race').tap();
 await page.locator('[data-gas-ready]').waitFor({timeout:95000});
 await page.locator('#game-loading').waitFor({state:'hidden'});
 await page.locator('#touch [data-control=gas]').tap();
 await page.locator('.race-hud-actions [aria-label="暫停"]').tap();
}

for(const secure of [false,true])test('tilt help for '+(secure?'missing sensor API':'HTTP')+' keeps the race paused and touch available',async({page})=>{
 const saved=JSON.stringify({enabled:true,angles:[3,6,8,16,25],smoothing:25,center:4,leveling:63});
 await page.addInitScript(({secure,saved})=>{
  Object.defineProperty(window,'isSecureContext',{value:secure});
  Object.defineProperty(window,'DeviceOrientationEvent',{value:undefined});
  localStorage.setItem('outrun.tilt.T1',saved);
 },{secure,saved});
 const q=(id:string)=>page.locator('#'+id);
 await pauseCoast(page);
 const timer=page.locator('[data-cp-time]'),frozen=await timer.textContent();
 const help=async()=>{
  await expect(q('tp-tilt-reason')).toBeVisible();
  await expect(q('tp-tilt-reason')).toContainText(secure?'不支援方向感測器':'HTTP 網址');
  await expect(q('tp-tilt-help-back')).toBeFocused();
  await expect(q('tp-tilt-tip')).toContainText('方向條');
  expect(await q('trip-pause-dock').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight)).toBe(true);
 };
 for(const [width,height] of [[568,320],[691,262],[915,412]]){
  await page.setViewportSize({width,height});
  await q('tp-steering').tap();await help();
  if(process.env.UI_EVIDENCE)await page.screenshot({path:process.env.UI_EVIDENCE+'/help-'+secure+'-'+width+'.png'});
  await q('tp-tilt-help-back').tap();
  await expect(q('tp-steering')).toBeFocused();
  await expect(q('tp-steering')).not.toBeChecked();
 }
 await q('tp-tilt').tap();await help();
 await q('tp-tilt-help-settings').tap();
 await expect(q('tilt-touch')).toHaveAttribute('aria-pressed','true');
 await expect(q('tilt-point-2')).toHaveValue('8');
 await q('tilt-enable').tap();await help();
 await expect(q('tp-tilt-help-settings')).toBeHidden();
 await q('tp-tilt-help-back').tap();
 await expect(q('tilt-enable')).toBeFocused();
 await q('tilt-back').tap();
 await expect(q('tp-tilt')).toBeFocused();
 expect(await page.evaluate(()=>localStorage.getItem('outrun.tilt.T1'))).toBe(saved);
 expect(await timer.textContent()).toBe(frozen);
 await q('tp-resume').tap();
 await expect(q('steering-strip')).toBeVisible();
});

test('an unresponsive sensor offers touch only after a manual request',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(screen.orientation,'angle',{get:()=>90});
  window.addEventListener('deviceorientation',event=>{if(event.isTrusted)event.stopImmediatePropagation();});
 });
 const q=(id:string)=>page.locator('#'+id);
 await pauseCoast(page);
 await q('tp-steering').tap();
 await expect(q('tp-tilt-reason')).toBeVisible();
 await expect(q('tp-tilt-reason')).toContainText('尚未收到');
 await expect(q('tp-tilt-help-settings')).toBeHidden();
 await expect(q('tp-tilt-help-touch')).toBeInViewport({ratio:1});
 if(process.env.UI_EVIDENCE)await page.screenshot({path:process.env.UI_EVIDENCE+'/no-signal.png'});
 await q('tp-tilt-help-touch').tap();
 await expect(q('tp-steering')).not.toBeChecked();
 await q('tp-tilt').tap();await q('tilt-enable').tap();
 await expect(q('tp-tilt-help-touch')).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:4,gamma:-90})));
 await expect(page.locator('.tp-title')).toHaveText('傾斜轉向已就緒');
 await q('tp-tilt-help-touch').tap();
 await expect(q('tilt-touch')).toHaveAttribute('aria-pressed','true');
 await q('tilt-back').tap();await q('tp-resume').tap();
 await expect(q('steering-strip')).toBeVisible();
});

test('a late sensor reading updates the open pause switch and still allows manual override',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperty(screen.orientation,'angle',{get:()=>90});
 });
 await pauseCoast(page);
 const toggle=page.getByRole('switch',{name:'傾斜轉向'});
 await expect(toggle).not.toBeChecked();
 const sample=()=>page.evaluate(()=>{
  for(let i=0;i<2;i++)window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:4,gamma:-90}));
 });
 await sample();
 await expect(toggle).toBeChecked();
 await toggle.tap();
 await sample();
 await expect(toggle.locator('.steer-directions')).toBeVisible();
 await expect(page.locator('#steering-strip')).toBeVisible();
 for(const [width,height] of [[568,320],[691,262],[844,390],[915,412]]){
  await page.setViewportSize({width,height});
  await expect(toggle).toBeInViewport({ratio:1});
  await expect(page.locator('#tp-tilt')).toBeInViewport({ratio:1});
  await page.locator('#tp-end').tap();
  await expect(page.locator('#tp-end-back')).toBeInViewport({ratio:1});
  await page.locator('#tp-end-back').tap();
  expect(await page.locator('#trip-pause-dock').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight)).toBe(true);
 }
});

test('one tilt curve follows the driver through all four normal entries',async({page,context})=>{
 test.setTimeout(360000);
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const sensor={angle:2,side:1,alive:true,permission:'denied'};
  Object.assign(window,{sensor});
  Object.defineProperty(screen.orientation,'angle',{get:()=>sensor.side===1?90:270});
  Object.defineProperty(DeviceOrientationEvent,'requestPermission',{value:async()=>sensor.permission,configurable:true});
  setInterval(()=>{
   if(sensor.alive)window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:sensor.angle*sensor.side,gamma:-90*sensor.side}));
  },16);
 });
 async function open(){
  await page.goto('/');
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').tap();
 }
 await open();
 const cdp=await context.newCDPSession(page);
 for(const stage of ['coast','city','canyon','homeward']){
  await test.step(stage,async()=>{
   const home=stage==='homeward',city=stage==='city',first=stage==='coast';
   await page.locator('button[data-stage='+stage+']').tap();
   await page.locator('#start-race').tap();
   const doc=home?page.frameLocator('#homeward-stage'):page;
   const root=city?page.locator('#city-stage'):doc;
   const q=(s:string)=>root.locator(s);
   const tap=(id:string)=>q('#'+id).tap();
   const photo=async(name:string)=>{
    if(process.env.UI_EVIDENCE)await page.screenshot({path:process.env.UI_EVIDENCE+'/'+stage+'-'+name+'.png'});
   };
   await q('[data-gas-ready]').waitFor({timeout:105000});
   await page.locator('#game-loading').waitFor({state:'hidden',timeout:90000});
   const sensor=(angle:number,side=1,alive=true)=>doc.locator('body').evaluate((el,args)=>{
    Object.assign((el.ownerDocument.defaultView as any).sensor,args);
   },{angle,side,alive,permission:'granted'});
   const state=()=>doc.locator('body').evaluate((el,stage)=>{
    const w=el.ownerDocument.defaultView as any;
    if(stage==='coast'){const s=w.__drive.snapshot();return {s:s.distance,t:s.elapsed,steer:s.appliedSteer};}
    if(stage==='city'){const s=w.cityDrive();return {s:s.d,t:s.elapsed,steer:-s.steering};}
    const d=stage==='homeward'?w.homewardReview.state():w.mountainGreybox().drive;
    return {s:d.s,t:d.elapsed,steer:(d.m??d.motion).steering};
   },stage);
   const steer=async(value:number)=>{
    await expect.poll(async()=>Number(await q('#steering-strip').evaluate(el=>el.style.getPropertyValue('--effective-steer')))).toBeCloseTo(value,3);
    if(!process.env.TILT_PROD)await expect.poll(async()=>(await state()).steer).toBeCloseTo(value,2);
   };
   const pause=async()=>{await q('.race-hud-actions [aria-label="暫停"]').tap();await expect(q('#tp-tilt')).toBeVisible();};
   const gas=q('#touch [data-control=gas]'),brake=q('#touch [data-control=brake]');
   await gas.tap();await pause();await photo('pause');
   const timer=q('[data-cp-time]'),frozen=await timer.textContent();
   const before=process.env.TILT_PROD?undefined:await state();
   if(first){
    await expect(q('#tp-steering')).toHaveAttribute('aria-checked','false');
    await tap('tp-steering');
    await expect(q('#tp-tilt-reason')).toContainText('未取得感測器權限');
    await tap('tp-tilt-help-back');
    await expect(q('.tp-steering [role=status]')).toContainText('未取得權限');
    await expect(q('#tp-steering .steer-directions')).toBeVisible();
    await tap('tp-tilt');
    await expect(q('#tilt-touch')).toHaveAttribute('aria-pressed','true');
    await tap('tilt-enable');
    await expect(q('#tp-tilt-reason')).toContainText('未取得感測器權限');
    await photo('denied');
    await tap('tp-tilt-help-back');
    await expect(q('#tilt-status')).toContainText('未取得權限');
    await sensor(2);await tap('tilt-enable');
    await expect(q('#tilt-center')).toBeEnabled();
    await expect(q('#tilt-angle')).toHaveText('右 2.0°');
    await sensor(4);await expect(q('#tilt-angle')).toHaveText('右 4.0°');
    await tap('tilt-center');
    await expect(q('#tilt-angle')).toHaveText('0.0°');
   }else{
    await tap('tp-tilt');
    await expect(q('#tilt-enable')).toHaveAttribute('aria-pressed','true');
    await expect(q('#tilt-point-2')).toHaveValue('8');
    await expect(q('#tilt-leveling')).toHaveValue('63');
   }
   await sensor(4);
   await expect(q('#tilt-angle')).toHaveText('0.0°');
   await tap('tilt-reset');
   const strength=q('#tilt-leveling');
   await expect(strength).toHaveValue('75');
   for(const percent of [0,25,50,75,100]){
    const preset=q('[data-level="'+percent+'"]');
    await preset.tap();
    await expect(preset).toHaveAttribute('aria-pressed','true');
    await expect(strength).toHaveValue(String(percent));
   }
   expect(await q('#trip-pause-dock').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight)).toBe(true);
   await sensor(12);await expect(q('#tilt-demand')).toHaveText('右 37.5%');
   await tap('tilt-resume');await steer(.375);
   await expect(q('#steering-strip')).toBeHidden();
   if(city)await expect(q('#phoneSteer')).toBeHidden();
   await pause();await tap('tp-tilt');
   const time=await timer.textContent(),paused=process.env.TILT_PROD?undefined:await state();
   const minus=q('.tilt-row').nth(2).locator('button').first();
   await minus.tap();await expect(q('#tilt-point-2')).toHaveValue('9.5');
   await q('#tilt-point-2').fill('8');
   await expect(q('#tilt-demand')).toHaveText('右 50.0%');
   await strength.fill('63');
   await expect(q('#tilt-strength')).toHaveText('63%');
   await expect(q('#tilt-demand')).toHaveText('右 50.0%');
   expect(await q('#tp-tilt-panel').evaluate(panel=>{
    const top=panel.querySelector('.tilt-level')!.getBoundingClientRect().top;
    return Array.from(panel.querySelectorAll('.tilt-row *,#tilt-status')).every(el=>el.getBoundingClientRect().bottom<=top);
   })).toBe(true);
   await photo('live');
   await tap('tilt-overview');
   await expect(q('.tilt-version')).toContainText('v'+version);
   await expect(q('.tilt-version')).toContainText('曲線 T1');
   await expect(q('#tilt-strength')).toBeVisible();
   await expect(q('#tilt-strength')).toHaveText('63%');
   await expect(q('.tilt-spec')).toContainText('正中 右 4.0°');
   await expect(q('.tilt-row output')).toHaveText(['3.0°','6.0°','8.0°','16.0°','25.0°','25 ms']);
   await expect(q('#trip-pause-dock')).toHaveJSProperty('scrollTop',0);
   expect(await q('#trip-pause-dock').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight)).toBe(true);
   await photo('summary');
   const saved=page.waitForEvent('download',{timeout:12000});
   await doc.locator('#race-photo').tap();
   const file=await saved;
   expect(file.suggestedFilename()).toContain('v'+version);
   if(process.env.UI_EVIDENCE)await file.saveAs(process.env.UI_EVIDENCE+'/'+stage+'-capture.png');
   await tap('tilt-back');
   await sensor(4,-1);await expect(q('#tilt-demand')).toHaveText('0.0%');
   await sensor(-4,-1);await expect(q('#tilt-demand')).toHaveText('左 50.0%');
   expect(await timer.textContent()).toBe(time);
   if(paused)expect(await state()).toEqual(paused);
   if(before)expect(paused!.t).toBeGreaterThan(before.t);
   expect(frozen).toMatch(/\d/);
   await tap('tilt-resume');await steer(-.5);
   for(const a of [34,-26,34,4,7.3]){
    await sensor(a,-1);
    await steer(a===4?0:a===7.3?.025:Math.sign(a));
   }
   await sensor(12,-1);await steer(.5);
   await pause();
   const toggle=q('#tp-steering'),pausedClock=await timer.textContent();
   const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('outrun.tilt.T1')!));
   const tuned=await profile();
   await expect(toggle).toHaveAttribute('aria-checked','true');
   await expect(toggle.locator('.tilt-grip')).toBeVisible();
   await expect(toggle.locator('.steer-directions')).toBeHidden();
   expect(await toggle.locator('.tilt-grip').evaluate(el=>el.getAnimations().length)).toBe(1);
   await tap('tp-steering');
   await expect(toggle.locator('.steer-directions')).toBeVisible();
   await expect(toggle).toHaveAttribute('aria-checked','false');
   await expect(q('#trip-pause-dock')).toHaveAttribute('data-page','primary');
   expect(await timer.textContent()).toBe(pausedClock);
   expect(await profile()).toEqual({...tuned,enabled:false});
   await photo('bar-switch');
   await tap('tp-resume');await steer(0);
   await expect(q('#steering-strip')).toBeVisible();
   await expect(q('.touch-pedal-neutral')).toBeVisible();
   await pause();await sensor(4,-1);await tap('tp-steering');
   await expect(toggle).toHaveAttribute('aria-checked','true');
   expect(await profile()).toEqual(tuned);
   await photo('tilt-switch');
   await tap('tp-tilt');
   await expect(q('#tilt-angle')).toHaveText('0.0°');
   await expect(strength).toHaveValue('63');
   await tap('tilt-resume');await sensor(12,-1);await steer(.5);
   const heldGas=(await gas.boundingBox())!;
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:heldGas.x+heldGas.width/2,y:heldGas.y+heldGas.height*.4}]});
   await expect(gas).toHaveAttribute('data-pedal-level','3');
   await sensor(12,-1,false);await steer(0);
   await expect(q('.tilt-signal')).toContainText('訊號中斷');
   await expect(q('#steering-strip')).toBeHidden();
   await expect(gas).toHaveAttribute('data-pedal-level','3');
   await sensor(-4,-1);await steer(-.5);
   await expect(q('.tilt-signal')).toBeHidden();
   await expect(gas).toHaveAttribute('data-pedal-level','3');
   await sensor(12,-1);await steer(.5);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await expect(gas).toHaveAttribute('data-pedal-level','0');
   await page.keyboard.down('ArrowLeft');
   if(!process.env.TILT_PROD)await expect.poll(async()=>(await state()).steer).toBeLessThan(-.3);
   await page.keyboard.up('ArrowLeft');await steer(.5);
   await sensor(4);await steer(0);
   const g=(await gas.boundingBox())!,b=(await brake.boundingBox())!;
   expect(g.x).toBeGreaterThan(b.x+b.width);
   expect(g.y).toBeCloseTo(b.y,0);
   await expect(q('.touch-pedal-neutral')).toBeHidden();
   const right={x:g.x+g.width/2,y:g.y+g.height*.4,id:1},left={x:b.x+b.width/2,y:b.y+b.height*.7,id:2};
   const fingers=(type:'touchStart'|'touchMove'|'touchEnd'|'touchCancel',...touchPoints:typeof right[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
   await fingers('touchStart',right);await expect(gas).toHaveAttribute('data-pedal-level','3');
   await fingers('touchStart',right,left);await expect(brake).toHaveAttribute('data-pedal-level','3');
   await expect(gas).toHaveAttribute('data-pedal-level','0');await steer(0);
   await fingers('touchMove',right,{...left,x:(b.x+g.x)/2});
   await expect(gas).toHaveAttribute('data-pedal-level','3');await expect(brake).toHaveAttribute('data-pedal-level','0');
   await fingers('touchMove',right,left);await expect(brake).toHaveAttribute('data-pedal-level','3');
   await fingers('touchCancel');await expect(brake).toHaveAttribute('data-pedal-level','0');await expect(gas).toHaveAttribute('data-pedal-level','0');
   await pause();await tap('tp-end');
   await expect(q('#tp-finish button')).toHaveText(['重頭開始','換起點','回主選單','返回']);
   await photo('finish');
   await tap('tp-restart');await tap('tp-cancel');
   await expect(q('#tp-restart')).toBeFocused();
   await tap('tp-end-back');await expect(q('#tp-end')).toBeFocused();
   await tap('tp-end');await tap('tp-restart');await tap('tp-accept');
   await expect(q('[data-gas-ready]')).toBeVisible({timeout:40000});
   await expect(q('.tilt-guide')).toBeVisible();
   await gas.tap();await sensor(12);await steer(.5);await sensor(4);await steer(0);
   await pause();await tap('tp-end');await tap('tp-exit');await doc.locator('#exit-accept').tap();
   await expect(page.locator('#start-race')).toBeVisible();
   if(stage==='city')await open();
  });
 }
 expect(errors).toEqual([]);
});
