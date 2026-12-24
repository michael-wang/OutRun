import {test,expect} from '@playwright/test';

for(const stage of ['coast','city','canyon','homeward']){
 test('change starting point without leaving '+stage,async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await page.locator('.mini-stage[data-stage='+stage+']').click();
  await expect(page.locator('#racing-menu select')).toHaveCount(0);
  await page.locator('#start-race').click();
  const root=stage==='homeward'?page.frameLocator('#homeward-stage'):page;
  const grid=root.locator('[data-gas-ready]');
  const ready=async()=>{
   await expect(grid).toBeVisible({timeout:100000});
   await expect(page.locator('#game-loading')).toBeHidden({timeout:30000});
  };
  await ready();
  const canvas=await root.locator('canvas').first().elementHandle();
  const distance=()=>root.locator('html').evaluate((node,id)=>{
   const w=node.ownerDocument.defaultView as any;
   return id==='coast'?w.__drive.snapshot().distance:id==='city'?w.cityDrive().d:
    id==='homeward'?w.homewardReview.state().s:w.mountainGreybox().drive.s;
  },stage);
  const before=await distance();
  await page.keyboard.down('ArrowUp');
  await expect.poll(distance).toBeGreaterThan(before);
  await page.keyboard.up('ArrowUp');
  await root.locator('.race-hud-actions [aria-label="暫停"]').click();
  const frozen=await distance();
  await root.locator('#tp-end').click();
  await root.locator('#tp-jump').click();
  await root.locator('#tp-stations>button').click();
  await expect(root.locator('#tp-jump')).toBeFocused();
  await root.locator('#tp-jump').click();
  const rows=root.locator('#tp-stations button[data-at]');
  await expect(rows).toHaveCount({coast:9,city:6,canyon:10,homeward:16}[stage]!);
  const target=Number(await rows.last().getAttribute('data-at'));
  expect(target).toBeGreaterThan(before);
  await rows.last().click();
  await expect(root.locator('#tp-cancel')).toBeFocused();
  await root.locator('#tp-cancel').click();
  await expect(rows.last()).toBeFocused();
  expect(await distance()).toBe(frozen);
  await rows.last().click();
  await root.locator('#tp-accept').click();
  await ready();
  expect(await distance()).toBeCloseTo(target,2);
  expect(await canvas.evaluate(node=>node.isConnected)).toBe(true);
  expect(errors).toEqual([]);
 });
}
