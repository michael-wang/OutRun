import {expect,test} from '@playwright/test';

test.use({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:'block'});

test('the empty shuttle starts its driving music on first throttle before school',async({page})=>{
 await page.goto('/src/homeward/?town=practice');
 await page.locator('#sight-enter').tap();
 const gas=page.locator('[data-gas-ready]').first();
 await expect(gas).toBeVisible({timeout:90000});
 const music=()=>page.evaluate(()=>(window as any).homewardReview.audio().music);
 expect(await music()).toMatchObject({playing:false,time:0});
 await gas.tap();
 await expect.poll(async()=>(await music()).level,{timeout:10000}).toBeCloseTo(.5,2);
 expect(await page.evaluate(()=>(window as any).homewardReview.state().town.trip)).toMatchObject({phase:'pickup',riders:0});
 expect(await music()).toMatchObject({roadPlaying:true,fieldPlaying:false});
});

test('one continuous shuttle mix follows speech, the player slider and a restart',async({page})=>{
 const cues:string[]=[];
 page.on('request',r=>{
  const path=new URL(r.url()).pathname;
  if(path.endsWith('.hwm'))cues.push(path.split('/').pop()!);
 });
 await page.goto('/src/homeward/?town=practice&event=uncle');
 await page.locator('#sight-enter').tap();
 const gas=page.locator('[data-gas-ready]').first();
 await expect(gas).toBeVisible({timeout:90000});
 const music=()=>page.evaluate(()=>(window as any).homewardReview.audio().music);
 const age=(t:number)=>page.waitForFunction(t=>(window as any).homewardReview.episode().age>=t,t);
 expect(cues).toEqual([]);
 await gas.tap();
 await page.keyboard.down('w');
 await expect.poll(async()=>(await music()).level,{timeout:15000}).toBeCloseTo(.5,2);
 await age(1);
 await page.keyboard.up('w');await page.keyboard.down('s');
 await age(3.3);
 const first=await music();
 expect(first.level).toBeCloseTo(.5*10**(-12/20),3);
 await page.keyboard.up('s');await page.locator('#pause').tap();
 await page.locator('#tp-music').press('ArrowRight');
 await expect.poll(async()=>(await music()).volume).toBeCloseTo(.75,2);
 await page.locator('#tp-resume').tap();
 await age(5.95);
 const beep=await music();
 expect(beep.time).toBeGreaterThan(first.time);
 expect(beep.level).toBeCloseTo(.75*10**(-12/20),3);
 // Sample through the team response, including simultaneous voices and the cough.
 const range=await page.evaluate(()=>new Promise<number[]>(resolve=>{
  const review=(window as any).homewardReview;
  let min=1,max=0;
  function sample(){
   const {level}=review.audio().music;
   min=Math.min(min,level);max=Math.max(max,level);
   if(review.episode().age<23)requestAnimationFrame(sample);
   else resolve([min,max]);
  }
  sample();
 }));
 for(const v of range)expect(v).toBeCloseTo(beep.level,3);
 await age(25);
 expect((await music()).level).toBeCloseTo(.75,2);
 expect(cues).toEqual(['baseball-drive.hwm']);
 await page.keyboard.press('r');await page.locator('#tp-accept').tap();
 await expect(gas).toBeVisible();
 expect(await music()).toMatchObject({playing:false,level:0,fieldLevel:0,time:0});
 // The graph outlives a retry. A new volume selected before throttle
 // must still reach its existing master gain.
 await page.locator('#pause').tap();
 await page.locator('#tp-music').press('ArrowLeft');
 await page.locator('#tp-resume').tap();
 await gas.tap();
 await expect.poll(async()=>(await music()).level,{timeout:15000}).toBeCloseTo(.5,2);
});
