import {test,expect} from '@playwright/test';
import {existsSync} from 'node:fs';

test.use({viewport:{width:915,height:412},hasTouch:true,isMobile:true,serviceWorkers:'block'});
test('Homeward keeps the finish pier around the last hairpin and releases it on a return to the start',async({page})=>{
 test.skip(!existsSync('content/homeward-d12/atlas.json'),'Homeward bake required');
 await page.goto('/');
 await page.locator('#boot-enter').tap();
 await page.locator('button[data-stage=homeward]').tap();
 await page.locator('#start-race').tap();
 await page.frameLocator('#homeward-stage').locator('[data-gas-ready]').first().waitFor({timeout:90000});
 const home=page.frame({url:/\/src\/homeward\/$/})!;
 const pier=await home.evaluate(async()=>{
  const review=(window as any).homewardReview;
  const results=[];
  for(const s of [17600,19650,21100,0]){
   await review.view(s);
   const {stream}=review.state();
   results.push({s,failures:stream.failures,pier:stream.keys.filter((key:string)=>key==='-4_5'||key==='-3_5').length});
  }
  return results;
 });
 expect(pier).toEqual([
  {s:17600,failures:0,pier:2},{s:19650,failures:0,pier:2},
  {s:21100,failures:0,pier:2},{s:0,failures:0,pier:0}
 ]);
});

for(const touring of [false,true]){
 test(touring?'Homeward touring outlasts the race clock':'Homeward expires on the approach and retries with a fresh clock',async({page})=>{
  test.skip(!existsSync('content/homeward-d12/atlas.json'),'Homeward bake required');
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.locator('#boot-enter').tap();
  await page.locator('button[data-stage=homeward]').tap();
  await page.locator(touring?'#start-tour':'#start-race').tap();
  const frame=page.frameLocator('#homeward-stage'),timer=frame.locator('[data-cp-time]');
  await page.locator('#game-loading').waitFor({state:'hidden',timeout:90000});
  await expect(frame.locator('[data-gas-ready]')).toBeVisible({timeout:90000});
  if(touring)await expect(timer).toBeHidden();else await expect(timer).toHaveText('70.0');
  await frame.locator('[data-gas-ready]').tap();
  await frame.locator('#pause').tap();
  await frame.locator('#tp-end').tap();await frame.locator('#tp-jump').tap();
  await frame.locator('#tp-stations [data-at="4370"]').tap();
  await frame.locator('#tp-accept').tap();
  await expect(frame.locator('[data-gas-ready]')).toBeVisible({timeout:30000});
  if(touring)await expect(timer).toBeHidden();else await expect(timer).toHaveText('11.0');
  await frame.locator('[data-gas-ready]').tap();
  const home=page.frame({url:/\/src\/homeward\/$/})!;
  if(touring){
   await home.waitForFunction(()=>(window as any).homewardReview.state().elapsed>12);
   await expect(timer).toBeHidden();
   await expect(frame.locator('#hud')).toBeVisible();
  }else{
   const hud=frame.locator('#homeward-timer');
   await expect(hud).toHaveAttribute('data-urgency','warning',{timeout:15000});
   await frame.locator('#pause').tap();
   await expect(hud).toHaveAttribute('data-frozen','');
   const frozen=await timer.innerText();
   await page.waitForTimeout(350);
   await expect(timer).toHaveText(frozen);
   await frame.locator('#tp-resume').tap();
   await expect(hud).toHaveAttribute('data-urgency','critical',{timeout:15000});
   await expect(frame.locator('#title')).toHaveText('時間到',{timeout:15000});
   await expect(frame.locator('#summary')).toContainText(/CP 1.*\d+ m/);
   await expect(timer).toHaveText('00.0');
   await page.screenshot({path:test.info().outputPath('timeout.png')});
   const result=await home.evaluate(()=>(window as any).homewardReview.state());
   expect(result.clock.outcome).toBe('timeout');
   expect(result.elapsed).toBe(11);
   expect(result.s).toBeLessThan(4650);
   await frame.locator('#go').tap();
   await expect(frame.locator('[data-gas-ready]')).toBeVisible();
   await expect(timer).toHaveText('11.0');
   await expect(frame.locator('.cp-meter')).toHaveAttribute('aria-valuenow','0');
   expect(await home.evaluate(()=>(window as any).homewardReview.state().s)).toBe(4370);
  }
  expect(await page.evaluate(()=>localStorage.getItem('outrun.homeward.mandarin.v1'))).toBeNull();
  expect(errors).toEqual([]);
 });
}
