import {test,expect} from '@playwright/test';

// Run against the dedicated lab server. The regular browser suite also
// exercises the same dock without lab controls.
test.skip(!process.env.STEERING_LAB,'Requires --mode steering-lab');
test.use({isMobile:true,hasTouch:true,viewport:{width:732,height:329},serviceWorkers:'block'});
for(const vehicle of ['race','tour']){
 test('same-race letter switching, both landscape grips and BAR / '+vehicle,async({page,context})=>{
  test.setTimeout(360000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const sensor={side:1,angle:0};
   Object.assign(window,{sensor});
   Object.defineProperty(screen.orientation,'angle',{get:()=>sensor.side===1?90:270});
   setInterval(()=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{
    beta:sensor.side*sensor.angle,gamma:-90*sensor.side
   })),16);
  });
  const cdp=await context.newCDPSession(page);
  let selected='A';
  for(const stage of ['coast','homeward','city','canyon']){
   await test.step(stage,async()=>{
    await page.goto('/');
    await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
    if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').tap();
    const badge=page.locator('#steering-letter');
    await expect(badge).toHaveText('盲測 '+selected);
    await page.locator('button[data-stage='+stage+']').tap();
    await page.locator('#start-'+vehicle).tap();
    const doc=stage==='homeward'?page.frameLocator('#homeward-stage'):page;
    const root=stage==='city'?page.locator('#city-stage'):doc;
    const q=(s:string)=>root.locator(s);
    const tap=(id:string)=>q('#'+id).tap();
    await q('[data-gas-ready]').first().waitFor({timeout:105000});
    await page.locator('#game-loading').waitFor({state:'hidden',timeout:90000});
    const state=()=>doc.locator('body').evaluate((el,route)=>{
     const w=el.ownerDocument.defaultView as any;
     if(route==='coast'){const s=w.__drive.snapshot();return {s:s.distance,t:s.elapsed,steer:s.appliedSteer};}
     if(route==='city'){const s=w.cityDrive();return {s:s.d,t:s.elapsed,steer:-s.steering};}
     const d=route==='homeward'?w.homewardReview.state():w.mountainGreybox().drive;
     return {s:d.s,t:d.elapsed,steer:(d.m??d.motion).steering};
    },stage);
    const sensor=(angle:number,side=1)=>doc.locator('body').evaluate((el,args)=>{
     Object.assign((el.ownerDocument.defaultView as any).sensor,args);
    },{angle,side});
    const bar=q('#steering-strip');
    const effective=async()=>Number(await bar.evaluate(el=>el.style.getPropertyValue('--effective-steer')));
    const dev=process.env.STEERING_LAB==='dev';
    const pause=async()=>{
     await q('.race-hud-actions [aria-label="暫停"]').tap();
     await expect(q('#tp-candidates button')).toHaveText(['A','B','C','D']);
     await expect(q('#tp-candidates [aria-pressed=true]')).toHaveText(selected);
    };
    await q('#touch [data-control=gas]').tap();
    await pause();
    if(stage==='coast'&&vehicle==='race'){
     for(const [width,height] of [[568,320],[691,262],[844,390],[915,412],[732,329]]){
      await page.setViewportSize({width,height});
      await expect(q('#tp-candidates')).toBeInViewport({ratio:1});
      await expect(q('#tp-tilt')).toBeInViewport({ratio:1});
      if(!dev)expect(await q('#trip-pause-dock').evaluate(el=>[el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth])).toEqual([0,0]);
     }
    }
    if(await q('#tp-steering').getAttribute('aria-checked')!=='true')await tap('tp-steering');
    await expect(q('#tp-steering')).toHaveAttribute('aria-checked','true');
    const order=selected==='A'?'BDCA':'ACBD';
    for(const code of order){
     const before=dev?await state():null;
     const timer=q('[data-cp-time]'),frozen=await timer.first().textContent();
     await q('#tp-candidates button').filter({hasText:code}).tap();
     selected=code;
     await expect(badge).toHaveText('盲測 '+code);
     await expect(q('#tp-candidates [aria-pressed=true]')).toHaveText(code);
     await expect(q('#tp-resume')).toBeFocused();
     if(dev)expect(await state()).toEqual(before);
     expect(await timer.first().textContent()).toBe(frozen);
     if(code==='C'&&process.env.UI_EVIDENCE)
      await page.screenshot({path:process.env.UI_EVIDENCE+'/'+stage+'-'+vehicle+'-pause.png'});
     await tap('tp-resume');
     const sign='AB'.includes(code)?1:-1;
     await sensor(10*sign,'BC'.includes(code)?-1:1);
     await expect.poll(effective).toBeCloseTo(.5*sign,3);
     if(before){
      await expect.poll(async()=>sign*(await state()).steer).toBeGreaterThan(.25);
      await expect.poll(async()=>(await state()).t).toBeGreaterThan(before.t);
     }
     await sensor(0);
     await expect.poll(effective).toBe(0);
     await pause();
    }
    await tap('tp-steering');
    await expect(q('#tp-steering')).toHaveAttribute('aria-checked','false');
    await tap('tp-resume');
    const rect=(await bar.boundingBox())!;
    const move=(type:string,dx=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:
     [{id:1,x:rect.x+rect.width/2+dx,y:rect.y+rect.height/2}]});
    await move('touchStart');await move('touchMove',36);
    await expect.poll(effective).toBeGreaterThan(.25);
    await move('touchMove',-36);
    await expect.poll(effective).toBeLessThan(-.25);
    await move('touchEnd');await expect.poll(effective).toBe(0);
    await page.keyboard.down('ArrowRight');
    if(dev)await expect.poll(async()=>(await state()).steer).toBeGreaterThan(.3);
    await page.keyboard.up('ArrowRight');
    await pause();
    selected=stage==='homeward'?'D':stage==='canyon'?'B':'C';
    await q('#tp-candidates button').filter({hasText:selected}).tap();
    await tap('tp-end');await tap('tp-exit');await doc.locator('#exit-accept').tap();
    await expect(page.locator('#start-race')).toBeVisible();
    await expect(badge).toHaveText('盲測 '+selected);
    console.log(stage,vehicle,'ok');
   });
  }
  expect(errors).toEqual([]);
 });
}
