import {test,expect} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
test.use({viewport:{width:880,height:400},hasTouch:true,isMobile:true,serviceWorkers:'block'});

test('Homeward recovers a broken map response and one failed sky plate before enabling the pedals',async({page})=>{
 test.setTimeout(120000);
 const url=new URL(site);url.search='?stats=local';
 await page.goto(url.href);
 await page.locator('#boot-enter').tap();
 await page.locator('button[data-stage=homeward]').tap();
 let atlas=0,sky=0;
 await page.route(/\/atlas\.json$/,route=>++atlas===1?
  route.fulfill({contentType:'application/json',body:'{"tiles":['}):route.continue());
 await page.route(/western-squall[^/]*\.webp/,route=>++sky===1?
  route.fulfill({status:503}):route.continue());
 await page.locator('#start-race').tap();
 await expect(page.frameLocator('#homeward-stage').locator('[data-gas-ready]').first()).toBeVisible({timeout:90000});
 await expect(page.locator('#game-loading')).toBeHidden();
 expect({atlas,sky}).toEqual({atlas:2,sky:2});
 expect(await page.evaluate(()=>(window as any).outrunLocalStats.filter((row:any)=>row.properties.fault))).toEqual([]);
});

test('Homeward keeps the fullscreen owner, supports rotation, retry, pause and return without navigation',async({page})=>{
 test.setTimeout(180000);
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  Object.defineProperty(screen.orientation,'lock',{value:async(value:string)=>{document.documentElement.dataset.lock=value;}});
 });
 await page.goto(site.href);
 await page.locator('#boot-enter').tap();
 const fullscreen=()=>page.evaluate(()=>document.fullscreenElement===document.documentElement);
 await expect.poll(fullscreen).toBe(true);
 await expect(page.locator('html')).toHaveAttribute('data-lock','landscape');
 await page.locator('button[data-stage=homeward]').tap();
 const loading=page.locator('#game-loading');
 const frame=page.frameLocator('#homeward-stage');
 await page.route('**/src/homeward/',route=>route.abort(),{times:1});
 await page.locator('#start-race').tap();
 await expect(loading).toHaveAttribute('data-phase','error',{timeout:25000});
 await expect(page.locator('#stage-loading-name')).toHaveText('回帆線');
 expect(await fullscreen()).toBe(true);
 await page.evaluate(()=>{
  const track=document.getElementById('loading-track')!;
  const values:number[]=(window as any).samples=[];
  new MutationObserver(()=>values.push(Number(track.getAttribute('aria-valuenow'))))
   .observe(track,{attributes:true,attributeFilter:['aria-valuenow']});
 });
 await page.locator('#stage-retry').tap();
 await expect(loading).toHaveAttribute('data-phase','loading');
 await expect(loading.locator('img')).toHaveAttribute('src',/homeward-after-rain/);
 await expect(loading).toBeHidden({timeout:100000});
 const values:number[]=await page.evaluate(()=>(window as any).samples);
 expect(values).toEqual([...values].sort((a,b)=>a-b));
 expect(values).toEqual(expect.arrayContaining([5,23,36,80,94,100]));
 expect(await fullscreen()).toBe(true);
 await expect(page).toHaveURL(site.href);
 const gas=frame.locator('[data-control=gas]'),pause=frame.locator('#pause');
 await expect(gas).toHaveAttribute('data-gas-ready','');
 await pause.tap({timeout:5000});
 await frame.locator('#tp-resume').tap();
 await expect(gas).toHaveAttribute('data-gas-ready','');
 await pause.tap();
 // A key can arrive before the first paint after dismissing the pause menu.
 const heldFocus=await frame.locator('#tp-resume').evaluate(button=>{
  if(!(button instanceof HTMLButtonElement))throw Error('Resume button missing');
  button.focus();button.click();
  return document.activeElement===button;
 });
 expect(heldFocus).toBe(false);
 await expect(gas).toHaveAttribute('data-gas-ready','');
 await frame.locator('#home-full').tap();
 await expect.poll(fullscreen).toBe(false);
 await page.setViewportSize({width:390,height:844});
 const rotate=frame.getByRole('button',{name:'切換橫向'});
 await expect(rotate).toBeVisible();
 const settings=await frame.locator('#trial-toggle').boundingBox();
 const panel=await frame.locator('.cp-panel').boundingBox();
 expect(settings!.y).toBeGreaterThan(panel!.y+panel!.height);
 expect(settings!.x+settings!.width).toBeLessThan((await rotate.boundingBox())!.x);
 await rotate.tap({timeout:6000});
 await expect.poll(fullscreen).toBe(true);
 await page.setViewportSize({width:880,height:400});
 await frame.locator('#trial-toggle').tap();
 await frame.locator('#home-return').tap();
 await expect(frame.locator('#exit-cancel')).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(frame.locator('#go')).toBeVisible();
 await frame.locator('#go').tap();
 await gas.tap();
 await expect(gas).not.toHaveAttribute('data-gas-ready','');
 await pause.tap();
 await frame.locator('#tp-end').tap();await frame.locator('#tp-exit').tap();
 await frame.locator('#exit-accept').tap();
 await expect(page.locator('#homeward-stage')).toHaveCount(0);
 await expect(page.locator('button[data-stage=homeward]')).toHaveAttribute('aria-pressed','true');
 expect(await fullscreen()).toBe(true);
 await expect(page.locator('button[data-stage=homeward]')).toBeFocused();
 await page.keyboard.press('ArrowLeft');
 await expect(page.locator('button[data-stage=canyon]')).toHaveAttribute('aria-pressed','true');
 expect(errors).toEqual([]);
});

for(const stage of ['homeward','coast','city','canyon']){
 test(stage+' keeps the paused race until exit is explicitly accepted',async({page})=>{
  await page.goto(site.href);
  await page.locator('#boot-enter').tap();
  await page.locator('[data-stage='+stage+']').tap();
  await page.locator('#start-race').tap();
  const root=stage==='homeward'?page.frameLocator('#homeward-stage'):page;
  const gas=root.locator('[data-gas-ready]').first();
  await gas.waitFor({timeout:90000});
  await expect(page.locator('#game-loading')).toBeHidden({timeout:30000});
  await page.keyboard.down('ArrowUp');
  const speed=root.locator('.speed-reading strong').first();
  await expect.poll(async()=>Number(await speed.innerText()),{timeout:12000}).toBeGreaterThan(20);
  await root.locator('.race-hud-actions [aria-label="暫停"]').tap();
  await page.keyboard.up('ArrowUp');
  const saved=await speed.innerText();
  const exit=root.locator('#tp-exit');
  await root.locator('#tp-end').tap();await exit.tap();
  await expect(root.locator('#exit-cancel')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(root.locator('#trip-pause-dock')).toBeVisible();
  await expect(speed).toHaveText(saved);
  await root.locator('#tp-end-back').tap();await root.locator('#tp-resume').tap();
  await expect(root.locator('#trip-pause-dock')).toBeHidden();
  await root.locator('.race-hud-actions [aria-label="暫停"]').tap();
  await root.locator('#tp-end').tap();await exit.tap();
  await root.locator('#exit-accept').tap();
  await expect(page.locator('#start-race')).toBeVisible();
 });
}
