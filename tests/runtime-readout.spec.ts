import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
const {version}=JSON.parse(readFileSync('package.json','utf8'));

const base=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
test.use({serviceWorkers:"block"});
for(const viewport of [{width:1366,height:768},{width:732,height:329}]){
 test('version precedes game JS and survives loading at '+viewport.width,async({page})=>{
  await page.setViewportSize(viewport);
  // Leave the HTML and styles intact even when the entry script fails.
  await page.route('**/*.js',route=>route.abort());
  await page.goto(base.href);
  const readout=page.locator('#runtime-readout');
  await expect(readout.locator('#game-version')).toHaveText('v'+version);
  await expect(readout.locator('#drive-fps')).toHaveText('— FPS');
  const anchor=await readout.boundingBox();
  expect(anchor!.x+anchor!.width).toBe(viewport.width-12);
  expect(anchor!.y+anchor!.height).toBe(viewport.height-5);
  await page.unroute('**/*.js');
  await page.reload();
  await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
  if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').click();
  const start=page.locator('#start-race');
  await expect(start).toBeVisible();
  await expect(readout).toHaveCSS('pointer-events','none');
  expect(await readout.boundingBox()).toEqual(anchor);
  const button=(await start.boundingBox())!;
  expect(button.y+button.height).toBeLessThanOrEqual(anchor!.y);
  await page.route('**/assets/main-*.js',route=>route.abort());
  await page.locator('[data-stage=coast]').click();
  await start.click();
  await expect(page.locator('#game-loading')).toBeVisible();
  expect(await readout.boundingBox()).toEqual(anchor);
  await expect(readout.locator('#game-version')).toHaveText('v'+version);
  // Hit testing normally ignores this noninteractive overlay.
  expect(await readout.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   (el as HTMLElement).style.pointerEvents='auto';
   const top=document.elementFromPoint(rect.left+2,rect.top+2);
   (el as HTMLElement).style.removeProperty('pointer-events');
   return el.contains(top);
  })).toBe(true);
 });
}

for(const [width,height] of [[1440,900],[390,844],[691,262],[732,329]])for(const entry of ['','src/homeward/']){
 test('readout without scripts '+width+' '+(entry||'menu'),async({page})=>{
  await page.setViewportSize({width,height});
  await page.route('**/*.js',route=>route.abort());
  await page.goto(new URL(entry,base).href);
  const readout=page.locator('#runtime-readout');
  await expect(readout).toBeVisible();
  await expect(readout.locator('#game-version')).toHaveText('v'+version);
  await expect(readout.locator('#drive-fps')).toHaveText('— FPS');
  const b=await readout.boundingBox();
  expect(b!.x+b!.width).toBeCloseTo(width-12,0);
  expect(b!.y+b!.height).toBeCloseTo(height-5,0);
  expect(await readout.evaluate(el=>{const r=el.getBoundingClientRect();(el as HTMLElement).style.pointerEvents='auto';return el.contains(document.elementFromPoint(r.x+2,r.y+2))})).toBe(true);
 })
}
test('road worker failure stays off road and offers retry',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(window,'Worker',{value:class {constructor(){throw new Error('test no worker')}}})});
 await page.goto(base.href);
 await page.locator('#boot-enter:visible,#start-race:visible').first().waitFor();
 if(await page.locator('#boot-enter').isVisible())await page.locator('#boot-enter').click();
 await page.locator('[data-stage=coast]').click();
 await page.locator('#start-race').click();
 await expect(page.locator('#stage-retry')).toBeVisible({timeout:50000});
 await expect(page.locator('[data-gas-ready]')).not.toBeVisible();
 await expect(page.locator('#game-version')).toHaveText('v'+version);
});

test('normal FPS is subdued, and each alert keeps its full-size unit and warning color',async({page})=>{
 await page.route('**/*.js',route=>route.abort());
 await page.goto(base.href);
 const hud=page.locator('#runtime-readout'),fps=hud.locator('#drive-fps'),unit=fps.locator('small');
 const version=hud.locator('#game-version'),anchor=await version.boundingBox();
 await expect(hud).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
 for(const [level,color] of [['low','rgb(255, 224, 110)'],['warning','rgb(255, 172, 101)'],['critical','rgb(255, 121, 116)']]){
  await fps.evaluate((el,value)=>el.setAttribute('data-level',value),level);
  for(const part of [fps,unit]){
   await expect(part).toHaveCSS('color',color);
   await expect(part).toHaveCSS('font-size','12px');
   await expect(part).toHaveCSS('font-weight','800');
  }
  expect(await version.boundingBox()).toEqual(anchor);
 }
 await fps.evaluate(el=>el.removeAttribute('data-level'));
 await expect(unit).toHaveCSS('font-size','9px');
 for(const part of [fps,unit,version])await expect(part).toHaveCSS('color',/^rgba\(.+, 0\.\d+\)$/);
 expect(await version.boundingBox()).toEqual(anchor);
});
