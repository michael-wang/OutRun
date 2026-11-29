import {test,expect} from '@playwright/test';
test.skip(!process.env.OUTRUN_OPTION_B_EVIDENCE,'Private Option B model must be staged locally.');

for(const stage of ['coast','city'] as const)test(stage+' emits real upshifts from both modern exhaust outlets',async({page})=>{
 await page.addInitScript(()=>{
  const w=window as any,events=w.__THREE_DEVTOOLS__=new EventTarget();
  events.addEventListener('observe',({detail:scene}:any)=>{
   if(!scene.isScene)return;
   scene.onAfterRender=()=>{
    const outlets=scene.getObjectByName('coastal-roadster')?.userData.exhaustOutlets??[];
    if(outlets.length!==2||!outlets.every((outlet:any)=>outlet.children.some((child:any)=>child.name==='exhaust-flame'&&child.visible)))return;
    w.shiftFlameOutlets=outlets.map((outlet:any)=>outlet.name);
   };
  });
 });
 await page.goto('/');
 await page.locator('[data-stage='+stage+']').click();
 await page.locator('#start-race').click();
 await page.locator(stage==='city'?'#go':'#race-start').click({timeout:50000});
 await expect(page.locator('html')).toHaveAttribute('data-player-car','option-b');
 await page.keyboard.down('ArrowUp');
 try{
  await expect.poll(()=>page.evaluate(()=>(window as any).shiftFlameOutlets),{timeout:20000})
   .toEqual(['option-b-exhaust-left','option-b-exhaust-right']);
 }finally{await page.keyboard.up('ArrowUp');}
});
