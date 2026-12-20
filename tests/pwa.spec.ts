import {test,expect,type Page} from '@playwright/test';

const site=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
const startDistance=2800;
const playUrl=new URL(`?at=${startDistance}&fpsdiag=1&startupdiag=1`,site).href;

async function waitForCoast(page:Page){
 await page.waitForFunction(()=>document.querySelector<HTMLElement>('#game-loading')?.hidden&&
   (window as any).__startupDiagnostics?.report().completed,null,{timeout:process.env.CI?180000:90000});
 const report=await page.evaluate(()=>(window as any).__startupDiagnostics.report());
 for(const name of ['coast-ocean-ready','coast-boats-ready'])
  expect(report.events.find((e:{name:string})=>e.name===name)?.data.active).toBe(true);
 expect(report.finalReadiness.workerInitialized).toBe(true);
 expect(await page.evaluate(()=>!!(window as any).__driveFpsDiagnostics)).toBe(true);
}

test.afterEach(async({context},info)=>{
 if(info.status===info.expectedStatus)return;
 for(const p of context.pages())console.error('PWA page state',p.url(),await p.evaluate(()=>({
  loading:document.querySelector('#game-loading')?.getAttribute('data-phase'),
  driveMode:document.documentElement.dataset.driveMode,
  countdown:document.querySelector('#ready-countdown')?.textContent,
  visibility:document.visibilityState,
  webglLost:(document.querySelector('#view canvas') as HTMLCanvasElement|null)?.getContext('webgl2')?.isContextLost(),
  distance:document.querySelector('#drive-distance')?.textContent,
  detail:document.querySelector('#loading-detail')?.textContent,
  startup:(window as any).__startupDiagnostics?.report()?.finalReadiness ?? null
 })));
});

test('installed coast launches online and offline within its publishing scope',async({page,context,request})=>{
 test.setTimeout(process.env.CI?480000:300000);
 const viewport={width:480,height:270};
 await page.setViewportSize(viewport);
 const errors:string[]=[];
 context.on('response',r=>{
  const url=new URL(r.url());
  if(url.origin===site.origin&&(r.status()>=400||!url.pathname.startsWith(site.pathname)))
   errors.push(r.status()+' '+url.pathname);
 });
 context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 page.on('pageerror',e=>errors.push(e.message));
 const manifestUrl=new URL('manifest.webmanifest',site);
 const manifest=await (await request.get(manifestUrl.href)).json();
 const start=new URL(manifest.start_url,manifestUrl);
 expect(start.href).toBe(site.href);
 expect(new URL(manifest.scope,manifestUrl).href).toBe(site.href);
 expect(manifest.id?new URL(manifest.id,start.origin).href:start.href).toBe(site.href);
 for(const icon of manifest.icons){
  const response=await request.get(new URL(icon.src,manifestUrl).href);
  expect(response.ok()).toBe(true);
  expect((await response.body()).readUInt32BE(16)).toBe(Number(icon.sizes.split('x')[0]));
 }
 await page.goto(playUrl);
 const startButton=page.locator('#start-race');
 await expect(startButton).toBeVisible();
 const footer=await page.locator('.cabinet-footer').boundingBox();
 for(const preview of await page.locator('.mini-stage').all()){
  const box=await preview.boundingBox();
  expect(box!.y+box!.height).toBeLessThanOrEqual(footer!.y);
 }
 await page.locator('[data-stage=coast]').click();
 await startButton.click();
 await waitForCoast(page);
 // The course must never auto-start after loading, including installed PWAs.
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','ready');
 await expect(page.locator('#race-start')).toBeVisible();
 await page.locator('#race-start').click();
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:process.env.CI?90000:10000});
 expect(await page.locator('link[rel=manifest]').evaluate((el:HTMLLinkElement)=>el.href)).toBe(manifestUrl.href);
 const distance=async()=>parseInt((await page.locator('#drive-distance').textContent())!.replaceAll(',',''),10);
 await expect.poll(distance,{timeout:30000}).toBe(startDistance);
 await page.keyboard.down('Space');
 try{await expect.poll(distance,{timeout:60000}).toBeGreaterThan(startDistance);}
 finally{await page.keyboard.up('Space');}
 await page.locator('#pause').click();
 await page.keyboard.press('KeyR');
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','paused');
 await expect(page.locator('#tp-cancel')).toBeFocused();
 await page.locator('#tp-accept').click();
 await waitForCoast(page);
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','ready');
 await expect(page.locator('#race-start')).toBeVisible();
 await expect.poll(distance,{timeout:30000}).toBe(startDistance);
 const registration=await page.evaluate(async()=>(await navigator.serviceWorker.ready).scope);
 expect(registration).toBe(site.href);
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const cacheUrls=await page.evaluate(async scope=>{
  const name=(await caches.keys()).find(n=>n.startsWith('outrun:'+scope+':'))!;
  return (await (await caches.open(name)).keys()).map(req=>req.url);
 },site.href);
 expect(cacheUrls.every(url=>url.startsWith(site.href))).toBe(true);
 expect(cacheUrls.some(url=>url.includes('road-worker-'))).toBe(true);
 for(const file of ['coast-loading-sailboats.jpg','city-loading-cinematic.jpg','wild-ridge-dawn-tea.webp','wild-ridge-dawn-tea-portrait.webp','homeward-after-rain.webp'])
  expect(cacheUrls).toContain(new URL('ui/'+file,site).href);
 for(const file of ['headland-grove.json','oak_color.png','pine_color.png'])
  expect(cacheUrls).toContain(new URL('assets/coast-nature/'+file,site).href);
 const audioUrl=cacheUrls.find(url=>url.endsWith('.mp3'))!;
 expect(await page.evaluate(async url=>{
  const buffer=await (await fetch(url)).arrayBuffer();
  return (await new OfflineAudioContext(1,1,44100).decodeAudioData(buffer)).duration;
 },audioUrl)).toBeGreaterThan(0);
 await page.close();
 await context.setOffline(true);
 const reopened=await context.newPage();
 await reopened.setViewportSize(viewport);
 await reopened.goto(playUrl);
 await reopened.locator('[data-stage=coast]').click();
 await reopened.locator('#start-race').click();
 await waitForCoast(reopened);
 await expect(reopened.locator('html')).toHaveAttribute('data-drive-mode','ready');
 await reopened.locator('#race-start').click();
 await expect(reopened.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:process.env.CI?90000:10000});
 expect(errors).toEqual([]);
});
