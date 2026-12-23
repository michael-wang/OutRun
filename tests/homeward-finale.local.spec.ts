import {expect,test} from '@playwright/test';

test.use({viewport:{width:960,height:448},isMobile:true,hasTouch:true,serviceWorkers:'block'});

for(const scenario of ['race','tour','timeout','muted','missing','wrong-cue','tour-missing'] as const){
 test('White Light Harbor music · '+scenario,async({page})=>{
  const tour=scenario==='tour'||scenario==='wrong-cue'||scenario==='tour-missing';
  const muted=scenario==='muted',timeout=scenario==='timeout';
  const fallback=scenario==='missing'||scenario==='wrong-cue'||scenario==='tour-missing';
  const tracks:string[]=[];
  page.on('request',request=>{
   const url=new URL(request.url());
   if(!url.search&&/\/(kibun-issin-1\.mp3|mandarin-finish\.hwm)$/.test(url.pathname))
    tracks.push(url.pathname.split('/').pop()!);
  });
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(({tour,muted})=>{
   localStorage.setItem('outrun.sfxLevel',tour?'0':'1');
   localStorage.setItem('outrun.musicLevel',muted?'0':'0.5');
  },{tour,muted});
  // Fail the recording, not the Vite URL module.
  if(scenario==='missing')await page.route('**/kibun-issin-1.mp3',route=>route.abort());
  if(scenario==='tour-missing')await page.route('**/mandarin-finish.hwm',route=>route.abort());
  if(scenario==='wrong-cue')await page.route('**/mandarin-finish.hwm',route=>
   route.fulfill({path:'public/runtime/homeward-music/mandarin.hwm'}));
  await page.goto('/');
  await page.locator('#boot-enter').tap();
  await page.locator('[data-stage=homeward]').tap();
  await page.locator(tour?'#start-tour':'#start-race').tap();
  const stage=page.frameLocator('#homeward-stage');
  const gas=stage.locator('[data-gas-ready]').first();
  await expect(gas).toBeVisible({timeout:90000});
  await expect(page.locator('#game-loading')).toBeHidden();
  const frame=page.frame({url:/\/src\/homeward\/$/})!;
  await frame.waitForFunction(()=>(window as any).homewardReview);
  const music=()=>frame.evaluate(()=>(window as any).homewardReview.audio().music);
  // Use the dev inspection point to drive the last straight with the real race clock.
  await frame.evaluate(async()=>{
   await (window as any).homewardReview.view(21485);
   document.getElementById('tp-resume')!.click();
  });
  if(!timeout)await page.keyboard.down('ArrowUp');
  if(!muted&&!fallback)await expect.poll(async()=>(await music()).harborReady).toBe(true);
  expect((await music()).harborPlaying).toBe(false);
  if(!timeout){
   await frame.waitForFunction(()=>(window as any).homewardReview.state().phase==='celebrating');
   await page.keyboard.up('ArrowUp');
   expect((await music()).harborPlaying).toBe(!muted&&!fallback);
  }
  await expect(stage.locator('#title')).toHaveText(timeout?'時間到':'分段完成',{timeout:20000});
  expect(tracks).toEqual(muted?[]:[tour?'mandarin-finish.hwm':'kibun-issin-1.mp3']);
  if(fallback){
   expect(await music()).toMatchObject({harborPlaying:false,playing:true});
   await expect.poll(async()=>(await music()).playing).toBe(false);
  }else if(timeout||muted){
   expect(await music()).toMatchObject({harborPlaying:false,playing:false});
  }else{
   const result=await music();
   expect(result).toMatchObject({harborPlaying:true,playing:false});
   expect(result.harborLevel).toBeCloseTo(tour?.5:10**(-7.3/20),4);
   if(!tour)await expect.poll(async()=>(await music()).harborPlaying,{timeout:18000}).toBe(false);
  }
  await stage.locator('#go').tap();
  await expect(gas).toBeVisible();
  expect(await music()).toMatchObject({harborPlaying:false,playing:false,finishing:false});
  expect(errors).toEqual([]);
 });
}
