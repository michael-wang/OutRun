import {expect,test} from '@playwright/test';

for(const [label,width,height] of [['desktop',1440,810],['handset portrait',393,852],['short landscape',740,320]] as const){
 test('stage selection keeps a complete focus frame on '+label,async({page})=>{
  await page.setViewportSize({width,height});
  await page.goto('/');
  const coast=page.locator('[data-stage=coast]');
  const canyon=page.locator('[data-stage=canyon]');
  const start=page.locator('#start-race');
  const checkFrame=async(card:typeof coast)=>{
   await expect(card).toHaveAttribute('aria-pressed','true');
   const {frame,fits}=await card.evaluate(button=>{
    const css=getComputedStyle(button),box=button.getBoundingClientRect(),clip=button.parentElement!.getBoundingClientRect();
    const o=parseFloat(css.outlineOffset)+parseFloat(css.outlineWidth);
    const footer=document.querySelector('.cabinet-footer')!.getBoundingClientRect();
    return {frame:css.outlineStyle,fits:box.left-o>=clip.left&&box.right+o<=clip.right&&
     box.top-o>=clip.top&&box.bottom+o<=Math.min(clip.bottom,footer.top)};
   });
   expect(frame).toBe('solid');
   expect(fits).toBe(true);
  };
  await checkFrame(coast);
  await page.keyboard.press('ArrowLeft');
  await expect(canyon).toBeFocused();
  await checkFrame(canyon);
  await expect(start).toHaveAttribute('aria-disabled','true');
  await coast.click();
  await checkFrame(coast);
  await expect(start).toHaveAttribute('aria-disabled','false');
  await expect(start).toBeInViewport();
 });
}
