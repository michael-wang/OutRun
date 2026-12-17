import {expect,test,type Page} from '@playwright/test';

async function mockPad(page:Page){
 await page.addInitScript(()=>{
  const pad={id:'QA standard gamepad',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],
   buttons:Array.from({length:18},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
  (window as any).resultTestPad=pad;
 });
 return async(buttons:number[]=[],x=0)=>{
  await page.evaluate(({buttons,x})=>{
   const p=(window as any).resultTestPad;
   p.axes[0]=x;
   p.buttons.forEach((b:any,i:number)=>{b.pressed=buttons.includes(i);b.value=Number(b.pressed);});
  },{buttons,x});
  // Give both WebGL game loops a chance to observe the edge.
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 };
}
for(const stage of ['coast','city']){
 for(const outcome of ['finish','timeout']){
  test(stage+' '+outcome+' accepts fresh D-pad/stick and controller confirmation',async({page})=>{
   test.setTimeout(140_000);
   const pad=await mockPad(page);const errors:string[]=[];
   page.on('pageerror',e=>errors.push(e.message));
   const city=stage==='city',finished=outcome==='finish';
   await page.goto(city?'/?cityView='+(finished?7105:0):'/');
   if(!city){await page.locator('[data-stage=coast]').click();await page.locator('#start-race').click();}
   const ready=page.locator(city?'#go':'#race-start');
   await ready.click({timeout:65_000});
   if(city){
    await page.clock.install();
    await pad([0,15]);
    await page.clock.runFor(finished?3500:32_000);
   }else{
    await page.evaluate(finished=>{
     const g=(window as any).__drive;g.manual(true);g.reset({distance:10138,speed:finished?72:0});
    },finished);
    await expect.poll(()=>page.evaluate(()=>{const g=(window as any).__drive;g.advance(0);return g.streaming().ready})).toBe(true);
    await pad([0,15]);
    await page.evaluate(finished=>{
     const g=(window as any).__drive;
     for(let i=0;i<(finished?30:150);i++)g.advance(.12,finished?{gas:true,steer:0,brake:false}:undefined,false);
    },finished);
   }
   const replay=page.locator('#result-replay');
   const back=page.locator('#result-menu');
   if(city)await expect(page.locator('#race-standings')).toHaveAttribute('data-result',outcome);
   else await expect.poll(()=>page.evaluate(()=>(window as any).__drive.arcadeCheckpoints().outcome)).toBe(outcome);
   await expect(replay).toBeFocused();
   await pad();await pad([15]);await expect(back).toBeFocused();
   await pad();await pad([], -.77);await expect(replay).toBeFocused();
   await pad();
   if(finished){
    await pad([0]);
    if(city)await expect(page.locator('#race-standings')).toBeHidden();
    await expect(ready).toBeVisible({timeout:40_000});
    await expect.poll(()=>page.evaluate(city=>city?(window as any).cityDrive().phase:(window as any).__drive.driveState().mode,city)).toBe('ready');
   }else{
    await pad([15]);await expect(back).toBeFocused();await pad();await pad([0]);
    await expect(page.locator('#exit-cancel')).toBeFocused();
    await pad();await pad([15]);await expect(page.locator('#exit-accept')).toBeFocused();
    await pad();await pad([0]);
    await expect(page.locator('#racing-menu')).toBeVisible();
   }
   expect(errors).toEqual([]);
  });
 }
}
