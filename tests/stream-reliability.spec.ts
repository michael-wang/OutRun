import {test,expect,type Page} from '@playwright/test';

// Exercise the live authored course. Retired sandbox URLs now land on the menu.
async function drive(page:Page){
 await page.goto('/?at=850&trafficSeed=1234');
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:90000});
 await page.waitForFunction(()=>(window as any).__drive?.streamFrame().safe);
}
function frame(page:Page){
 return page.evaluate(()=> (window as any).__drive.streamFrame());
}

for(const fail of [false,true]){
 test(fail?'permanent Worker failure holds the car after bounded retries':'slow Worker holds the clock until the road is attached',async({page})=>{
  await drive(page);
  await page.evaluate(fail=>{
   const game=(window as any).__drive;
   game.streamFaults({delayMs:fail?0:1500,fromIndex:0,fail});
   game.reset({distance:5900,speed:65,lateral:0});
   game.controls({gas:true,brake:false,steer:0});
  },fail);
  const overlay=page.locator('#road-loading');
  await expect(overlay).toBeVisible();
  const held=await frame(page);
  expect(held.held).toBe(true);
  await page.waitForTimeout(300);
  expect(await frame(page)).toMatchObject({elapsed:held.elapsed,distance:held.distance});
  if(fail){
   await expect(overlay).toContainText('道路載入失敗',{timeout:20000});
   expect(await page.evaluate(()=>(window as any).__drive.streaming().retries)).toBe(2);
   expect(await frame(page)).toMatchObject({elapsed:held.elapsed,distance:held.distance});
  }else{
   await expect.poll(async()=>(await frame(page)).distance,{timeout:30000}).toBeGreaterThan(held.distance);
   expect((await frame(page)).road).toBe(true);
  }
 });
}

test('WebGL loss stops travel and restores the same drive',async({page})=>{
 await drive(page);
 await page.evaluate(()=>{
  const w=window as any;
  w.__drive.controls({gas:true,brake:false,steer:0});
  const gl=Array.from(document.querySelectorAll('canvas')).map(c=>c.getContext('webgl2')).find(g=>g);
  w.lostGL=gl!.getExtension('WEBGL_lose_context');
  w.lostGL.loseContext();
 });
 await expect(page.locator('#road-loading')).toBeVisible();
 const held=await frame(page);
 expect(held.contextLost).toBe(true);
 await page.waitForTimeout(300);
 expect(await frame(page)).toMatchObject({elapsed:held.elapsed,distance:held.distance});
 await page.evaluate(()=>(window as any).lostGL.restoreContext());
 await expect.poll(async()=>(await frame(page)).distance,{timeout:30000}).toBeGreaterThan(held.distance);
 await expect(page.locator('#road-loading')).toBeHidden();
 expect((await frame(page)).road).toBe(true);
});
