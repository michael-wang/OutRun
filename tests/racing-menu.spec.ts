import {test,expect,type Page} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
const shot=(page:Page,name:string)=>page.screenshot({path:test.info().outputPath(name+'.png')});
test.use({serviceWorkers:'block'});

test('selected course shows its driven distance and separate pace estimates',async({page})=>{
  await page.goto(site.href);
  await expect(page.getByRole('link',{name:'Credit',exact:true})).toHaveAttribute('href',/music-credits\.html$/);
  for(const [id,km,race,tour] of [['coast','9.80',3,5],['city','7.11',2,4],['canyon','12.00',4,6],['homeward','21.60',5,10]]){
    await page.locator('button[data-stage='+id+']').click();
    await expect(page.locator('#start-race')).not.toBeFocused();
    await expect(page.locator('.stage-facts > *')).toHaveText([km+' km','計時賽約 '+race+' 分','漫遊約 '+tour+' 分']);
  }
});

test.describe('phone mode selection',()=>{
  test.use({viewport:{width:732,height:329},isMobile:true,hasTouch:true});
  for(const stage of ['homeward','coast','city','canyon'])for(const [mode,car] of [['race','Swallow62-R7'],['tour','Mandarin-SUN-062-R7']]){
    test('tapping '+stage+' highlights the 62 and waits for '+mode,async({page})=>{
      await page.goto(site.href);
      await page.locator('#boot-enter').tap();
      const card=page.locator('.mini-stage[data-stage='+stage+']'),race=page.locator('#start-race');
      await expect(page.locator('.mini-stage[data-stage=homeward]')).toHaveAttribute('aria-pressed','true');
      await expect(race).not.toBeFocused();
      if(mode==='tour'){
        await page.locator('.mini-stage[data-stage='+(stage==='city'?'coast':'city')+']').tap();
        await expect(race).toBeFocused();
      }
      await card.tap();
      await expect(card).toHaveAttribute('aria-pressed','true');
      await expect(race).toBeFocused();
      await expect(page.locator('#game-loading')).toBeHidden();
      await page.locator('#start-'+mode).tap();
      await expect(page.locator('#game-loading')).toHaveAttribute('data-stage',stage);
      const frame=stage==='homeward'?page.frameLocator('#homeward-stage'):page;
      await expect(frame.locator('[data-gas-ready]').first()).toBeVisible({timeout:90000});
      await expect(frame.locator('html')).toHaveAttribute('data-player-car',car);
    });
  }
});

test('the baseball van starts at school and leaves no story UI in the next tour',async({page})=>{
  test.setTimeout(210000);
  const bad:string[]=[];
  page.on('pageerror',error=>bad.push(error.message));
  page.on('request',request=>{if(request.url().includes('/.local/'))bad.push(request.url());});
  await page.goto(site.href);
  const bus=page.locator('#start-baseball');
  await page.locator('button[data-stage=coast]').click();
  await expect(bus).toBeHidden();
  await page.locator('button[data-stage=homeward]').click();
  await expect(bus).toHaveAccessibleName(/棒球小巴.*故事模式/);
  await bus.click();
  const home=page.frameLocator('#homeward-stage');
  const ready=home.locator('[data-gas-ready]').first();
  await expect(ready).toBeVisible({timeout:90000});
  await expect(home.locator('html')).toHaveAttribute('data-player-car','Seabreeze-Classic-09');
  await expect(home.locator('#town-cue')).toContainText('靠右接人');
  await expect(home.locator('#homeward-timer')).toBeHidden();
  await expect(home.locator('#town-next,#sight-enter')).toHaveCount(0);
  await expect(home.locator('#startAt')).toHaveValue('1100');
  await page.keyboard.down('w');
  await expect(ready).toBeHidden();
  await page.keyboard.up('w');
  for(const id of ['pause','tp-end','tp-exit','exit-accept'])await home.locator('#'+id).click();
  await expect(bus).toBeVisible();
  await page.locator('#start-tour').click();
  await expect(ready).toBeVisible({timeout:90000});
  await expect(home.locator('html')).toHaveAttribute('data-player-car','Mandarin-SUN-062-R7');
  await expect(home.locator('#coach-mirror,#town-cue,#pickup-flag')).toHaveCount(0);
  expect(bad).toEqual([]);
});

for(const earned of [false,true]){
  test('one press starts a tour on the selected route, earned='+earned,async({page})=>{
    test.setTimeout(120000);
    await page.setViewportSize({width:915,height:412});
    const key='outrun.homeward.mandarin.v1';
    await page.goto(site.href);
    if(earned){
      await page.evaluate(k=>localStorage.setItem(k,'1'),key);
      await page.reload();
    }
    await page.locator('button[data-stage=homeward]').click();
    const race=page.locator('#start-race'),tour=page.locator('#start-tour');
    await expect(race).toHaveAccessibleName(/海燕 62.*計時賽/);
    await expect(tour).toHaveAccessibleName(/小橘.*漫遊模式/);
    await expect(page.locator('.drive-actions button:visible')).toHaveCount(3);
    await page.keyboard.press('c');
    await expect(tour).toBeFocused();
    await page.keyboard.press('c');
    await expect(page.locator('#start-baseball')).toBeFocused();
    await page.keyboard.press('c');
    await expect(race).toBeFocused();
    if(earned){
      await page.keyboard.press('c');
      await page.keyboard.press('Enter');
    }else await tour.click();
    const home=page.frameLocator('#homeward-stage');
    await expect(home.locator('[data-gas-ready]')).toBeVisible({timeout:90000});
    await expect(home.locator('html')).toHaveAttribute('data-player-car','Mandarin-SUN-062-R7');
    await expect(home.locator('[data-cp-time]')).toBeHidden();
    await expect(home.locator('.cp-stopwatch')).toBeHidden();
    await expect(home.locator('.cp-meter')).toBeVisible();
    expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe(earned?'1':null);
  });
}

test('boot, four previews and input ownership before the coast module',async({page})=>{
  await page.setViewportSize({width:1440,height:850});
  const requests:string[]=[];
  page.on('request',req=>requests.push(req.url()));
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    const buttons=Array.from({length:18},()=>({pressed:false,value:0}));
    buttons[0].pressed=true; // Cross may still be held on return from Results.
    const pad={connected:true,mapping:'standard',buttons,axes:[0,0]};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
    (window as any).menuPad=pad;
  });
  let release!:()=>void;
  const hold=new Promise<void>(resolve=>release=resolve);
  await page.route('**/racing-menu-*.js',async route=>{await hold;await route.continue();});
  await page.goto(site.href,{waitUntil:'domcontentloaded'});
  await expect(page.locator('#boot')).toBeVisible();
  await expect(page.locator('#runtime-readout')).toBeVisible();
  await expect(page.locator('#game-version')).toHaveText(/^v\d+\.\d+\.\d+(?:-dev\.\d+)?$/);
  await shot(page,'boot');
  release();
  const stage=(id:string)=>page.locator('.mini-stage[data-stage='+id+']');
  await expect(stage('homeward')).toHaveAttribute('aria-pressed','true');
  await shot(page,'menu-homeward');
  await page.evaluate(()=>{(window as any).menuPad.buttons[0].pressed=false;});
  await page.keyboard.press('ArrowRight');
  await expect(stage('coast')).toBeFocused();
  await expect(stage('coast')).toHaveAccessibleName('暮潮線 待施工');
  await expect(page.locator('#start-race')).toHaveText(/計時賽/);
  await page.keyboard.press('ArrowRight');
  await expect(stage('city')).toBeFocused();
  await expect(stage('city')).toHaveAccessibleName('城際線 待施工');
  await expect(page.locator('#start-race')).toHaveAttribute('aria-disabled','false');
  await page.keyboard.press('ArrowRight');
  await expect(stage('canyon')).toHaveAccessibleName('野脊線 待施工');
  await expect(stage('canyon')).not.toContainText(/new/i);
  await expect(page.locator('#start-race')).toHaveText(/計時賽/);
  await page.keyboard.press('ArrowRight');
  await expect(stage('homeward')).toBeFocused();
  await expect(stage('homeward')).toHaveAccessibleName('回帆線');
  await expect(page.locator('.stage-hero h1')).toHaveText('回帆線');
  await expect(page.locator('#start-race')).toHaveAttribute('aria-disabled','false');
  await expect(page.locator('.racing-sr')).toHaveText('回帆線');
  await expect(page.locator('#start-race')).toHaveText(/計時賽/);
  expect(requests.some(url=>url.includes('/src/homeward/')||url.includes('/homeward-greybox/'))).toBe(false);
  await stage('canyon').click();
  await page.waitForTimeout(260); // Capture the settled colour and scale.
  await shot(page,'menu-canyon');
  async function pulse(index:number){
    await page.evaluate(async i=>{
      const button=(window as any).menuPad.buttons[i];
      button.pressed=true;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      button.pressed=false;
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    },index);
  }
  await pulse(4);
  await expect(page.locator('#start-tour')).toBeFocused();
  await pulse(4);
  await expect(page.locator('#start-race')).toBeFocused();
  await pulse(1);
  await expect(stage('canyon')).toBeFocused();
  await pulse(14);
  await expect(stage('city')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#start-race')).toHaveAttribute('aria-disabled','false');
  const axis=(x:number)=>page.evaluate(x=>{(window as any).menuPad.axes[0]=x;},x);
  await axis(.22);
  await page.waitForTimeout(80);
  await expect(stage('city')).toHaveAttribute('aria-pressed','true');
  await axis(.8);
  await page.waitForTimeout(400);
  await expect(stage('canyon')).toHaveAttribute('aria-pressed','true');
  await axis(0);
  await pulse(15);
  await expect(stage('homeward')).toHaveAttribute('aria-pressed','true');
  await pulse(15);
  await expect(stage('coast')).toHaveAttribute('aria-pressed','true');
  expect(requests.some(url=>/main-.*\.js|road-worker|coast-shore|start-(portrait|landscape)\.png/.test(url))).toBe(false);
  // Hold the real stage download to inspect the loading artwork deterministically.
  let resume!:()=>void;
  const stageDownload=new Promise<void>(resolve=>resume=resolve);
  await page.route('**/main-*.js',async route=>{await stageDownload;await route.continue();});
  await pulse(0);
  await expect(page.locator('#start-race')).toBeFocused();
  await pulse(0);
  await expect(page.locator('#racing-menu')).toHaveCount(0);
  await expect(page.locator('#game-loading')).toBeVisible();
  await expect(page.locator('#runtime-readout')).toBeVisible();
  await page.locator('#stage-art img').evaluate((img:HTMLImageElement)=>img.decode());
  await shot(page,'stage-loading');
  resume();
  expect(errors).toEqual([]);
});

test('a failed stage module can be retried with a clean stage document',async({page})=>{
  await page.setViewportSize({width:640,height:360});
  let fail=true;
  await page.route('**/main-*.js',route=>fail?route.abort():route.continue());
  await page.goto(site.href);
  await page.locator('[data-stage=coast]').click();
  await page.locator('#start-race').click();
  await expect(page.locator('#stage-retry')).toBeVisible();
  fail=false;
  await page.locator('#stage-retry').click();
  await expect(page.locator('html')).toHaveAttribute('data-drive-mode','ready',{timeout:90000});
  await expect(page.locator('#game-loading')).toBeHidden();
  await page.locator('#race-start').click();
  await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:10000});
});

test('boot retry recovers when the entry script is unavailable',async({page})=>{
  await page.route('**/assets/menu-*.js',route=>route.abort());
  await page.goto(site.href);
  await expect(page.locator('#boot-error')).toBeVisible();
  await page.unroute('**/assets/menu-*.js');
  await page.locator('#boot-error button').click();
  await expect(page.locator('[data-stage=homeward]')).toHaveAttribute('aria-pressed','true');
});

test('city enters through stage three, releases input and can re-enter',async({page})=>{
  await page.goto(site.href);
  for(let visit=0;visit<2;visit++){
    await page.getByRole('button',{name:'城際線 待施工',exact:true}).click();
    await page.locator('#start-race').click();
    const city=page.locator('#city-stage');
    await expect(city).toHaveAccessibleName('城際快線');
    await expect(city).toHaveAttribute('data-race-phase','ready',{timeout:90000});
    await city.locator('#go').click();
    await expect(city).toHaveAttribute('data-race-phase','playing');
    await expect(city.locator('#info')).toContainText('km/h');
    await page.keyboard.press('Escape');
    await city.locator('#tp-end').click();
    await city.locator('#tp-exit').click();
    await page.locator('#exit-accept').click();
    await expect(city).toHaveCount(0);
    await expect(page.locator('.mini-stage[data-stage=city]')).toHaveAttribute('aria-pressed','true');
  }
});

test('stage selector discovers a standard pad beside an idle device and consumes held confirm once',async({page})=>{
  await page.setViewportSize({width:844,height:390});
  await page.addInitScript(()=>{
    const make=(index:number,mapping:string)=>({index,id:'pad'+index,mapping,connected:true,axes:[0,0,0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))});
    const pad=make(1,'standard'),pads=[make(0,''),pad];
    Object.assign(window,{selectorPad:pad});
    Object.defineProperty(navigator,'getGamepads',{value:()=>pads});
  });
  await page.goto(site.href);
  await expect(page.locator('[data-stage=homeward]')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-stage=coast]')).toBeFocused();
  await page.evaluate(()=>{(window as any).selectorPad.axes[1]=.9;});
  await expect(page.locator('[data-stage=city]')).toBeFocused();
  await page.evaluate(()=>{const pad=(window as any).selectorPad;pad.axes[1]=0;pad.buttons[0].pressed=true;});
  await expect(page.locator('#start-race')).toBeFocused();
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(page.locator('#start-race')).toBeFocused();
  await page.evaluate(()=>{(window as any).selectorPad.buttons[0].pressed=false;});
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await page.evaluate(()=>{(window as any).selectorPad.buttons[0].pressed=true;});
  await expect(page.locator('#city-stage')).toHaveAttribute('data-race-phase','ready',{timeout:90000});
  await expect(page.locator('#go')).toBeVisible();
  // Count ready frames even on software WebGL where a frame can take longer than 300 ms.
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(page.locator('#go')).toBeVisible();
  await page.evaluate(()=>{const pad=(window as any).selectorPad;pad.buttons[0].pressed=false;pad.buttons[1].pressed=true;});
  await expect(page.locator('#exit-cancel')).toBeFocused({timeout:30000});
  await page.locator('#exit-accept').click();
  await expect(page.locator('.mini-stage[data-stage=city]')).toHaveAttribute('aria-pressed','true',{timeout:30000});
});

test('first connection tap enters car selection, stick switches cars and back keeps the route',async({page})=>{
  await page.setViewportSize({width:844,height:390});
  await page.addInitScript(()=>{
    const pad={id:'DualSense 054c',index:0,connected:false,mapping:'standard',axes:[0,0],
      buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
    Object.defineProperty(navigator,'getGamepads',{value:()=>pad.connected?[pad]:[]});
    const frame=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    Object.assign(window,{control:async(key:string)=>{
      if(key==='connect'){
        pad.connected=true;
        pad.buttons[0].pressed=true;
        window.dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:pad}));
        pad.buttons[0].pressed=false; // Already up before the next animation frame.
      }else if(key==='disconnect'){
        pad.connected=false;
        window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:pad}));
      }else{
        if(key==='stick')pad.axes[0]=.85;
        else pad.buttons[Number(key)].pressed=true;
        await frame();
        pad.axes[0]=0;
        pad.buttons.forEach(b=>b.pressed=false);
      }
      await frame();
    }});
  });
  await page.goto(site.href);
  const guide=page.locator('.pad-guide'),home=page.locator('button[data-stage=homeward]');
  const send=(key:string)=>page.evaluate(k=>(window as any).control(k),key);
  await home.click();
  await expect(guide).toBeHidden();
  await send('connect');
  await expect(page.locator('#start-race')).toBeFocused();
  await expect(guide.locator(':scope > span:visible')).toHaveText(['L選車','×出發','○返回']);
  await send('stick');
  await expect(page.locator('#start-tour')).toBeFocused();
  await expect(home).toHaveAttribute('aria-pressed','true');
  await shot(page,'pad-tour');
  await send('1');
  await expect(home).toBeFocused();
  await expect(guide.locator(':scope > span:visible')).toHaveText(['L選關','×選車']);
  await shot(page,'pad-stage');
  await send('disconnect');
  await expect(guide).toBeHidden();
  await page.evaluate(()=>{window.dispatchEvent(new Event('blur'));window.dispatchEvent(new Event('focus'));});
  await send('connect');
  await expect(page.locator('#start-race')).toBeFocused();
  await send('15');
  await expect(page.locator('#start-tour')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(guide).toBeHidden();
  await expect(page.locator('[data-stage=canyon]')).toBeFocused();
  await send('stick');
  await expect(home).toBeFocused();
  await send('0');
  await send('stick');
  await send('0');
  const frame=page.frameLocator('#homeward-stage');
  await expect(frame.locator('[data-gas-ready]')).toBeVisible({timeout:90000});
  await expect(frame.locator('html')).toHaveAttribute('data-player-car','Mandarin-SUN-062-R7');
});

test('race opens the complete Homeward production entry', async({page})=>{
  test.setTimeout(180000);
  const failures:string[]=[];
  page.on('pageerror',e=>failures.push(e.message));
  page.on('response',response=>{
    if(response.url().includes('/homeward-data/')&&!response.ok()) failures.push(response.url()+': '+response.status());
  });
  await page.goto(site.href);
  await page.locator('[data-stage=homeward]').click();
  await expect(page.locator('#start-race')).toHaveAccessibleName(/海燕 62.*計時賽/);
  await page.locator('#start-race').click();
  await expect(page).toHaveURL(site.href);
  const home=page.frameLocator('#homeward-stage');
  await expect(page.locator('#game-loading')).toBeHidden({timeout:120000});
  await expect(home.locator('#summary')).toContainText('21.60 km',{timeout:120000});
  await expect(home.locator('[data-gas-ready]')).toBeVisible({timeout:120000});
  await expect(home.locator('[data-cp-time]')).toHaveText('70.0');
  await expect(home.locator('html')).toHaveAttribute('data-player-car','Swallow62-R7');
  await expect(home.locator('html')).toHaveAttribute('data-build-commit',/^[0-9a-f]{40}$/);
  await page.keyboard.down('ArrowUp');
  await expect(home.locator('.race-hud-actions [aria-label="暫停"]')).toBeVisible();
  await page.keyboard.up('ArrowUp');
  await expect(home.locator('#hud')).toBeVisible();
  await page.keyboard.press('p');
  await expect(home.locator('#tp-resume')).toBeVisible();
  await expect(home.locator('#tp-steering')).toHaveCount(0);
  await expect(home.locator('#tp-primary button')).toHaveText(['繼續','結束','操控','對調']);
  await home.locator('#tp-end').click();
  await home.locator('#tp-exit').click();
  await home.locator('#exit-accept').click();
  await expect(page.locator('button[data-stage=homeward]')).toBeVisible();
  expect(failures).toEqual([]);
});
