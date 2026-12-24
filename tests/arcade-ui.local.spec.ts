import {test,expect} from '@playwright/test';
import {existsSync} from 'node:fs';

const stages={coast:'#race-start',city:'#go',canyon:'#mountain-go',homeward:'#touch [data-control=gas]'};
test('Homeward checkpoint retry preserves the explicitly selected development gate',async({page})=>{
 test.skip(!existsSync('content/homeward-d12/atlas.json'),'Homeward bake required');
 test.setTimeout(150000);
 const errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto('/');
 await page.locator('button[data-stage=homeward]').click();
 await page.locator('#start-race').click();
 await page.locator('#homeward-stage').waitFor();
 await page.locator('#game-loading').waitFor({state:'hidden'});
 const home=page.frame({url:/\/src\/homeward\/$/})!;
 await home.locator('#trial-toggle').click();
 const pick=home.locator('#startAt');
 await expect(pick).toBeVisible();
 await pick.selectOption('4370');
 await home.locator('#go').click();
 await expect(home.locator('#watch')).toHaveText('4.37 / 21.60 km',{timeout:30000});
 await expect(home.locator('[data-cp-time]')).toHaveText('11.0');
 await page.keyboard.down('ArrowUp');
 await home.waitForFunction(()=>(window as any).homewardReview.state().s>4665,null,{timeout:60000});
 await page.keyboard.up('ArrowUp');
 await page.keyboard.press('p');
 await expect(home.locator('[data-cp-cleared]')).toHaveText('CP 01');
 await home.locator('#tp-end').click();await home.locator('#tp-jump').click();
 await home.locator('#retry').click();
 await expect(home.locator('#tp-cancel')).toBeFocused();
 await home.locator('#tp-accept').click();
 await expect(home.locator('#watch')).toHaveText('4.65 / 21.60 km',{timeout:30000});
 await expect(home.locator('[data-cp-time]')).toHaveText('59.0');
 await expect(home.locator('[data-cp-pass]')).toBeHidden();
 await expect(pick).toHaveValue('4370');
 await page.keyboard.down('ArrowUp');
 await expect(home.locator('#trial-toggle')).toBeHidden();
 await page.keyboard.up('ArrowUp');
 await page.keyboard.press('r');
 await expect(home.locator('#tp-loss')).toContainText('4.37 km');
 await home.locator('#tp-accept').click();
 await expect(home.locator('#watch')).toHaveText('4.37 / 21.60 km',{timeout:30000});
 expect(errors).toEqual([]);
});

for(const mobile of [false,true])test.describe(mobile?'touch':'desktop',()=>{
 test.use({viewport:mobile?{width:880,height:400}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 for(const [stage,start] of Object.entries(stages))test(stage,async({page})=>{
  test.skip(stage==='homeward'&&!existsSync('content/homeward-d12/atlas.json'),'Homeward bake required');
  test.setTimeout(150000);
  const errors:string[]=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.message);});
  await page.addInitScript(silent=>{
   if(silent)localStorage.setItem('outrun.sfxLevel','0');
   (window as any).chimes=0;
   const ramp=AudioParam.prototype.exponentialRampToValueAtTime;
   AudioParam.prototype.exponentialRampToValueAtTime=function(value,time){
    if(value===880)(window as any).chimes++;
    return ramp.call(this,value,time);
   };
   const buttons=Array.from({length:18},()=>({value:0,pressed:false}));
   (window as any).pad={id:'Xbox',connected:true,index:0,mapping:'standard',buttons,axes:[0,0,0,0]};
   Object.defineProperty(navigator,'getGamepads',{value:()=>[(window as any).pad]});
  },mobile);
  const shot=async(name:string)=>{if(process.env.UI_EVIDENCE)await page.screenshot({path:process.env.UI_EVIDENCE+'/'+stage+(mobile?'-touch-':'-')+name+'.png'});};
  await page.goto('/');
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').click();
  await page.locator('button[data-stage='+stage+']').click();
  await page.locator('#start-race').click();
  if(stage==='homeward')await page.frameLocator('#homeward-stage').locator(start).waitFor({timeout:95000});
  const scene=stage==='homeward'?page.frame({url:/\/src\/homeward\/$/})!:page;
  await scene.locator(start).waitFor({timeout:95000});
  await page.locator('#game-loading').waitFor({state:'hidden',timeout:85000});
  const root=stage==='city'?page.locator('#city-stage'):scene;
  await expect(root.locator('#touch .control-cue,#touch .steer-keys')).toHaveCount(0);
  for(const selector of ['[role=slider]','[data-control=gas]','[data-control=brake]']){
   const button=root.locator('#touch '+selector);
   await expect(button.locator('svg')).toBeVisible();
   await expect(button).toHaveAttribute('aria-label',/.+/);
  }
  const pedal=root.locator('#touch [data-control=gas]');
  await expect(pedal).toHaveAttribute('data-gas-ready','');
  await expect(root.locator('.race-start')).toHaveCount(0);
  const bar=await root.locator('#steering-strip').boundingBox();
  const pedals=await root.locator('[data-touch-pedals]').boundingBox();
  if(mobile)expect(Math.abs(bar!.width-pedals!.height)).toBeLessThan(1);
  else{
   // The five-view HUD keeps the road clear, mirroring the centres of the two controls.
   const width=page.viewportSize()!.width;
   expect(bar!.x).toBeCloseTo(width*.06,0);
   expect(width-pedals!.x-pedals!.width/2).toBeCloseTo(bar!.x+bar!.width/2,0);
   expect(bar!.x+bar!.width).toBeLessThan(width*.25);
   expect(pedals!.x).toBeGreaterThan(width*.75);
  }
  await shot('ready');
  await expect(pedal).toHaveAttribute('data-gas-hint','',{timeout:10000});
  expect(await pedal.evaluate(el=>getComputedStyle(el).animationName)).toBe('gas-invite');
  await shot('prompt');
  expect(await scene.evaluate(()=>(window as any).chimes)).toBe(mobile?0:1);
  const timer=root.locator('[data-cp-time]'),meter=root.locator('.cp-meter'),dial=root.locator('.driver-dial');
  const actions=root.locator('.race-hud-actions:not(.drive-selector-host)');
  const pause=actions.locator('button').last();
  const dock=root.locator('#trip-pause-dock');
  const values=()=>Promise.all([timer.textContent(),meter.getAttribute('aria-valuenow'),dial.textContent()]);
  const grid=await values();
  await expect(actions.locator('button:visible')).toHaveCount(2);
  await expect(actions.locator('button').first()).toHaveAccessibleName(/全螢幕/);
  await expect(pause).toHaveAccessibleName('暫停');
  const selector=root.locator('.drive-views>button');
  await expect(selector).toBeVisible();
  await expect(selector).toHaveText('1/5');
  if(mobile)await selector.tap();else await page.keyboard.press('v');
  await expect(selector).toHaveText('2/5');
  if(mobile)await pause.tap();else await page.keyboard.press('p');
  await expect(dock).toBeVisible();
  await expect(actions).toHaveAttribute('inert','');
  await page.keyboard.press('v');
  await expect(selector).toHaveText('2/5');
  await expect(pedal).not.toHaveAttribute('data-gas-ready','');
  await page.keyboard.press('w');
  await expect(dock).toBeVisible();
  await dock.locator('#tp-resume').click();
  await expect(dock).toBeHidden();
  await expect(pedal).toHaveAttribute('data-gas-ready','');
  await expect(actions).not.toHaveAttribute('inert','');
  await page.keyboard.press('Shift+v');
  await expect(selector).toHaveText('1/5');
  await expect(actions.locator('button:visible')).toHaveCount(2);
  await expect(pedal).toHaveAttribute('data-gas-hint','',{timeout:10000});
  expect(await values()).toEqual(grid);
  if(!mobile)await page.keyboard.down('ArrowUp');
  else{
   const cdp=await page.context().newCDPSession(page);
   const gas=root.locator('#touch [data-control="gas"]'),bar=root.locator('#steering-strip');
   const g=(await gas.boundingBox())!,s=(await bar.boundingBox())!;
   const touchPoints=[{x:g.x+g.width/2,y:g.y+g.height/2,id:1},{x:s.x+s.width*.78,y:s.y+s.height/2,id:2}];
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touchPoints.slice(0,1)});
   await expect(gas).toHaveAttribute('data-pedal-level',/[123]/);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
   await expect(gas).toHaveAttribute('data-pedal-level',/[123]/);
   await expect(bar).toHaveAttribute('data-touch-steer','right');
   await shot('input');
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await expect(gas).toHaveAttribute('data-pedal-level','0');
   await cdp.detach();
  }
  await expect(pedal).not.toHaveAttribute('data-gas-hint','');
  await expect(pedal).not.toHaveAttribute('data-gas-ready','');
  await page.waitForTimeout(2000);
  const title=root.locator('.stage-segment-hud'),label=root.locator('[data-cp-target]');
  if(stage==='canyon'){
   await expect(title.locator('strong')).toHaveText('01　果園集貨棚');
   await expect(title.locator('#ridge-station')).toHaveText(/^0\.\d{2} \/ 12 km　\d+ m　柏油$/);
   await expect(label).toHaveText(/^檢查點　\d+ m$/);
  }else{
   await expect(title).toHaveText(await title.locator('strong').innerText());
   await expect(label).toHaveText('檢查點');
  }
  await expect(root.locator('#race-photo,[data-cp-distance]')).toHaveCount(0);
  const watch=root.locator('.cp-stopwatch');
  const [name,cp,barBox,watchBox,seconds,first]=await Promise.all([title,label,meter,watch,timer,selector].map(el=>el.boundingBox()));
  expect(name!.x+name!.width).toBeLessThan(cp!.x);
  expect(cp!.x+cp!.width).toBeLessThan(barBox!.x);
  expect(barBox!.x+barBox!.width).toBeLessThan(watchBox!.x);
  expect(watchBox!.x+watchBox!.width).toBeLessThan(seconds!.x);
  expect(seconds!.x+seconds!.width).toBeLessThan(first!.x);
  expect(Math.abs(cp!.y+cp!.height/2-seconds!.y-seconds!.height/2)).toBeLessThan(2);
  await shot('drive');
  if(mobile)await pause.tap({timeout:5000});else await page.keyboard.press('p');
  await expect(dock).toBeVisible();
  await expect(selector).toBeVisible();
  expect(await selector.boundingBox()).toEqual(first);
  await expect(root.locator('.drive-selector-host')).toHaveAttribute('inert','');
  await shot('pause');
  if(!mobile)await page.keyboard.up('ArrowUp');
  for(const item of [timer,meter,watch,dial,pause,root.locator('#touch'),root.locator('.stage-segment-hud'),page.locator('#runtime-readout')])await expect(item).toBeVisible();
  await expect(timer).toHaveText(/\d+\.\d/);
  const paused=await values();
  if(!mobile)await expect(root.locator('#touch [data-control="gas"]')).toHaveAttribute('data-pedal-level','3');
  await expect(dock.locator('#tp-swap')).toBeVisible();
  await expect(dock.locator('#tp-more,#rain,#cheers')).toHaveCount(0);
  const effects=dock.locator('#tp-sfx');
  await expect(effects).toHaveAttribute('step','25');
  await expect(effects).toHaveValue(mobile?'0':'100');
  await shot('settings');
  if(mobile){
   const r=(await effects.boundingBox())!;
   for(const value of [0,25,50,75,100,0]){
    await page.touchscreen.tap(r.x+r.width*(.1+value*.008),r.y+r.height/2);
    await expect(effects).toHaveValue(String(value));
   }
  }
  else{
   await effects.focus();
   for(const key of [14,15]){
    await scene.evaluate(async index=>{
     const button=(window as any).pad.buttons[index];
     for(const pressed of [true,false]){
      Object.assign(button,{pressed,value:Number(pressed)});
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     }
    },key);
    await expect(effects).toHaveValue(key===14?'75':'100');
   }
   await page.keyboard.press('ArrowLeft');
   await expect(effects).toHaveValue('75');
   await page.keyboard.press('ArrowRight');
   await expect(effects).toHaveValue('100');
  }
  if(mobile){
   await expect(dock.locator('#tp-steering .steer-directions')).toBeVisible();
   await dock.locator('#tp-tilt').tap();
   await expect(dock.locator('#tilt-resume')).toBeVisible();
   await dock.locator('#tilt-back').tap();
  }else{
   await dock.locator('#tp-help').click();
   const guide=dock.locator('#tp-guide');
   await expect(guide).toContainText('空白鍵');
   await shot('help');
   await scene.evaluate(()=>Object.assign((window as any).pad.buttons[13],{pressed:true,value:1}));
   await expect(guide).toContainText('RT');
   await shot('pad');
   await scene.evaluate(()=>Object.assign((window as any).pad.buttons[13],{pressed:false,value:0}));
   await page.keyboard.press('ArrowUp');
   await expect(guide).toContainText('空白鍵');
   await page.keyboard.press('Escape');
  }
  await dock.locator('#tp-end').click();
  await expect(dock.locator('#tp-restart')).toBeVisible();
  await dock.locator('#tp-restart').click();
  await expect(dock.locator('#tp-cancel')).toBeFocused();
  await page.keyboard.press('r');
  await shot('confirm');
  await dock.locator('#tp-cancel').click({timeout:4000});
  expect(await values()).toEqual(paused);
  await dock.locator('#tp-end-back').click();
  await dock.locator('#tp-resume').click();
  await expect(dock).toBeHidden();
  if(!mobile){
   if(stage==='homeward'){
    const full=scene.locator('#home-full');
    await full.click();
    await expect(full).not.toBeFocused();
    // Immersive ignores transient focus changes for 200 ms while toggling.
    await page.waitForTimeout(250);
   }
   const gas=root.locator('#touch [data-control="gas"]');
   await page.keyboard.down('w');
   await expect(gas).toHaveAttribute('data-pedal-level','3');
   await scene.evaluate(()=>window.dispatchEvent(new Event('blur')));
   await page.keyboard.up('w');
   await expect(dock).toBeVisible();
   await expect(gas).toHaveAttribute('data-pedal-level','3');
   await dock.locator('#tp-resume').click();
   await expect(gas).toHaveAttribute('data-pedal-level','0');
  }
  await page.keyboard.press('r');
  await expect(dock.locator('#tp-cancel')).toBeFocused();
  await dock.locator('#tp-accept').click();
  await expect(dock).toBeHidden();
  await expect(pedal).toHaveAttribute('data-gas-ready','',{timeout:30000});
  await scene.evaluate(()=>Object.assign((window as any).pad.buttons[7],{pressed:true,value:1}));
  await expect(pedal).toHaveAttribute('data-pedal-level','3');
  await expect(pedal).not.toHaveAttribute('data-gas-ready','');
  await scene.evaluate(()=>Object.assign((window as any).pad.buttons[7],{pressed:false,value:0}));
  await expect(pedal).toHaveAttribute('data-pedal-level','0');
  expect(errors).toEqual([]);
 });
});
