import {expect,test} from '@playwright/test';

test('both race stages share the pause dock, stored music volume and visible section HUD',async({context,baseURL})=>{
 test.setTimeout(150000);
 for(const stage of ['city','coast'] as const){
  const page=await context.newPage();
  await page.setViewportSize({width:1200,height:700});
  await page.goto(baseURL!,{waitUntil:'domcontentloaded'});
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  const boot=page.locator('#boot-enter');if(await boot.isVisible())await boot.click();
  await page.locator('[data-stage='+stage+']').click();
  await page.locator('#start-race').click();
  const city=stage==='city',root=city?page.locator('#city-stage'):page;
  const start=root.locator(city?'#go':'#race-start');
  await start.waitFor({state:'visible',timeout:85000});
  await page.locator('#game-loading').waitFor({state:'hidden',timeout:85000});
  await start.evaluate((button:HTMLButtonElement)=>button.click());
  const readout=page.locator('#runtime-readout');
  await expect(readout).toBeVisible();
  await expect(readout.locator('#drive-fps')).toHaveText(/^\d+ FPS$/,{timeout:15000});
  await expect(readout.locator('#game-version')).toHaveText(/^v\d+\.\d+\.\d+$/);
  const badge=await readout.boundingBox();
  expect(page.viewportSize()!.height-badge!.y-badge!.height).toBeLessThan(25);
  expect(page.viewportSize()!.width-badge!.x-badge!.width).toBeLessThan(25);
  const segment=root.locator(city?'#beat':'#race-segment');
  await expect(segment).toBeVisible();await expect(segment).not.toHaveText('');
  await expect(root.locator('#cityLayers,#citySnapshot,#cityMusic')).toHaveCount(0);
  await page.keyboard.press('Escape');
  const dock=root.locator('#trip-pause-dock');
  await expect(dock).toBeVisible();
  await expect(dock.locator('#tp-resume')).toBeVisible();
  await expect(dock.locator('#tp-end')).toBeVisible();
  await expect(dock.locator('#tp-exit')).toBeHidden();
  const timer=root.locator(city?'#raceTimer':'#coast-timer');
  await expect(timer).toBeVisible();await expect(segment).toBeVisible();await expect(readout).toBeVisible();
  const volume=dock.locator('#tp-music');await expect(volume).toBeVisible();
  await expect(volume).toHaveAttribute('step','25');
  if(city){
   await volume.press('Home');
   for(const percent of [0,25,50,75,100]){
    if(percent)await volume.press('ArrowRight');
    await expect(volume).toHaveValue(String(percent));
    expect(await page.evaluate(()=>localStorage.getItem('outrun.musicLevel'))).toBe(String(percent/100));
   }
   await volume.press('ArrowLeft');
  }else await expect(volume).toHaveValue('75');
  await dock.locator('#tp-swap').click();
  await expect(dock.locator('#tp-swap')).toHaveAttribute('aria-pressed',String(city));
  await expect(volume).toBeVisible();
  await dock.locator('#tp-end').click();
  await expect(dock.locator('#tp-restart')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dock.locator('#tp-end')).toBeFocused();
  if(city){
   await dock.locator('#tp-end').click();
   await dock.locator('#tp-exit').click();
   await page.locator('#exit-accept').click();
   await expect(page.locator('#start-race')).toBeVisible();
  }
  else{await dock.locator('#tp-resume').click();await expect(dock).toBeHidden();}
  await page.close();
 }
});
