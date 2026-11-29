import {expect,test} from '@playwright/test';

for(const stage of ['coast','city'] as const){
 test(stage+' uses the shared Easy profile from the main menu and starts immediately',async({page})=>{
  await page.setViewportSize({width:1100,height:620});
  await page.goto('/');
  await page.locator('[data-stage='+stage+']').click();
  await page.locator('#start-race').click();
  const city=stage==='city';
  const start=page.locator(city?'#go':'#race-start');
  await expect(start).toBeVisible({timeout:50000});
  await start.click();
  const state=await page.evaluate(city=>{
   const w=window as typeof window & {cityDrive?:()=>any;__drive?:any};
   if(city){const s=w.cityDrive!();return [s.handlingProfile,s.phase,s.speed];}
   return [w.__drive.handling().variant,w.__drive.driveState().mode,w.__drive.race().countdown,w.__drive.driveState().speed];
  },city);
  expect(state).toEqual(city?['easy-v1','drive',0]:['easy-v1','playing',0,0]);
  if(!city)await expect(page.locator('#ready-countdown')).toBeHidden();
 });
}
