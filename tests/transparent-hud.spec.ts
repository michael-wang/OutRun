import {expect,test} from '@playwright/test';
import {touchDriver} from './touch-driver';

/** Visual-acceptance helper: emulate a landscape phone. Physical Pixel 8
 * remains the release authority for color, readability, touch and FPS. */
test('Coast keeps results hidden while driving and shows touch demand only on the active pedal',async({browser})=>{
 const ctx=await browser.newContext({viewport:{width:915,height:412},isMobile:true,hasTouch:true});
 try{
  const page=await ctx.newPage();
  await page.goto('/');
  await page.locator('#boot-enter').tap({timeout:15000});
  await page.locator('[data-stage=coast]').tap();
  await page.locator('#start-race').tap();
  const start=page.locator('#race-start');
  await expect(start).toBeVisible({timeout:50000});
  const paint=page.locator('#car-paint');
  await expect(paint).toHaveAttribute('aria-label','車身顏色');
  await expect(paint.locator('option')).toHaveCount(3);
  await start.tap();
  await expect(page.getByRole('complementary',{name:'檢查點倒數'})).toBeVisible();
  await expect(page.locator('#race-standings')).toHaveAttribute('hidden','');
  await expect(page.locator('#player-finish-stats')).toHaveAttribute('hidden','');
  for(const selector of ['#pause','#coast-dial','#gear']){
   await expect(page.locator(selector)).toBeVisible();
  }
  const strip=page.locator('#steering-strip');
  await expect(strip).toBeVisible();
  const gas=page.locator('[data-control=gas]'),brake=page.locator('[data-control=brake]');
  for(const pedal of [gas,brake]){
   await expect(pedal).toBeVisible();
   await expect(pedal).toHaveAttribute('data-pedal-level','0');
   await expect(pedal).toHaveCSS('background-image','none');
   const color=await pedal.evaluate(el=>getComputedStyle(el).backgroundColor);
   expect(color).toMatch(/^rgba\(.+, 0(?:\.\d+)?\)$/);
  }
  const face=async(pedal:typeof gas)=>{
   await expect(pedal).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
   return pedal.evaluate(el=>{
    const face=getComputedStyle(el,'::before');
    return {inset:parseFloat(face.left),paint:face.backgroundImage,pointer:face.pointerEvents};
   });
  };
  const touch=await touchDriver(page,ctx);
  await touch(0,true,false);
  await touch(.5,true,false);
  await expect(gas).toHaveAttribute('data-pedal-level','3');
  const gasFace=await face(gas);
  expect(gasFace.inset).toBeGreaterThan(5);
  expect(gasFace.paint).toContain('linear-gradient');
  expect(gasFace.pointer).toBe('none');
  await expect(brake).toHaveAttribute('data-pedal-level','0');
  await expect(strip).toHaveClass(/pressed/);
  await touch(null,false,false);
  await expect(strip).not.toHaveClass(/pressed/);
  await expect(gas).toHaveAttribute('data-pedal-level','0');
  expect((await face(gas)).paint).toBe('none');
  await touch(null,false,true);
  await expect(brake).toHaveAttribute('data-pedal-level','3');
  const brakeFace=await face(brake);
  expect(brakeFace.inset).toBeGreaterThan(5);
  expect(brakeFace.paint).toContain('linear-gradient');
  expect(brakeFace.pointer).toBe('none');
  await expect(gas).toHaveAttribute('data-pedal-level','0');
  await touch(null,false,false);
  await expect(brake).toHaveAttribute('data-pedal-level','0');
  expect((await face(brake)).paint).toBe('none');
 }finally{await ctx.close();}
});
