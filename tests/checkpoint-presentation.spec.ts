import {test,expect} from '@playwright/test';

for(const stage of ['coast','city'] as const){
 const city=stage==='city';
 test(stage+' keeps the modern body and freezes the visible race HUD behind pause',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('outrun-player-car-v1','classic'));
  await page.goto('/');
  await expect(page.locator('#start-race')).toBeVisible();
  await expect(page.locator('#player-car-select')).toHaveCount(0);
  await page.keyboard.press('c');
  await page.locator('[data-stage='+stage+']').click();await page.locator('#start-race').click();
  const start=page.locator(city?'#go':'#race-start');await start.click({timeout:50000});
  if(process.env.OUTRUN_OPTION_B_EVIDENCE)await expect(page.locator('html')).toHaveAttribute('data-player-car','option-b');
  const hud=page.locator('.checkpoint-hud'),clock=hud.locator('[data-cp-time]');
  await expect(hud).toBeVisible();
  const progress=hud.getByRole('progressbar');
  await expect(progress).toHaveAttribute('aria-valuenow','0');
  await expect(hud.locator('[data-cp-target]')).toHaveText('檢查點');
  await expect(hud.locator('.cp-stopwatch')).toBeVisible();
  await expect(hud.locator('[data-cp-distance]')).toHaveCount(0);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(550);await page.keyboard.up('ArrowUp');
  await page.keyboard.press(city?'Escape':'p');
  await expect(hud).toHaveAttribute('data-frozen','');
  await expect(hud).toBeVisible();
  await expect(page.locator(city?'#info':'#speed')).toBeVisible();
  const frozen=await clock.textContent(),position=await progress.getAttribute('aria-valuenow');
  const camera=()=>page.evaluate(()=> (window as any).__drive?.snapshot().camera.position??null);
  const pose=await camera();
  await page.waitForTimeout(850);
  await expect(clock).toHaveText(frozen!);
  await expect(progress).toHaveAttribute('aria-valuenow',position!);
  expect(await camera()).toEqual(pose);
  if(city)await page.keyboard.press('Escape');else await page.locator('#tp-resume, #player-play, #resume').filter({visible:true}).first().click();
  await expect(hud).not.toHaveAttribute('data-frozen','');
  await expect(clock).not.toHaveText(frozen!);
  expect(errors).toEqual([]);
 });

 test(stage+' shows a real checkpoint adjustment and emits its chime',async({page})=>{
  await page.addInitScript(()=>{
   const w=window as any,wave=window.OscillatorNode.prototype.start;
   w.cpPitches=[];
   window.OscillatorNode.prototype.start=function(...args){if([523.25,659.25,783.99,1046.5,987.77,1318.51].some(f=>Math.abs(f-this.frequency.value)<.03))w.cpPitches.push(this.frequency.value);return wave.apply(this,args);};
  });
  await page.goto(city?'/?cityView=990':'/');
  if(!city){await page.locator('[data-stage=coast]').click();await page.locator('#start-race').click();}
  await page.locator(city?'#go':'#race-start').click({timeout:50000});
  if(!city)await page.evaluate(()=>{const d=(window as any).__drive;d.manual(true);d.reset({distance:2780,speed:49});d.advance(.95,{gas:true,brake:false,steer:0});});
  else await page.keyboard.down('ArrowUp');
  const hud=page.locator('.checkpoint-hud');
  await expect(hud.locator('[data-cp-pass]')).toBeVisible({timeout:12000});
  if(city)await page.keyboard.up('ArrowUp');
  await expect(hud.locator('[data-cp-adjust]')).toHaveText(/^([+−]?\d+(\.\d+)?) s$/);
  const data=await page.evaluate(city=>{
   const w=window as any;
   return {gate:(city?w.cityDrive().checkpoint:w.__drive.arcadeCheckpoints()).events.at(-1),notes:w.cpPitches};
  },city);
  expect(data.gate.kind).toBe('gate');expect(data.notes.length).toBe(data.gate.bonus?6:3);
  if(data.gate.bonus)await expect(hud.locator('[data-cp-bonus]')).toHaveText('+'+data.gate.bonus+' s');
  else await expect(hud.locator('[data-cp-rival]')).toBeHidden();
 });
}

test('short clock pulses, freezes in pause, and suppresses animation for reduced motion',async({page})=>{
 // Start with headroom for the first WebGL frame on a software-rendered browser.
 await page.goto('/?cityView=700');await page.locator('#go').click({timeout:50000});
 const hud=page.locator('.checkpoint-hud'),clock=hud.locator('[data-cp-time]');
 await expect(hud).toHaveAttribute('data-urgency',/^(warning|critical)$/,{timeout:15000});
 await expect(clock).toHaveCSS('animation-name','cp-time-pulse');
 await page.keyboard.press('Escape');
 await expect(clock).toHaveCSS('animation-play-state','paused');
 await expect(hud).toBeVisible();
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(clock).toHaveCSS('animation-name','none');
});
