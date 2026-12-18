import {expect,test} from '@playwright/test';

for(const [label,width,height] of [['desktop',1440,810],['handset portrait',393,852],['short landscape',740,320]] as const){
 test('stage selection keeps a complete focus frame on '+label,async({page})=>{
  await page.setViewportSize({width,height});
  await page.goto('/');
  const cards=page.locator('.mini-stage');
  await expect(cards).toHaveCount(4);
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
  for(const route of ['city','canyon','homeward','coast']){
    await page.keyboard.press('ArrowRight');
    const selector='[data-stage='+route+']';
    await expect(page.locator(selector)).toHaveAttribute('aria-pressed','true');
    await checkFrame(selector);
  }
  for(const selector of ['#start-tour','#start-race']){
    await page.keyboard.press('c');
    await expect(page.locator(selector)).toBeEnabled();
    await checkFrame(selector);
  }
 });
}
