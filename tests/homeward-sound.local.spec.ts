import {test,expect} from '@playwright/test';
import {existsSync} from 'node:fs';

test.use({viewport:{width:915,height:412},isMobile:true,hasTouch:true,serviceWorkers:'block'});

test('Homeward restores muted audio from the pause dock and silences it on restart and exit',async({page})=>{
 test.skip(!existsSync('content/homeward-d12/atlas.json'),'Homeward bake required');
 const errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.addInitScript(()=>{
  if(window.parent===window){
   localStorage.setItem('outrun.sfxLevel','0');
   localStorage.setItem('outrun.musicLevel','0');
   return;
  }
  // In-session changes still apply if persisting a preference fails.
  const set=Storage.prototype.setItem;
  Storage.prototype.setItem=function(key,value){
   if(key==='outrun.sfxLevel')throw new DOMException('storage unavailable');
   return set.call(this,key,value);
  };
  const close=AudioContext.prototype.close;
  AudioContext.prototype.close=function(){
   parent.document.documentElement.dataset.audioClosed='yes';
   return close.call(this);
  };
 });
 await page.goto('/');
 await page.locator('#boot-enter').tap();
 await page.locator('[data-stage=homeward]').tap();
 await page.locator('#start-race').tap();
 const home=page.frameLocator('#homeward-stage');
 const gas=home.locator('[data-gas-ready]');
 await expect(gas).toBeVisible({timeout:90000});
 await expect(page.locator('#game-loading')).toBeHidden();
 const frame=page.frame({url:/\/src\/homeward\/$/})!;
 const audio=()=>frame.evaluate(()=>(window as any).homewardReview.audio());
 const change=async(level:number)=>{
  await home.locator('#tp-sfx').evaluate((el:HTMLInputElement,value)=>{
   el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));
  },level);
  await home.locator('#tp-resume').tap();
 };
 await gas.tap();
 expect((await audio()).context).toBeUndefined();
 await home.locator('#pause').tap();await change(50);
 await expect.poll(async()=>(await audio()).context).toBe('running');
 await expect.poll(async()=>(await audio()).master).toBeGreaterThan(.95);
 expect((await audio()).level).toBeCloseTo(.5);
 await page.keyboard.down('ArrowUp');
 await expect.poll(async()=>(await audio()).player.exhaust).toBeGreaterThan(.85);
 await home.locator('#pause').tap();await page.keyboard.up('ArrowUp');
 await expect.poll(async()=>(await audio()).master).toBeLessThan(.001);
 await change(0);
 await expect.poll(async()=>(await audio()).level).toBeLessThan(.001);
 expect((await audio()).active).toBe(false);
 await home.locator('#pause').tap();await change(100);
 await expect.poll(async()=>(await audio()).master).toBeGreaterThan(.95);
 await home.locator('#pause').tap();await home.locator('#tp-end').tap();await home.locator('#tp-restart').tap();await home.locator('#tp-accept').tap();
 await expect(gas).toBeVisible();
 await expect.poll(async()=>(await audio()).master).toBeLessThan(.001);
 expect(await audio()).toMatchObject({active:false,gtLevel:0,shots:0,calls:0,burst:0,hits:0});
 await home.locator('#pause').tap();await home.locator('#tp-end').tap();await home.locator('#tp-exit').tap();await home.locator('#exit-accept').tap();
 await expect(page.locator('#homeward-stage')).toHaveCount(0);
 await expect(page.locator('html')).toHaveAttribute('data-audio-closed','yes');
 expect(errors).toEqual([]);
});
