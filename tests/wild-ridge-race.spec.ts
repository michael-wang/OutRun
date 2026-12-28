import {angle,renderTimeout} from './webgl';
import type {Scene,SkinnedMesh} from 'three';
import {test,expect} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
// Recovery checks cover state, not image quality. Rasterize fewer pixels in
// software without changing CSS geometry. The phone shadow case sets DPR 3.
if(angle==='swiftshader')test.use({deviceScaleFactor:0.5});
for(const mode of ['race','tour']){
 test('Wild Ridge / '+mode+' restores the same drive and isolates practice',async({page,context})=>{
  test.setTimeout(renderTimeout(180000,780000));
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
   await expect.poll(async()=>Number(await stage.locator('#mountain-speed strong').textContent()),{timeout:renderTimeout(20000,300000)}).toBeGreaterThan(65);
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
  // The session is restored before the loading screen reveals the HUD.
  await expect(page.locator('#game-loading')).toBeHidden();
  if(mode==='tour')await context.setOffline(false);
  expect((await slot()).session).toEqual(saved.session);
  expect(await stage.locator('#mountain-speed strong').textContent()).toBe(speed);
  expect(await stage.locator('[data-cp-time]').textContent()).toBe(timer);
  expect(await stage.locator('.cp-clock').isVisible()).toBe(mode==='race');
  await page.locator('#tp-resume').click();
  await expect.poll(async()=>(await slot()).elapsed,{timeout:renderTimeout(5000,30000)}).toBeGreaterThan(saved.elapsed);
  await page.keyboard.press('p');await page.locator('#tp-end').click();
  const parked=await slot();
  await page.locator('#tp-jump').click();
  const rows=page.locator('#tp-stations button[data-at]');
  await expect(rows).toHaveCount(10);
  await rows.last().click();await page.locator('#tp-accept').click();
  await ready();await expect(stage.locator('.stage-segment-hud')).toHaveText('向陽茶園');
  await expect(stage.locator('[data-cp-target]')).toHaveText('終點　1370 m');
  await pause();expect(await slot()).toEqual(parked);
 });
}

test.describe('Wild Ridge on a phone',()=>{
 test.use({hasTouch:true,isMobile:true,viewport:{width:732,height:329},deviceScaleFactor:3});
 test('the cabin skin follows the car when the sun alternates between shadow updates',async({page})=>{
  test.setTimeout(renderTimeout(120000,720000));
  await page.addInitScript(()=>{
   const observer=new EventTarget(),scenes:Scene[]=[];
   observer.addEventListener('observe',event=>{
    const item=(event as CustomEvent).detail;
    if(item.isScene)scenes.push(item);
   });
   Object.assign(window,{__THREE_DEVTOOLS__:observer,scenes});
  });
  await page.goto(site.href+'#canyon');
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').click();
  await page.locator('#start-race').click();
  await page.locator('[data-gas-ready]').waitFor({timeout:90000});
  await page.locator('#game-loading').waitFor({state:'hidden'});
  for(const id of ['#mountain-pause','#tp-end','#tp-jump','#tp-stations button[data-at="1040"]','#tp-accept']){
   await page.locator(id).click();
  }
  await page.locator('[data-gas-ready]').waitFor();
  await page.evaluate(()=>{
   const {scenes}=window as unknown as {scenes:Scene[]};
   const scene=scenes.find(s=>s.getObjectByName('Pair'))!;
   const pair=scene.getObjectByName('Pair') as SkinnedMesh;
   const rig=pair.skeleton,expected=pair.matrix.clone(),draw=pair.onBeforeRender;
   const samples={frames:0,worst:0,reused:0};
   const before=scene.onBeforeRender;
   let previous=false;
   scene.onBeforeRender=function(...args){
    before.apply(this,args);
    const map=args[0].shadowMap;
    if(previous&&!map.autoUpdate&&!map.needsUpdate)samples.reused++;
    previous=map.needsUpdate;
   };
   Object.assign(window,{samples});
   pair.onBeforeRender=function(...args){
    draw.apply(this,args);
    const m=rig.boneMatrices;
    for(let i=0;i<rig.bones.length;i++){
     const v=expected.multiplyMatrices(rig.bones[i].matrixWorld,rig.boneInverses[i]).elements;
     samples.worst=Math.max(samples.worst,Math.hypot(v[12]-m[16*i+12],v[13]-m[16*i+13],v[14]-m[16*i+14]));
    }
    samples.frames++;
   };
  });
  await page.keyboard.down('ArrowUp');
  // The first gate is at 2.20 km. Exercise the first 360 m from the 1.04 km grid.
  await page.waitForFunction(()=>{
   const remaining=document.querySelector('[data-cp-target]')?.textContent?.match(/檢查點\s+(\d+) m/);
   return remaining&&Number(remaining[1])<=800;
  },null,{timeout:renderTimeout(28000,540000)});
  await page.keyboard.up('ArrowUp');
  const {worst,frames,reused}=await page.evaluate(()=>(window as unknown as {samples:{worst:number;frames:number;reused:number}}).samples);
  expect(frames).toBeGreaterThan(30);
  expect(reused).toBeGreaterThan(0);
  expect(worst).toBeLessThan(.01);
 });
});
