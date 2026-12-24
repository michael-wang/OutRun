import {test,expect} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
test.use({viewport:{width:920,height:480},launchOptions:{args:['--enable-webgl','--ignore-gpu-blocklist']}});
for(const [mode,car,title,duration] of [
 ['race','swallow','In Pursuit · Anonyment',192.9],
 ['tour','mandarin','Mountain Roads → 風とドライブ・ウェイ · のる',295.1],
] as const){
 test('Wild Ridge music / '+car+' follows GO, pause, a loop and a fresh grid',async({page})=>{
  test.setTimeout(150000);
  await page.goto(site.href+'#canyon');
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').click();
  await page.locator('#start-'+mode).click();
  const stage=page.locator('#mountain-stage'),song=page.locator('audio[data-ridge-music]');
  const cursor=()=>song.evaluate((el:HTMLAudioElement)=>el.currentTime);
  await expect(stage.locator('[data-gas-ready]')).toBeVisible({timeout:85000});
  await expect(page.locator('#game-loading')).toBeHidden({timeout:30000});
  await expect(song).toHaveAttribute('data-ridge-music',car);
  await expect(song).toHaveAttribute('title',title,{timeout:15000});
  await expect(song).toHaveJSProperty('paused',true);
  await expect.poll(()=>song.evaluate((el:HTMLAudioElement)=>el.duration)).toBeCloseTo(duration,0);
  await song.evaluate(el=>{
   el.addEventListener('play',()=>el.dataset.firstStep=document.querySelector<HTMLElement>('#ridge-lights')?.dataset.step,{once:true});
  });
  await page.keyboard.down('ArrowUp');
  await expect.poll(cursor,{timeout:12000}).toBeGreaterThan(.2);
  await page.keyboard.up('ArrowUp');
  await expect(song).toHaveAttribute('data-first-step','go');
  await page.keyboard.press('p');
  await expect(stage).toHaveAttribute('data-race-phase','paused');
  const slider=page.locator('#tp-music');
  await slider.press('Home');
  await expect(slider).toHaveValue('0');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('25');
  const at=await cursor();
  await expect.poll(cursor).toBeGreaterThan(at+.4);
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await expect(song).toHaveJSProperty('paused',true);
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await expect(song).toHaveJSProperty('paused',false);
  if(mode==='tour'){
   await song.evaluate((el:HTMLAudioElement)=>el.currentTime=133.2);
   await expect.poll(cursor).toBeGreaterThan(135);
  }
  await song.evaluate((el:HTMLAudioElement)=>el.currentTime=el.duration-.55);
  await expect.poll(cursor).toBeLessThan(4);
  await page.locator('#tp-resume').click();
  await expect(song).toHaveJSProperty('paused',false);
  await page.keyboard.press('p');
  for(const button of ['tp-end','tp-restart','tp-accept'])await page.locator('#'+button).click();
  await expect(stage).toHaveAttribute('data-race-phase','ready');
  await expect(song).toHaveJSProperty('paused',true);
  expect(await cursor()).toBe(0);
  await page.keyboard.press('p');
  for(const button of ['tp-end','tp-exit','exit-accept'])await page.locator('#'+button).click();
  await expect(song).toHaveCount(0);
  if(mode==='tour'){
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:45000});
   for(const name of ['swallow','mandarin']){
    expect(await page.evaluate(async name=>(await caches.match('runtime/wild-ridge-music/'+name+'.hwm'))?.status,name)).toBe(200);
   }
  }
 });
}
