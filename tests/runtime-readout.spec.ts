import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
const {version}=JSON.parse(readFileSync('package.json','utf8'));

const base=new URL(process.env.OUTRUN_SITE_BASE??'/','http://127.0.0.1:4173');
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
