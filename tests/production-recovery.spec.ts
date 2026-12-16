import {test,expect,type Page} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
test.use({viewport:{width:880,height:440}});

async function enter(page:Page,stage:'coast'|'homeward'|'canyon',navigate=true){
 if(navigate)await page.goto(site.href);
 await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
 if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').click();
 await page.locator('button[data-stage='+stage+']').click();
 await page.locator('#start-race').click();
 if(stage==='homeward')await page.waitForURL('**/src/homeward/');
 await page.locator('[data-gas-ready]').waitFor({timeout:120000});
 await page.locator('#game-loading').waitFor({state:'hidden',timeout:90000});
}

test('Wild Ridge can reopen in the same tab without recompiling duplicate fog declarations',async({page})=>{
 test.setTimeout(300000);
 const errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('console',msg=>{if(msg.type()==='error'&&/Shader Error|not compiled|redefinition/.test(msg.text()))errors.push(msg.text());});
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('wild-ridge'))errors.push(r.url());});
 for(let attempt=0;attempt<2;attempt++){
  await enter(page,'canyon',attempt===0);
  await page.keyboard.down('ArrowUp');
  await expect.poll(async()=>Number(await page.locator('#mountain-speed strong').textContent()),{timeout:15000}).toBeGreaterThan(25);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.press('p');
  await page.locator('#tp-exit').click();
  await expect(page.locator('#start-race')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('Homeward production settings cannot silently change the starting gate',async({page})=>{
 test.setTimeout(180000);
 const errors:string[]=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.addInitScript(()=>{
  const buttons=Array.from({length:18},()=>({pressed:false,value:0}));
  const pad={id:'Xbox',connected:true,index:0,mapping:'standard',buttons,axes:[0,0,0,0]};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
 });
 await enter(page,'homeward');
 const input=(button:number|'x'|'y')=>page.evaluate(async key=>{
  const pad=navigator.getGamepads()[0] as any;
  const frame=()=>new Promise(requestAnimationFrame);
  for(const value of [1,0]){
   if(typeof key==='number')pad.buttons[key]={pressed:!!value,value};
   else pad.axes[key==='x'?0:1]=value;
   await frame();await frame();
  }
 },button);
 const grid=page.locator('#trial-toggle'),pick=page.locator('#startAt');
 async function atStart(){
  await expect(grid).toBeVisible();
  await expect(page.locator('#watch')).toHaveText('0.00 / 21.60 km');
  await expect(pick).toHaveValue('0');
 }
 await atStart();
 for(const direction of [14,15,13,12,'x','y'] as const){
  await input(direction);
  await expect(page.locator('#go')).toBeFocused();
  await expect(pick).toBeHidden();
  await expect(pick).toBeDisabled();
  await input(0);
  await atStart();
 }
 await input(15);await input(15);
 await expect(page.locator('#rain')).toBeFocused();
 await input(0);
 await expect(page.locator('#rain')).not.toBeChecked();
 await input(1);
 await atStart();
 await page.keyboard.down('ArrowUp');
 await expect(grid).toBeHidden();
 await page.keyboard.up('ArrowUp');
 await page.keyboard.press('r');
 await expect(page.locator('#tp-cancel')).toBeFocused();
 await page.locator('#tp-cancel').click();
 await expect(page.locator('#tp-resume')).toBeVisible();
 await page.keyboard.press('r');
 await page.locator('#tp-accept').click();
 await atStart();
 expect(errors).toEqual([]);
});

test('a damaged passenger cache recovers online, survives offline and still has a fallback',async({page,context})=>{
 test.setTimeout(360000);
 await enter(page,'homeward');
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const car=page.locator('html');
 await expect(car).toHaveAttribute('data-player-car','Swallow62-R7');
 const damage=()=>page.evaluate(async base=>{
  const name=(await caches.keys()).find(n=>n.startsWith('outrun:'+base+':'))!;
  const cache=await caches.open(name);
  const url=new URL('runtime/homeward-d12/r6g.sea',base).href;
  const bytes=new Uint8Array(await (await cache.match(url))!.arrayBuffer());
  bytes[0]^=1;
  await cache.put(url,new Response(bytes));
  return (await cache.keys()).map(request=>new URL(request.url).pathname.split('/').at(-1));
 },site.href);
 const files=await damage();
 for(const file of ['coast-heroine-r7a','coast-heroine-r7h-race','coast-blonde-bob','coast-blonde-r6d'])
  expect(files).not.toContain(file+'.glb');
 for(const file of ['riviera62-rear-arch-r6','riviera62-forged-wheel-r5'])expect(files).toContain(file+'.glb');
 let retries=0;
 page.on('request',request=>{if(request.url().includes('r6g.sea?')&&request.url().includes('plain=1'))retries++;});
 await enter(page,'coast');
 await expect(car).toHaveAttribute('data-player-car','Swallow62-R7');
 expect(retries).toBe(1);
 await context.setOffline(true);
 await enter(page,'homeward');
 await expect(car).toHaveAttribute('data-player-car','Swallow62-R7');
 expect(retries).toBe(1);
 await damage();
 await enter(page,'coast');
 await expect(car).toHaveAttribute('data-player-car','riviera62-rear-arch-r6');
 await expect(page.locator('.player-car-fallback')).toBeVisible();
 await page.keyboard.down('ArrowUp');
 await expect.poll(async()=>Number(await page.locator('.speed-reading strong').first().textContent()),{timeout:12000}).toBeGreaterThan(0);
 await page.keyboard.up('ArrowUp');
});
