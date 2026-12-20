import {test,expect} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
test.use({viewport:{width:880,height:400},hasTouch:true,isMobile:true,serviceWorkers:'block'});

for(const [button,car,title] of [
 ['#start-race','swallow','Two Five Waves · Anonyment'],
 ['#start-tour','mandarin','夏の海風 · のる (Noru)'],
]){
 test('Homeward plays and pauses the '+car+' cue with effects muted',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('outrun.sfxLevel','0'));
  await page.goto(site.href);
  await page.locator('#boot-enter').tap();
  await page.locator('button[data-stage=homeward]').tap();
  await page.locator(button).tap();
  const frame=page.frameLocator('#homeward-stage');
  const song=frame.locator('audio[data-homeward-music="'+car+'"]');
  const gas=frame.locator('[data-gas-ready]').first();
  await expect(gas).toBeVisible({timeout:90000});
  await expect(page.locator('#game-loading')).toBeHidden();
  await expect(song).toHaveAttribute('title',title,{timeout:15000});
  await expect(song).toHaveJSProperty('paused',true);
  await gas.tap();
  await expect.poll(()=>song.evaluate((el:HTMLAudioElement)=>el.currentTime)).toBeGreaterThan(.1);
  await frame.locator('#pause').tap();
  await expect(song).toHaveJSProperty('paused',true);
  await frame.locator('#tp-resume').tap();
  await expect(song).toHaveJSProperty('paused',false);
 });
}
