import {expect,test} from '@playwright/test';

test('City loading reports ordered stages and only reaches 100 after drawing the ready screen',async({page})=>{
 test.setTimeout(90_000);
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{
  const status={draws:0,steps:[] as {percent:number;draws:number;ready:boolean}[]};
  (window as any).cityLoadingTest=status;
  for(const context of [WebGLRenderingContext,WebGL2RenderingContext]){
   for(const key of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced'] as const){
    const proto=context.prototype as any;
    if(!Object.prototype.hasOwnProperty.call(proto,key))continue;
    const draw=proto[key];
    proto[key]=function(this:WebGLRenderingContext,...args:unknown[]){
     const result=draw.apply(this,args),root=this.canvas instanceof HTMLCanvasElement?this.canvas.getRootNode():null;
     if(!status.draws&&root instanceof ShadowRoot&&root.host.id==='city-stage'&&this.getParameter(this.FRAMEBUFFER_BINDING)===null)status.draws++;
     return result;
    };
   }
  }
  const observer=new MutationObserver(()=>{
   const panel=document.getElementById('game-loading');
   const percent=Number(document.getElementById('loading-percent')?.textContent?.match(/^([0-9]+)%$/)?.[1]);
   if(!panel||panel.hidden||!Number.isFinite(percent)||status.steps.at(-1)?.percent===percent)return;
   const root=document.getElementById('city-stage')?.shadowRoot;
   status.steps.push({percent,draws:status.draws,ready:root?.host.getAttribute('data-race')==='ready'&&!!root.getElementById('go')?.matches('.race-ready .race-start')});
  });
  observer.observe(document,{subtree:true,characterData:true,childList:true,attributes:true,attributeFilter:['hidden','aria-busy']});
 });
 await page.goto('/');
 if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches))await page.locator('#boot-enter').click({timeout:45_000});
 await page.locator('[data-stage=city]').click();
 await page.locator('#start-race').click();
 await expect(page.locator('#game-loading')).toBeHidden({timeout:65_000});
 await expect(page.locator('#city-stage #go')).toBeVisible();
 const progress=await page.evaluate(()=>(window as any).cityLoadingTest.steps as {percent:number;draws:number;ready:boolean}[]);
 expect(progress.map(step=>step.percent)).toEqual([0,12,25,46,65,78,93,100]);
 expect(progress.slice(0,-1).every(step=>step.draws===0)).toBe(true);
 expect(progress.at(-1)?.draws).toBeGreaterThan(0);
 expect(progress.at(-1)?.ready).toBe(true);
 expect(errors).toEqual([]);
});
