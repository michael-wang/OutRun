import {readFile} from 'node:fs/promises';
import {test,expect} from '@playwright/test';
test.use({viewport:{width:960,height:540},serviceWorkers:'block',
 launchOptions:{args:['--enable-webgl','--ignore-gpu-blocklist']}});

test('F8 photo includes the real on-screen DOM HUD instead of a diagnostic stripe',async({page})=>{
 test.setTimeout(120000);
 const uploads:string[]=[];
 page.on('request',r=>{if(r.method()==='POST')uploads.push(r.url());});
 await page.goto('/');
 await page.locator('button[data-stage="coast"]').click();
 await page.locator('#start-race').click();
 await page.locator('[data-gas-ready]').waitFor({timeout:90000});
 await expect(page.locator('#race-photo')).toHaveCount(0);
 await page.keyboard.down('ArrowUp');
 await page.locator('#pause').waitFor();
 await page.keyboard.up('ArrowUp');
 // A bright fixed overlay tests the same CSS layer as the real ranking, FPS and controls.
 await page.evaluate(()=>{
  const marker=document.createElement('div');marker.id='screenshot-color-marker';
  marker.textContent='UI MUST BE VISIBLE';
  marker.style.cssText='position:fixed;left:230px;top:130px;width:96px;height:46px;background:rgb(255,0,255);color:white;z-index:99999;pointer-events:none';
  document.body.append(marker);
 });
 const saved=page.waitForEvent('download',{timeout:15000});
 await page.keyboard.press('F8');
 const file=await saved;
 expect(file.suggestedFilename()).toMatch(/^極速漫遊_海濱公路_[\d.]+km_v[\d.]+_.*\.png$/);
 const png='data:image/png;base64,'+(await readFile(await file.path())).toString('base64');
 expect(uploads).toEqual([]);
 const color=await page.evaluate(async(data:string)=>{
  const image=new Image();
  await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=reject;image.src=data;});
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d')!;ctx.drawImage(image,0,0);
  const x=Math.round(278*image.width/innerWidth),y=Math.round(168*image.height/innerHeight);
  return [...ctx.getImageData(x,y,1,1).data];
 },png);
 expect(color[0]).toBeGreaterThan(190);
 expect(color[1]).toBeLessThan(80);
 expect(color[2]).toBeGreaterThan(185);
});

test('picked folder receives a PNG and losing write access falls back to a local download',async({page})=>{
 // Use the temporary test origin's file system, never the user's pictures.
 await page.addInitScript(()=>{
  Object.defineProperty(window,'showDirectoryPicker',{value:async()=>{
   const root=await navigator.storage.getDirectory();
   return root.getDirectoryHandle('test-photos',{create:true});
  }});
  Object.defineProperty(FileSystemDirectoryHandle.prototype,'queryPermission',{
   value:async()=>sessionStorage.revoked?'prompt':'granted'
  });
 });
 await page.goto('/');
 await page.locator('button[data-stage="coast"]').click();
 await page.locator('#start-race').click();
 await page.locator('[data-gas-ready]').waitFor({timeout:90000});
 await page.keyboard.down('ArrowUp');
 await page.locator('#pause').waitFor();
 await page.keyboard.up('ArrowUp');
 await page.locator('#pause').click();
 await page.locator('#tp-help').click();
 await page.locator('#tp-photo-folder').click();
 await expect(page.locator('#tp-photo-default')).toBeVisible();
 await page.keyboard.press('F8');
 await expect(page.locator('#race-photo-result')).toContainText('已存入「test-photos」');
 const saved=await page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory();
  const dir=await root.getDirectoryHandle('test-photos');
  for await(const handle of dir.values()){
   if(handle instanceof FileSystemFileHandle)return (await handle.getFile()).size;
  }
  return 0;
 });
 expect(saved).toBeGreaterThan(10000);
 await page.evaluate(()=>{sessionStorage.revoked='yes';});
 const download=page.waitForEvent('download');
 await page.keyboard.press('F8');
 expect((await download).suggestedFilename()).toContain('_海濱公路_');
 await expect(page.locator('#race-photo-result')).toContainText('改用下載');
 await page.locator('#tp-photo-default').click();
 await expect(page.locator('#tp-photo-default')).toBeHidden();
});
