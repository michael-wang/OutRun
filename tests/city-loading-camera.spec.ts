import {expect,test} from '@playwright/test';

test.use({viewport:{width:960,height:450},isMobile:true,hasTouch:true});

test('City first frame stays upright with a stale animation frame timestamp',async({page})=>{
 test.setTimeout(120_000);
 await page.addInitScript(()=>{
  const state=window as typeof window & {
   cityDrive?:()=>{fov:number};
   cityFirstFrames:{fov:number;covered:boolean}[];
  };
  const native=window.requestAnimationFrame.bind(window);
  state.cityFirstFrames=[];
  window.requestAnimationFrame=callback=>native(now=>{
   if(callback.name!=='frame'||!state.cityDrive||state.cityFirstFrames.length>=6){callback(now);return;}
   const isFirst=state.cityFirstFrames.length===0;
   // A browser frame sampled before scene setup finishes must not
   // extrapolate the chase camera backwards during that first draw.
   callback(isFirst?performance.now()-1500:now);
   state.cityFirstFrames.push({fov:state.cityDrive().fov,covered:!!document.documentElement.dataset.loading});
  });
 });
 await page.goto('/');
 const boot=page.locator('#boot-enter:visible');
 if(await boot.isVisible())await boot.tap();
 else await Promise.race([boot.waitFor(),page.locator('#start-race').waitFor()]);
 if(await boot.isVisible())await boot.tap();
 await page.locator('[data-stage=city]').tap();
 await page.locator('#start-race').tap();
 await expect(page.locator('#game-loading')).toBeHidden({timeout:90_000});
 await expect(page.locator('#city-stage #go')).toBeVisible();
 const frames=await page.evaluate(()=>(window as any).cityFirstFrames as {fov:number;covered:boolean}[]);
 expect(frames.length).toBeGreaterThan(0);
 expect(frames[0].covered).toBe(true);
 for(const frame of frames)expect(frame.fov).toBeCloseTo(53);
});
