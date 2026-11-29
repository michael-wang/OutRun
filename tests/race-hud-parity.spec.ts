import {expect,test} from '@playwright/test';

test.use({viewport:{width:896,height:414},isMobile:true,hasTouch:true});

test('both courses use the same uncluttered race HUD and working touch buttons',async({context,baseURL})=>{
 test.setTimeout(180_000);
 let previous:unknown;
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
  await start.evaluate((button:HTMLButtonElement)=>button.click());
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
  expect(r!.x+r!.width).toBeLessThan(status!.x);
  await page.screenshot({path:test.info().outputPath(stage+'-hud.png')});
  await pause.evaluate((button:HTMLButtonElement)=>button.click());
  await expect(root.locator('#trip-pause-dock')).toBeVisible();
  await expect(root.locator(city?'#raceTimer':'#coast-timer')).toBeVisible();
  await page.close();
 }
});
