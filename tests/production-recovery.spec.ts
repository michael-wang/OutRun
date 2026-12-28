import {renderTimeout} from './webgl';
import {test,expect,type Page} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
test.use({viewport:{width:880,height:440}});

async function enter(page:Page,stage:'coast'|'homeward'|'canyon',navigate=true){
 if(navigate)await page.goto(site.href);
 await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
 if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').click();
 await page.locator('button[data-stage='+stage+']').click();
 await page.locator('#start-race').click();
 const root=stage==='homeward'?page.frameLocator('#homeward-stage'):page;
 await root.locator('[data-gas-ready]').waitFor({timeout:120000});
 await page.locator('#game-loading').waitFor({state:'hidden',timeout:90000});
 return root;
}

async function reopenRidge(page:Page){
 test.setTimeout(renderTimeout(300000,480000));
 const errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',msg=>{if(msg.type()==='error'&&/Shader Error|not compiled|redefinition/.test(msg.text()))errors.push(msg.text());});
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('wild-ridge'))errors.push(r.url());});
 for(let attempt=0;attempt<2;attempt++){
  await enter(page,'canyon',attempt===0);
  await page.keyboard.down('ArrowUp');
  await expect.poll(async()=>Number(await page.locator('#mountain-speed strong').textContent()),{timeout:renderTimeout(15000,90000)}).toBeGreaterThan(25);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('p');
  await page.locator('#tp-end').click();await page.locator('#tp-exit').click();
  await page.locator('#exit-accept').click();
  await expect(page.locator('#start-race')).toBeVisible();
 }
 expect(errors).toEqual([]);
}

test('Wild Ridge can reopen in the same tab without recompiling duplicate fog declarations',async({page})=>{
 await reopenRidge(page);
});

test.describe('Wild Ridge mobile fog',()=>{
 test.use({hasTouch:true,isMobile:true,viewport:{width:732,height:329},deviceScaleFactor:3});
 test('compiles the lookup path and restores it after leaving the stage',async({page})=>{
  await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype,source=gl.shaderSource;
   gl.shaderSource=function(shader,text){
    if(text.includes('#define RIDGE_CLOUD_LUT'))document.documentElement.dataset.ridgeLookup='compiled';
    source.call(this,shader,text);
   };
  });
  await reopenRidge(page);
  expect(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-ridge-lookup','compiled');
 });
});

test('Homeward production settings cannot silently change the starting gate',async({page})=>{
 test.setTimeout(renderTimeout(180000,300000));
 const errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.addInitScript(()=>{
  const buttons=Array.from({length:18},()=>({pressed:false,value:0}));
  const pad={id:'Xbox',connected:true,index:0,mapping:'standard',buttons,axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
 });
 const home=await enter(page,'homeward');
 const input=(button:number|'x'|'y')=>home.locator('html').evaluate(async (_,key)=>{
  const pad=navigator.getGamepads()[0] as any;
  const frame=()=>new Promise(requestAnimationFrame);
  for(const value of [1,0]){
   if(typeof key==='number')pad.buttons[key]={pressed:!!value,value};
   else pad.axes[key==='x'?0:1]=value;
   // One polling frame per edge. Two slow frames can trigger held-button repeat.
   await frame();
  }
 },button);
 const grid=home.locator('#trial-toggle'),pick=home.locator('#startAt');
 async function atStart(){
  await expect(grid).toBeVisible();
  await expect(home.locator('#watch')).toHaveText('0.00 / 21.60 km');
  await expect(pick).toHaveValue('0');
 }
 await atStart();
 for(const direction of [14,15,13,12,'x','y'] as const){
  await input(direction);
  await expect(pick).toBeVisible();
  await expect(pick).toBeEnabled();
  await expect(pick).toBeFocused();
  await expect(pick.locator('option')).toHaveCount(16);
  await expect(pick).toHaveValue('0');
  await input(15);
  await expect(pick).not.toHaveValue('0');
  await input(1);
  await atStart();
 }
 await input(15);await input(13);
 await expect(home.locator('#go')).toBeFocused();
 await expect(home.locator('#rain,#cheers,#rival-color')).toHaveCount(0);
 await input(1);
 await atStart();
 await page.keyboard.down('ArrowUp');
 await expect(grid).toBeHidden();
 await page.keyboard.up('ArrowUp');
 await page.keyboard.press('r');
 await expect(home.locator('#tp-cancel')).toBeFocused();
 await home.locator('#tp-cancel').click();
 await expect(home.locator('#tp-resume')).toBeVisible();
 await page.keyboard.press('r');
 await home.locator('#tp-accept').click();
 await atStart();
 // Back at the grid must not unload the course or consume a held confirm.
 await input(1);
 await expect(home.locator('#exit-cancel')).toBeFocused();
 await input(0);
 await atStart();
 await input(1);
 await input(15);
 await expect(home.locator('#exit-accept')).toBeFocused();
 await input(1);
 await atStart();
 await input(15);await input(15);
 const target=Number(await pick.inputValue());
 expect(target).toBeGreaterThan(0);
 await input(0);
 await expect(home.locator('#watch')).toHaveText((target/1000).toFixed(2)+' / 21.60 km');
 await input(1);await input(15);
 // Confirm unloads the game frame before its next animation frame.
 await home.locator('#exit-accept').evaluate(()=>{
  const pad=navigator.getGamepads()[0] as any;
  pad.buttons[0]={pressed:true,value:1};
 });
 const stage=page.locator('button[data-stage=homeward]');
 await expect(stage).toBeFocused();
 await expect(stage).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#racing-menu')).toHaveAttribute('data-pad-focus','stage');
 expect(errors).toEqual([]);
});

test.describe('mobile artwork',()=>{
 test.use({hasTouch:true,isMobile:true});
 test('menu artwork and Homeward loading art decode after an offline return',async({page,context})=>{
  test.setTimeout(180000);
  await enter(page,'homeward');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.locator('#boot-enter').tap({timeout:10000});
  const menuArt=page.locator('.stage-scenery img');
  const checkMenu=async()=>{
   await expect(menuArt).toHaveCount(4);
   // A failed image can still have the right src and a full-size CSS box.
   const sources=await menuArt.evaluateAll(async images=>Promise.all(images.map(async node=>{
    const img=node as HTMLImageElement;
    await img.decode();
    return img.currentSrc;
   })));
   expect(new Set(sources).size).toBe(4);
   await expect(page.locator('.stage-scenery img.current')).toHaveCSS('opacity','1');
  };
  await page.locator('button[data-stage=homeward]').click();
  await checkMenu();
  await page.locator('#start-race').click();
  const loading=page.locator('#game-loading');
  await expect(loading).toBeVisible();
  const art=loading.locator('#stage-art img');
  await expect(art).toHaveAttribute('src',/homeward-after-rain/);
  await art.evaluate(img=>(img as HTMLImageElement).decode());
  await expect(art).toBeVisible();
  await expect(loading.locator('#loading-percent')).toHaveText(/^[1-9]\d*%$/);
  const home=page.frameLocator('#homeward-stage');
  await home.locator('[data-gas-ready]').waitFor({timeout:90000});
  await home.locator('#pause').click();
  await home.locator('#tp-end').click();await home.locator('#tp-exit').click();
  await home.locator('#exit-accept').click();
  await checkMenu();
 });
});

test('a damaged passenger cache recovers online, survives offline and still has a fallback',async({page,context})=>{
 test.setTimeout(360000);
 await enter(page,'homeward');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const car=page.locator('html');
 const homeCar=page.frameLocator('#homeward-stage').locator('html');
 await expect(homeCar).toHaveAttribute('data-player-car','Swallow62-R7');
 const damage=()=>page.evaluate(async base=>{
  const name=(await caches.keys()).find(n=>n.startsWith('outrun:'+base+':'))!;
  const cache=await caches.open(name);
  const url=new URL('runtime/homeward-d12/r12.sea',base).href;
  const bytes=new Uint8Array(await (await cache.match(url))!.arrayBuffer());
  bytes[0]^=1;
  await cache.put(url,new Response(bytes));
  return (await cache.keys()).map(request=>new URL(request.url).pathname.split('/').at(-1));
 },site.href);
 const files=await damage();
 expect(files).toContain('r12.sea');
 expect(files).not.toContain('r6g.sea');
 for(const file of ['coast-heroine-r7a','coast-heroine-r7h-race','coast-blonde-bob','coast-blonde-r6d'])
  expect(files).not.toContain(file+'.glb');
 for(const file of ['riviera62-rear-arch-r6','riviera62-forged-wheel-r5'])expect(files).toContain(file+'.glb');
 let retries=0;
 page.on('request',request=>{if(request.url().includes('r12.sea?')&&request.url().includes('plain=1'))retries++;});
 await enter(page,'coast');
 await expect(car).toHaveAttribute('data-player-car','Swallow62-R7');
 expect(retries).toBe(1);
 await context.setOffline(true);
 await enter(page,'homeward');
 await expect(homeCar).toHaveAttribute('data-player-car','Swallow62-R7');
 expect(retries).toBe(1);
 await damage();
 await enter(page,'coast');
 await expect(car).toHaveAttribute('data-player-car','riviera62-rear-arch-r6');
 await expect(page.locator('.player-car-fallback')).toBeVisible();
 await page.keyboard.down('ArrowUp');
 await expect(page.locator('#app')).toHaveAttribute('data-race-phase','playing');
 // SwiftShader can spend tens of seconds compiling the fallback's first driving frame.
 // Start the acceleration check once the renderer has had a frame to advance physics.
 await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve())));
 await expect.poll(async()=>Number(await page.locator('.speed-reading strong').first().textContent()),{timeout:12000}).toBeGreaterThan(0);
 await page.keyboard.up('ArrowUp');
});
