import {expect,test} from '@playwright/test';

test.use({viewport:{width:896,height:414},isMobile:true,hasTouch:true});

test('both courses use the same uncluttered race HUD and working touch buttons',async({context,baseURL})=>{
 test.setTimeout(180_000);
 let previous:unknown,previousStart:unknown;
 for(const stage of ['city','coast'] as const){
  const page=await context.newPage();
  const city=stage==='city',root=city?page.locator('#city-stage'):page;
  await page.goto(baseURL!,{waitUntil:'domcontentloaded'});
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').tap();
  await page.locator('[data-stage='+stage+']').tap();
  await page.locator('#start-race').tap();
  await page.locator('#game-loading').waitFor({state:'hidden',timeout:90_000});
  const start=root.locator(city?'#go':'#race-start');
  await start.waitFor({state:'visible',timeout:90_000});
  const ready=root.locator('[data-gas-ready]'),steer=root.locator('#steering-strip');
  const gas=root.locator('#touch [data-control="gas"]'),brake=root.locator('#touch [data-control="brake"]');
  await expect(ready).toHaveCount(1);
  await expect(start).toHaveAccessibleName('油門');
  await expect(root.locator('#phoneFullReady,.city-pad-hint')).toHaveCount(0);
  await expect(root.locator('.race-hud-action:visible')).toHaveCount(0);
  for(const control of [steer,gas,brake]){
   await expect(control).toBeVisible();await expect(control.locator('svg')).toBeVisible();
   await expect(control.locator('.control-cue')).toHaveCount(0);
   if(control===gas)expect(await control.evaluate(el=>!!el.closest('[inert]'))).toBe(false);
  }
  const startStyle=await start.evaluate(button=>{
   const r=button.getBoundingClientRect(),s=getComputedStyle(button);
   return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),bg:s.backgroundColor,pulse:getComputedStyle(button,'::before').animationName};
  });
  if(previousStart)expect(startStyle).toEqual(previousStart);
  previousStart=startStyle;
  await page.screenshot({path:test.info().outputPath(stage+'-ready.png')});
  await page.setViewportSize({width:414,height:896});
  await expect(start).toBeHidden();
  await expect(root.locator(city?'#city-ready-rotate':'#rotate')).toBeVisible();
  await expect(steer).toBeHidden();
  await page.setViewportSize({width:896,height:414});
  await expect(start).toBeVisible();
  await start.tap();
  await expect(ready).toBeHidden();
  await expect(root.locator('#touch .control-cue:visible')).toHaveCount(0);
  expect(await gas.evaluate(el=>!!el.closest('[inert]'))).toBe(false);
  const actions=root.locator('.race-hud-action'),pause=actions.nth(1);
  await expect(actions).toHaveCount(2);
  await expect(actions.first()).toBeVisible({timeout:15000});
  await expect(pause).toBeVisible();
  await expect(pause).toHaveAccessibleName('暫停');
  await expect(root.locator('#runClock,#tach,#rival')).toHaveCount(0);
  const geometry=await actions.evaluateAll(buttons=>buttons.map(button=>{
   const r=button.getBoundingClientRect(),style=getComputedStyle(button);
   return {x:Math.round(r.x),y:Math.round(r.y),w:r.width,h:r.height,color:style.color,border:style.borderRadius,icon:button.querySelector('path')?.getAttribute('d')};
  }));
  if(previous)expect(geometry).toEqual(previous);
  previous=geometry;
  const r=await pause.boundingBox(),status=await page.locator('#runtime-readout').boundingBox();
  expect(page.viewportSize()!.width-r!.x-r!.width).toBeLessThan(25);
  expect(status!.y).toBeGreaterThan(page.viewportSize()!.height-40);
  await page.screenshot({path:test.info().outputPath(stage+'-hud.png')});
  await pause.evaluate((button:HTMLButtonElement)=>button.click());
  await expect(root.locator('#trip-pause-dock')).toBeVisible();
  await expect(root.locator('#tp-exit')).toBeVisible();
  const fullscreen=await page.evaluate(()=>!!document.fullscreenElement);
  await root.locator('#tp-more').tap();
  const exitFull=root.locator('#tp-exit-fullscreen');
  if(fullscreen){await expect(exitFull).toBeVisible();await exitFull.tap();await expect(exitFull).toBeHidden();}
  else await expect(exitFull).toBeHidden();
  await expect(root.locator(city?'#raceTimer':'#coast-timer')).toBeVisible();
  // End this run explicitly so the next page does not restore the paused race.
  await root.locator('#tp-back').tap();
  await root.locator('#tp-exit').tap();
  await page.locator('#exit-accept').click();
  await expect(page.locator('#start-race')).toBeVisible();
  await page.close();
 }
});
