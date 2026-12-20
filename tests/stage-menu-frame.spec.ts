import {expect,test} from '@playwright/test';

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
    await expect(page.locator('.drive-actions b')).toHaveText(['計時賽','漫遊模式']);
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
  for(const selector of ['#start-tour','#start-race']){
    await page.keyboard.press('c');
    await expect(page.locator(selector)).toBeEnabled();
    await checkFrame(selector);
  }
 });
}
