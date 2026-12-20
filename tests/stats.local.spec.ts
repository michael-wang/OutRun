import {test,expect} from '@playwright/test';

// Loopback preview. No project or analytics network access required.
const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
site.search='?stats=local';
test.use({serviceWorkers:'block',launchOptions:{args:['--enable-webgl','--ignore-gpu-blocklist']}});
for(const stage of ['homeward','city','coast','canyon']){
 test('one local drive and one exit from '+stage,async({page})=>{
  test.setTimeout(165000);
  const leaks:string[]=[];
  page.on('request',r=>{if(/posthog/.test(r.url()))leaks.push(r.url())});
  const errors:string[]=[];
  page.on('pageerror',err=>errors.push(err.message));
  const rows=()=>page.evaluate(()=>(window as any).outrunLocalStats.map((e:any)=>({name:e.event,...e.properties})));
  await page.goto(site.href);
  await page.locator('button[data-stage='+stage+']').click();
  await page.locator('#start-race').click();
  await page.locator('#game-loading').waitFor({state:'hidden',timeout:110000});
  const track=stage==='homeward'?page.frame({url:/\/src\/homeward\/$/})!:page;
  await track.locator('[data-gas-ready]').first().waitFor({state:'visible',timeout:30000});
  expect((await rows()).filter((e:any)=>e.name==='drive_started')).toHaveLength(0);
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(()=>(window as any).outrunLocalStats.some((e:any)=>e.event==='drive_started'),null,{timeout:28000});
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('p');
  await track.locator('#tp-more').click({timeout:12000});
  await expect(track.locator('#tp-share-stats')).toHaveText('本機統計測試　開');
  await track.locator('#tp-back').click();
  await track.locator('#tp-resume').click();
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(750);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('p');
  await track.locator('#tp-exit').click({timeout:7000});
  await track.locator('#exit-accept').click({timeout:7000});
  await page.locator('#start-race').waitFor({timeout:15000});
  const log=await rows();
  expect(log.filter((r:any)=>r.name==='drive_started')).toHaveLength(1);
  expect(log.filter((r:any)=>r.name==='drive_ended')).toMatchObject([{outcome:'exit',stage}]);
  expect(log.some((r:any)=>r.name==='drive_sector'&&r.stage===stage)).toBe(true);
  expect(errors).toEqual([]);
  expect(leaks).toEqual([]);
 });
}
test.describe('mobile statistics setting',()=>{
 test.use({viewport:{width:880,height:400},hasTouch:true,isMobile:true});
 test('Homeward keeps the opt-out across reload and reports a failed load once',async({page})=>{
  test.setTimeout(180000);
  const frame=page.frameLocator('#homeward-stage');
  const share=frame.locator('#tp-share-stats');
  const rows=()=>page.evaluate(()=>(window as any).outrunLocalStats.map((p:any)=>p.properties.fault));
  for(const enabled of [true,false]){
   await page.goto(site.href);
   await page.locator('#boot-enter').tap();
   await page.locator('button[data-stage=homeward]').tap();
   await page.route('**/src/homeward/',route=>route.abort(),{times:1});
   await page.locator('#start-race').tap();
   await expect(page.locator('#game-loading')).toHaveAttribute('data-phase','error',{timeout:25000});
   expect(await rows()).toEqual(enabled?['load']:[]);
   await page.locator('#stage-retry').tap();
   await expect(page.locator('#game-loading')).toBeHidden({timeout:100000});
   await frame.locator('#pause').tap();
   await frame.locator('#tp-more').tap();
   await expect(share).toHaveAttribute('aria-pressed',String(enabled));
   if(enabled){
    await share.tap();
    await expect(share).toHaveAttribute('aria-pressed','false');
   }
  }
 });
});
