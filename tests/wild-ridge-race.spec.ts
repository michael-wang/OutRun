import {test,expect} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
for(const mode of ['race','tour']){
 test('Wild Ridge / '+mode+' restores the same drive and isolates practice',async({page,context})=>{
  test.setTimeout(180000);
  await page.goto(site.href+'#canyon');
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').click();
  const stage=page.locator('#mountain-stage');
  const slot=()=>page.evaluate(()=>{
   const key=Object.keys(localStorage).find(k=>k.startsWith('outrun-coast-race-checkpoint-easy-v1'));
   return key?JSON.parse(localStorage.getItem(key)!):null;
  });
  const ready=async()=>{await expect(stage.locator('[data-gas-ready]')).toBeVisible({timeout:80000});};
  const pause=async()=>{
   await page.keyboard.down('ArrowUp');
   await expect.poll(async()=>Number(await stage.locator('#mountain-speed strong').textContent()),{timeout:20000}).toBeGreaterThan(65);
   await page.keyboard.up('ArrowUp');await page.keyboard.press('p');
   await expect(stage).toHaveAttribute('data-race-phase','paused');
  };
  await expect(page.locator('button[data-stage=canyon]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#start-'+mode).click();await ready();
  await pause();
  const saved=await slot();
  expect(saved.stage).toBe('canyon');
  expect(saved.vehicle==='mandarin').toBe(mode==='tour');
  const speed=await stage.locator('#mountain-speed strong').textContent();
  const timer=await stage.locator('[data-cp-time]').textContent();
  // A direct entrance must also seed the offline cache without a prior coastal run.
  if(mode==='tour'){
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:45000});
   await context.setOffline(true);
  }
  await page.reload();
  await expect(stage).toHaveAttribute('data-race-phase','paused',{timeout:80000});
  if(mode==='tour')await context.setOffline(false);
  expect((await slot()).session).toEqual(saved.session);
  expect(await stage.locator('#mountain-speed strong').textContent()).toBe(speed);
  expect(await stage.locator('[data-cp-time]').textContent()).toBe(timer);
  expect(await stage.locator('.cp-clock').isVisible()).toBe(mode==='race');
  await page.locator('#tp-resume').click();
  await expect.poll(async()=>(await slot()).elapsed).toBeGreaterThan(saved.elapsed);
  await page.keyboard.press('p');await page.locator('#tp-end').click();
  const parked=await slot();
  await page.locator('#tp-jump').click();
  const rows=page.locator('#tp-stations button[data-at]');
  await expect(rows).toHaveCount(10);
  await rows.last().click();await page.locator('#tp-accept').click();
  await ready();await expect(page.locator('#ridge-station')).toContainText('10.63 / 12 km');
  await pause();expect(await slot()).toEqual(parked);
 });
}
