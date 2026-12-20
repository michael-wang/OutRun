import {test,expect,type Page} from '@playwright/test';

test.use({viewport:{width:915,height:412},isMobile:true,hasTouch:true,serviceWorkers:'block'});

async function enterReady(page:Page){
 await page.goto('/');
 await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
 if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').tap();
 await page.locator('[data-stage=coast]').tap();
 await page.locator('#start-race').tap();
 await expect(page.locator('#game-loading')).toBeHidden({timeout:120000});
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','ready');
 await expect(page.locator('#race-start')).toBeVisible();
}
async function expectIconControls(page:Page){
 const controls=page.locator('#steering-strip, #touch button[data-control]');
 await expect(controls).toHaveCount(3);
 await expect(controls.locator('.control-cue,.steer-keys')).toHaveCount(0);
 for(const control of await controls.all()){
  await expect(control.locator('svg')).toBeVisible();
  await expect(control).toHaveAttribute('aria-label',/.+/);
  await expect(control).toHaveCSS('outline-style','none');
 }
}
test('only the accelerator lights up after two seconds on the stationary grid',async({page})=>{
 test.setTimeout(180000);
 await enterReady(page);
 const before=await page.evaluate(()=>{
  const g=(window as any).__drive;
  return {distance:g.driveState().distance,clock:g.race().time,
   rivals:g.race().rivals.map((r:any)=>r.distance)};
 });
 expect(before.clock).toBe(0);
 const gas=page.locator('[data-gas-ready]');
 await expect(gas).toBeVisible();
 await expect(gas).not.toHaveAttribute('data-gas-hint','');
 await expectIconControls(page);
 await expect(page.locator('.race-start')).toHaveCount(0);
 await expect(page.locator('[data-control=gas]')).toHaveAttribute('aria-label','油門');
 await page.keyboard.press('Enter');
 await page.locator('[data-control=brake]').tap();
 await expect(gas).toHaveAttribute('data-gas-hint','');
 await expect(gas).toHaveCSS('animation-name','gas-invite');
 await page.screenshot({path:test.info().outputPath('ready-to-race-915x412.png')});
 await page.waitForTimeout(500);
 const after=await page.evaluate(()=>{
  const g=(window as any).__drive;
  return {distance:g.driveState().distance,clock:g.race().time,
   rivals:g.race().rivals.map((r:any)=>r.distance)};
 });
 expect(after).toEqual(before);
 await page.locator('#race-start').tap();
 await expect(gas).toHaveCount(0);
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:10000});
 await expectIconControls(page);
 await page.screenshot({path:test.info().outputPath('driving-915x412.png')});
 const cues=await page.evaluate(()=>(window as any).__drive.snapshot().audio.raceStartCues);
 expect(cues).toEqual([]);
 const strip=page.getByRole('slider',{name:'方向盤'});
 const box=(await strip.boundingBox())!;
 const session=await page.context().newCDPSession(page);
 for(const [index,position] of [0.40,0.30,0.02,0.60,0.70,0.98].entries()){
  await session.send('Input.dispatchTouchEvent',{type:index===0?'touchStart':'touchMove',
   touchPoints:[{x:box.x+box.width*position,y:box.y+box.height/2}]});
  const direction=position<0.5?'Left':'Right';
  const level=Math.abs(position-.5)<.15?1:Math.abs(position-.5)<.3?2:4;
  await expect(strip).toHaveAttribute('aria-valuetext',`${direction} ${level} of 4`);
  const [left,right]=await strip.locator('g .outer').evaluateAll(nodes=>nodes.map(node=>getComputedStyle(node).fill));
  expect(left).not.toEqual(right);
  expect(direction==='Left'?left:right).toBe('rgb(34, 32, 35)');
  const fill=await strip.evaluate(el=>getComputedStyle(el,'::before').backgroundColor);
  expect(fill).toBe({1:'rgb(255, 237, 97)',2:'rgb(255, 154, 35)',4:'rgb(255, 83, 74)'}[level]);
 }
 await page.screenshot({path:test.info().outputPath('steering-full-right.png')});
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await expect(strip).toHaveAttribute('aria-valuetext','Neutral');
 await session.detach();
});
test('keyboard Space starts immediately with mirrored icon controls',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('first-drive-controls-swapped','true'));
 await enterReady(page);
 await expect(page.locator('#touch')).toHaveClass(/swapped/);
 await expectIconControls(page);
 const gas=await page.locator('[data-control=gas]').boundingBox();
 const steering=await page.locator('#steering-strip').boundingBox();
 expect(gas!.x+gas!.width).toBeLessThan(steering!.x);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expectIconControls(page);
 await page.keyboard.down('Space');
 await expect(page.locator('#race-start')).toHaveAttribute('data-pedal-level','3');
 await page.keyboard.up('Space');
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing');
});
test('pause restart waits for the accelerator on the original grid',async({page})=>{
 test.setTimeout(180000);
 await enterReady(page);
 await page.locator('#race-start').tap();
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:10000});
 await page.keyboard.down('Space');
 await expect.poll(()=>page.evaluate(()=>(window as any).__drive.race().time)).toBeGreaterThan(1);
 await page.keyboard.up('Space');
 await page.locator('#pause').tap();
 await page.keyboard.press('KeyR');
 await expect(page.locator('#tp-cancel')).toBeFocused();
 await page.locator('#tp-accept').tap();
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','ready',{timeout:120000});
 await expect(page.locator('#race-start')).toBeVisible();
 const time=await page.evaluate(()=>(window as any).__drive.race().time);
 expect(time).toBe(0);
 await expectIconControls(page);
});

test('PS4 R2 launches and holds gas while Cross leaves the grid idle',async({page})=>{
 await page.addInitScript(()=>{
  const buttons=Array.from({length:18},()=>({pressed:false,value:0,touched:false}));
  const pad={id:'DualShock standard',mapping:'standard',connected:true,index:0,axes:[0,0,0,0],buttons};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
  (window as any).__readyPad=pad;
 });
 await enterReady(page);
 await page.setViewportSize({width:1440,height:810});
 await page.locator('#race-start').focus();
 // Allow the first gamepad poll to observe the neutral Cross button.
 await page.waitForTimeout(120);
 await page.evaluate(()=>{(window as any).__readyPad.axes[0]=0.4;});
 await expect(page.locator('html')).toHaveAttribute('data-input-mode','gamepad');
 await expect(page.locator('.race-start')).toHaveCount(0);
 for(const control of ['gas','brake']){
  const sizes=await page.locator(`[data-control="${control}"]`).evaluate(button=>{
   const badge=getComputedStyle(button,'::after');
   return {hint:badge.display,icon:button.querySelector('svg')!.getBoundingClientRect().height};
  });
  expect(sizes.hint).toBe('none');
  expect(sizes.icon).toBeGreaterThan(20);
 }
 await page.screenshot({path:test.info().outputPath('gamepad-grid-1440x810.png')});
 await page.evaluate(()=>{
  (window as any).__readyPad.buttons[0]={pressed:true,value:1,touched:true};
 });
 await page.waitForTimeout(200);
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','ready');
 await page.evaluate(()=>{(window as any).__readyPad.buttons[7]={pressed:true,value:1,touched:true};});
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:5000});
 await expect(page.locator('#race-start')).toHaveAttribute('data-pedal-level','3');
});
