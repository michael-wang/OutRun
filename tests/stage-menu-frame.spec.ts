import {expect,test} from '@playwright/test';

test('route selection keeps moving while focus follows the mode, with a static reduced-motion fallback',async({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const models=page.locator('.mini-stage .model-view');
  await expect(models).toHaveCount(4);
  const moving=()=>models.evaluateAll(items=>items.map(el=>getComputedStyle(el).animationName!=='none'));
  expect(await moving()).toEqual([true,false,false,false]);
  await page.keyboard.press('ArrowRight');
  const coast=page.locator('.mini-stage[data-stage=coast]');
  await expect(coast).toBeFocused();
  expect(await moving()).toEqual([false,true,false,false]);
  const focusAnimation=await coast.evaluate(el=>getComputedStyle(el).animationName);
  expect(focusAnimation).not.toBe('none');
  expect(focusAnimation).not.toEqual(await models.nth(1).evaluate(el=>getComputedStyle(el).animationName));
  await page.keyboard.press('c');
  const tour=page.locator('#start-tour');
  await expect(tour).toBeFocused();
  await expect(tour).toHaveCSS('animation-name',focusAnimation);
  await expect(coast).toHaveCSS('animation-name','none');
  expect(await moving()).toEqual([false,true,false,false]);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(tour).toHaveCSS('animation-name','none');
  await expect(tour).toHaveCSS('outline-style','solid');
  expect(await moving()).toEqual([false,false,false,false]);
  await expect(coast).toHaveAttribute('aria-pressed','true');
});

for(const [label,width,height] of [['desktop',1440,810],['handset portrait',393,852],['short landscape',740,320]] as const){
 test('stage selection keeps a complete focus frame on '+label,async({page})=>{
  await page.setViewportSize({width,height});
  await page.goto('/');
  const cards=page.locator('.mini-stage');
  await expect(cards).toHaveCount(4);
  await expect(cards.first()).toHaveAttribute('aria-pressed','true');
  await expect(cards.locator('strong')).toHaveText(['回帆線','暮潮線','城際線','野脊線']);
  await expect(cards.locator('.stage-number')).toHaveText(['01','02','03','04']);
  await expect(cards.first().locator('.stage-badge')).toHaveCount(0);
  await expect(cards.locator('svg.stage-badge[aria-label="待施工"]')).toHaveCount(3);
  await expect(page.locator('.stage-grid')).not.toContainText('待施工');
  const checkFrame=async(selector:string)=>{
    const button=page.locator(selector);
    await expect(button).toBeFocused();
    const {frame,fits}=await button.evaluate(el=>{
      const css=getComputedStyle(el),box=el.getBoundingClientRect();
      const o=parseFloat(css.outlineOffset)+parseFloat(css.outlineWidth);
      const limit=document.querySelector(el.matches('.mini-stage')?'.cabinet-footer':'#runtime-readout')!.getBoundingClientRect();
      return {frame:css.outlineStyle,fits:box.left-o>=0&&box.right+o<=innerWidth&&
        box.top-o>=0&&box.bottom+o<=limit.top};
    });
    expect(frame).toBe('solid');
    expect(fits).toBe(true);
  };
  for(const route of ['coast','city','canyon','homeward']){
    await page.keyboard.press('ArrowRight');
    const selector='[data-stage='+route+']';
    await expect(page.locator(selector)).toHaveAttribute('aria-pressed','true');
    const modes=route==='homeward'?['計時賽','漫遊模式','故事模式']:['計時賽','漫遊模式'];
    await expect(page.locator('.drive-actions b:visible')).toHaveText(modes);
    if(route!=='homeward'){
      const badge=page.locator(selector+' .stage-badge');
      await expect(badge).toBeVisible();
      expect(await badge.evaluate(el=>{
        const box=el.getBoundingClientRect(),card=el.parentElement!.getBoundingClientRect();
        return box.left>=card.left&&box.right<=card.right&&box.top>=card.top&&box.bottom<=card.bottom;
      })).toBe(true);
    }
    await checkFrame(selector);
  }
  for(const selector of ['#start-tour','#start-baseball','#start-race']){
    await page.keyboard.press('c');
    await expect(page.locator(selector)).toBeEnabled();
    await checkFrame(selector);
  }
  const link=(await page.locator('.music-credits').boundingBox())!;
  const car=(await page.locator('#start-race').boundingBox())!;
  expect(link.y>=car.y+car.height||link.x+link.width<=car.x).toBe(true);
 });
}
