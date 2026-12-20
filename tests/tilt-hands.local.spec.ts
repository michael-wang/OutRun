import {test,expect} from '@playwright/test';

test.use({isMobile:true,hasTouch:true,viewport:{width:732,height:329},serviceWorkers:'block'});

test('Homeward keeps held throttle and saved center across a signal gap and a new grip',async({page,context})=>{
 const profile={enabled:true,angles:[3,6,10,16,25],smoothing:25,center:8.4,leveling:75};
 await page.addInitScript(()=>{
  Object.defineProperty(screen.orientation,'angle',{get:()=>90});
  Object.assign(window,{grip:18.4});
  setInterval(()=>{
   const angle=(window as any).grip;
   if(angle!==null)window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:angle,gamma:-90}));
  },16);
 });
 await page.goto('/');
 await page.evaluate(p=>localStorage.setItem('outrun.tilt.T1',JSON.stringify(p)),profile);
 await page.locator('#boot-enter').tap();
 const doc=page.frameLocator('#homeward-stage'),q=(s:string)=>doc.locator(s);
 const gas=q('#touch [data-control=gas]'),bar=q('#steering-strip'),notice=q('.tilt-signal');
 const cdp=await context.newCDPSession(page);
 const grip=(value:number|null)=>bar.evaluate((el,angle)=>{(el.ownerDocument.defaultView as any).grip=angle;},value);
 const check=async(demand:number)=>{
  await expect.poll(()=>bar.evaluate(el=>Number(el.style.getPropertyValue('--effective-steer')))).toBeCloseTo(demand,3);
  await expect(gas).toHaveAttribute('data-pedal-level','3');
  await expect(bar).toBeHidden();
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('outrun.tilt.T1')!))).toEqual(profile);
 };
 for(const late of [false,true]){
  await page.locator('button[data-stage=homeward]').tap();
  await page.locator('#start-race').tap();
  await q('[data-gas-ready]').waitFor({timeout:95000});
  await page.locator('#game-loading').waitFor({state:'hidden'});
  await expect(bar).toBeHidden();
  if(late){await grip(null);await expect(notice).toBeVisible();}
  const g=(await gas.boundingBox())!;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:g.x+g.width/2,y:g.y+g.height*.4}]});
  if(late)await grip(18.4);
  await check(.5);
  await grip(null);await expect(notice).toBeVisible();await check(0);
  if(process.env.UI_EVIDENCE)await page.screenshot({path:process.env.UI_EVIDENCE+'/homeward-interruption.png'});
  await grip(-1.6);await check(-.5);await expect(notice).toBeHidden();
  await grip(8.4);await check(0);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(gas).toHaveAttribute('data-pedal-level','0');
  await q('#pause').tap();await q('#tp-end').tap();await q('#tp-exit').tap();await q('#exit-accept').tap();
  await page.locator('#start-race').waitFor();
 }
});

for(const stage of ['coast','city','canyon','homeward']){
 test('auto tilt, two hands and touch fallback on '+stage,async({page,context})=>{
  test.setTimeout(145000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  // Keep Canyon below the 10% learning threshold for its reminder check.
  const side=stage==='city'||stage==='homeward'?-1:1;
  const angle=stage==='canyon'?-4:stage==='city'?-10:10;
  await page.addInitScript(({side,angle})=>{
   Object.defineProperty(screen.orientation,'angle',{get:()=>side===1?90:270});
   Object.defineProperty(DeviceOrientationEvent,'requestPermission',{value:async()=>'granted',configurable:true});
   Object.assign(window,{wheel:angle});
   setInterval(()=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:(window as any).wheel*side,gamma:-90*side})),16);
  },{side,angle});
  await page.goto('/');
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').tap();
  await page.locator('button[data-stage='+stage+']').tap();
  await page.locator('#start-race').tap();
  const home=stage==='homeward',city=stage==='city';
  const doc=home?page.frameLocator('#homeward-stage'):page,root=city?page.locator('#city-stage'):doc;
  const q=(s:string)=>root.locator(s),tap=(id:string)=>q('#'+id).tap();
  const gas=q('#touch [data-control=gas]'),brake=q('#touch [data-control=brake]'),hint=q('.tilt-guide');
  const pause=()=>q('.race-hud-actions [aria-label="暫停"]').tap();
  const photo=async(name:string)=>{
   if(process.env.UI_EVIDENCE)await page.screenshot({path:process.env.UI_EVIDENCE+'/'+stage+'-hands-'+name+'.png'});
  };
  await q('[data-gas-ready]').waitFor({timeout:100000});
  await page.locator('#game-loading').waitFor({state:'hidden'});
  await expect(hint).toBeVisible();await expect(q('#steering-strip')).toBeHidden();
  expect(await hint.locator('.tilt-grip').evaluate(el=>el.getAnimations().length)).toBe(1);
  const config=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('outrun.tilt.T1')!));
  expect(await config()).toEqual({enabled:true,center:0,angles:[3,6,10,16,25],smoothing:25,leveling:75});
  const g=(await gas.boundingBox())!,b=(await brake.boundingBox())!,h=(await hint.boundingBox())!;
  expect(b.x+b.width).toBeLessThan(h.x);expect(h.x+h.width).toBeLessThan(g.x);
  expect(g.y).toBeCloseTo(b.y,0);
  for(const pedal of [g,b]){
   expect(pedal.width).toBeGreaterThan(155);
   expect(pedal.height).toBeGreaterThan(75);
  }
  const dial=(await q('.driver-dial').boundingBox())!;
  expect(dial.y+dial.height).toBeLessThan(b.y);
  await expect(gas.locator('svg')).toHaveCSS('animation-name','gas-lift');
  await expect(brake.locator('svg')).toHaveCSS('animation-name','none');
  await photo('ready');
  await gas.tap();
  await expect(gas.locator('svg')).toHaveCSS('animation-name','none');
  const bar=q('#steering-strip');
  const steer=()=>bar.evaluate(el=>Number(el.style.getPropertyValue('--effective-steer')));
  await expect.poll(steer).toBeCloseTo(angle===-4?-1/12:angle/20,3);
  await bar.evaluate(el=>{(el.ownerDocument.defaultView as any).wheel=0;});
  await expect.poll(steer).toBe(0);
  expect((await config()).center).toBe(0);
  if(stage==='coast'){
   await pause();await page.waitForTimeout(2750);await tap('tp-resume');
   await expect(hint).toBeVisible();
  }
  await expect(hint).toBeHidden();
  if(stage==='canyon'&&!process.env.TILT_PROD){
   await page.waitForTimeout(950);
   await page.evaluate(()=>(window as any).mountainRaceFixture(40,16,5));
   await expect(hint).toBeVisible();
   await photo('reminder');
   await expect(hint).toBeHidden({timeout:3500});
  }
  await pause();
  await expect(q('#tp-primary button:visible')).toHaveText(['繼續','結束','','對調','調校']);
  await expect(q('#tp-primary input[type=range]')).toHaveCount(home?1:2);
  await expect(q('#tp-swap')).toHaveAttribute('aria-pressed','false');
  await tap('tp-swap');
  await expect(q('#tp-swap')).toHaveAttribute('aria-pressed','true');
  await photo('settings');
  await tap('tp-tilt');
  await expect(q('#tilt-leveling')).toHaveValue('75');
  await tap('tilt-resume');
  const left=(await gas.boundingBox())!,right=(await brake.boundingBox())!;
  expect(left.x).toBeCloseTo(b.x,0);expect(right.x).toBeCloseTo(g.x,0);
  const cdp=await context.newCDPSession(page);
  // Press near the inner edges, inside the former light-pressure band.
  const finger={x:left.x+left.width-12,y:left.y+left.height-8,id:1};
  const thumb={x:right.x+12,y:right.y+8,id:2};
  const touches=(type:'touchStart'|'touchMove'|'touchEnd',...touchPoints:typeof finger[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touches('touchStart',finger);await expect(gas).toHaveAttribute('data-pedal-level','3');
  await touches('touchStart',finger,thumb);await expect(brake).toHaveAttribute('data-pedal-level','3');
  await expect(gas).toHaveAttribute('data-pedal-level','0');
  await photo('swap');
  await touches('touchMove',finger,{...thumb,x:366});
  await expect(gas).toHaveAttribute('data-pedal-level','3');
  await touches('touchEnd');
  await expect(gas).toHaveAttribute('data-pedal-level','0');
  await expect(brake).toHaveAttribute('data-pedal-level','0');
  await pause();await tap('tp-tilt');await tap('tilt-touch');await tap('tilt-back');
  await expect(q('#tp-steering')).toHaveAttribute('aria-checked','false');
  await tap('tp-resume');
  await expect(q('#steering-strip')).toBeVisible();await expect(hint).toBeHidden();
  const up=(await gas.boundingBox())!,down=(await brake.boundingBox())!;
  expect(down.y).toBeGreaterThan(up.y+up.height);
  expect(Math.min(up.width,down.width)).toBeGreaterThan(108);
  const slide=(y:number)=>({x:up.x+up.width-10,y,id:1});
  await touches('touchStart',slide(up.y+up.height-5));
  await expect(gas).toHaveAttribute('data-pedal-level','3');
  await touches('touchMove',slide(up.y+up.height*.7));
  await expect(gas).toHaveAttribute('data-pedal-level','3');
  await touches('touchMove',slide((down.y+up.y+up.height)/2));
  await expect(gas).toHaveAttribute('data-pedal-level','0');
  await expect(brake).toHaveAttribute('data-pedal-level','0');
  await touches('touchMove',slide(down.y+5));
  await expect(brake).toHaveAttribute('data-pedal-level','3');
  await touches('touchMove',slide(down.y+down.height*.3));
  await expect(brake).toHaveAttribute('data-pedal-level','3');
  await touches('touchEnd');
  await expect(brake).toHaveAttribute('data-pedal-level','0');
  await pause();await tap('tp-end');await tap('tp-restart');await tap('tp-accept');
  await q('[data-gas-ready]').waitFor({timeout:50000});
  await expect(q('#steering-strip')).toBeVisible();expect((await config()).enabled).toBe(false);
  await expect(gas.locator('svg')).toHaveCSS('animation-name','gas-lift');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(gas.locator('svg')).toHaveCSS('animation-name','none');
  await expect(gas).toHaveCSS('background-image',/linear-gradient/);
  await photo('restart');
  expect(errors).toEqual([]);
 });
}
