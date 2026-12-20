import {test,expect} from '@playwright/test';

test.use({viewport:{width:732,height:329},serviceWorkers:'block'});
const trial='/src/homeward/?approach=13400&compare=1';
const key='outrun.homeward.sight.v1';
test('desktop keeps the normal road and camera',async({page})=>{
 await page.goto(trial);
 await page.locator('[data-gas-ready]').waitFor({timeout:90000});
 await expect(page.locator('#startAt')).toHaveValue('0');
 await expect(page.locator('.sight-trial')).toHaveCount(0);
});

test.describe('Homeward phone comparison',()=>{
 test.use({isMobile:true,hasTouch:true,deviceScaleFactor:2.95});
 test('normal phone races ignore disabled comparison settings and keep the tuning page',async({page})=>{
  const disabled={paint:false,camera:false,risk:false};
  await page.addInitScript(({key,disabled})=>localStorage.setItem(key,JSON.stringify(disabled)),{key,disabled});
  await page.goto('/');
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').tap();
  await page.locator('.mini-stage[data-stage=homeward]').tap();
  await page.locator('#start-race').tap();
  const f=page.frameLocator('#homeward-stage');
  await f.locator('[data-gas-ready]').waitFor({timeout:90000});
  await page.locator('#game-loading').waitFor({state:'hidden'});
  await f.locator('#pause').tap();
  await expect(f.locator('.sight-trial')).toHaveCount(0);
  await expect(f.locator('#tp-tilt')).toBeVisible();
  await f.locator('#tp-tilt').tap();
  await expect(f.locator('#tilt-resume')).toBeVisible();
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key)).toEqual(disabled);
 });
 test('all eight independent combinations, restart and direct starts preserve T1',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text());});
  const profile={enabled:true,angles:[3,6,10,16,25],smoothing:25,center:8.4,leveling:75};
  await page.addInitScript(p=>{
   Object.defineProperty(screen.orientation,'angle',{get:()=>90});
   if(!localStorage.getItem('outrun.tilt.T1'))localStorage.setItem('outrun.tilt.T1',JSON.stringify(p));
   setInterval(()=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:8.4,gamma:-90})),25);
  },profile);
  const q=(s:string)=>page.locator(s),tap=async(s:string)=>q('#'+s).tap();
  const ready=async(at:number)=>{
   await q('[data-gas-ready]').waitFor({timeout:90000});
   await expect(q('#startAt')).toHaveValue(String(at));
   await expect(q('#steering-strip')).toBeHidden();
  };
  await page.goto(trial);await tap('sight-enter');
  await ready(13400);
  await q('#touch [data-control=gas]').tap();
  await expect(q('#home-grid')).toBeHidden();
  await tap('pause');
  const path=process.env.UI_EVIDENCE;
  const clock=await q('#homeward-timer').textContent();
  for(const [width,height] of [[732,329],[691,262],[732,329]]){
   await page.setViewportSize({width,height});
   await expect(q('#sight-risk')).toBeInViewport({ratio:1});
   await expect(q('#tp-resume')).toBeInViewport({ratio:1});
   if(path)await page.screenshot({path:path+'/pause-'+height+'.jpg',scale:'css',quality:95});
  }
  const switches=['paint','camera','risk'];
  let bits=7;
  for(const next of [7,6,4,5,1,0,2,3]){
   for(const [i,name] of switches.entries()){
    if((bits^next)&(1<<i))await tap('sight-'+name);
    await expect(q('#sight-'+name)).toHaveAttribute('aria-pressed',String(!!(next&(1<<i))));
   }
   bits=next;
   if(next===7)await expect(q('#homeward-timer')).toHaveText(clock!);
   await tap('tp-resume');await expect(q('#trip-pause-dock')).toBeHidden();
   await expect(q('#home-grid')).toBeHidden();
   await page.waitForTimeout(160);
   await tap('pause');
  }
  await tap('tp-tilt');await expect(q('.sight-trial')).toBeHidden();
  await tap('tilt-resume');await tap('pause');
  await tap('tp-end');await tap('tp-restart');await tap('tp-accept');await ready(13400);
  expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key)).toEqual({paint:true,camera:true,risk:false});
  for(const start of [16600,2220,20200,15295]){
   await page.goto('/src/homeward/?compare=1&approach='+start);
   await tap('sight-enter');await ready(start);
   await tap('pause');
   await expect(q('#sight-risk')).toHaveAttribute('aria-pressed','false');
  }
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('outrun.tilt.T1')!))).toEqual(profile);
  expect(errors).toEqual([]);
 });
});
