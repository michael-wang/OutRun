import {expect,test} from '@playwright/test';

test('Coast automatic finish braking leaves smoke and marks without changing the race clock',async({page})=>{
 await page.goto('/');
 await page.locator('[data-stage=coast]').click();
 await page.locator('#start-race').click();
 await page.locator('#race-start').click({timeout:60_000});
 await page.evaluate(()=>{
  const g=(window as any).__drive;
  g.manual(true);
  g.reset({distance:10138,speed:72});
 });
 // The existing seek helper keeps the normal arrival state machine but
 // loads its final road mesh before we step across the timing line.
 await expect.poll(()=>page.evaluate(()=>{
  const g=(window as any).__drive;
  g.advance(0);
  return g.wheelContacts().filter((w:any)=>w.onRoad&&w.surface&&Math.abs(w.gap)<.12).length;
 }),{timeout:25_000}).toBeGreaterThanOrEqual(2);
 const arrival=await page.evaluate(()=>{
  const g=(window as any).__drive;
  const drive={gas:true,brake:false,steer:0};
  g.advance(.21,drive);
  const finishTime=g.race().playerFinish;
  const entry=g.driveState().speed;
  for(let i=0;i<8;i++)g.advance(.04,drive);
  return {entry,speed:g.driveState().speed,lock:g.driveState().brakeSlip,
   finishTime,still:g.race().playerFinish,fx:g.tireEffects()};
 });
 expect(arrival.finishTime).toBeGreaterThan(0);
 expect(arrival.still).toBe(arrival.finishTime);
 expect(arrival.entry).toBeGreaterThan(arrival.speed);
 expect(arrival.lock).toBeGreaterThan(.5);
 expect(arrival.fx.particles).toBeGreaterThan(0);
 expect(arrival.fx.segments).toBeGreaterThan(0);
 await page.evaluate(()=>{
  const drive=(window as any).__drive;
  for(let i=0;i<200;i++)drive.advance(.02);
  drive.manual(false);
 });
 await expect(page.locator('#result-replay')).toBeVisible();
 await page.locator('#result-replay').click();
 await expect(page.locator('#race-start')).toBeVisible({timeout:40_000});
});

test('City automatic finish braking applies tire smoke and marks with no driver brake input',async({page})=>{
 await page.goto('/?cityView=7105');
 const go=page.locator('#go');
 await go.click({timeout:60_000});
 await expect.poll(()=>page.evaluate(()=>{
  const d=(window as any).cityDrive();
  return d.phase==='arrival'&&d.brakeLock>0&&d.tireEffects.particles>0&&d.tireEffects.segments>0;
 }),{timeout:15_000,intervals:[20,30,50]}).toBe(true);
 await expect.poll(()=>page.evaluate(()=>{
  const d=(window as any).cityDrive();return [d.phase,d.speed,d.brakeLock];
 })).toEqual(['finish',0,0]);
 await expect.poll(()=>page.evaluate(()=>{
  const {audio}=(window as any).cityDrive();
  return audio?.context==='running'?Math.max(audio.exhaust,audio.intake):Infinity;
 })).toBeLessThan(.005);
 // Result frames keep rendering. They must not turn the idle tone back on.
 await expect.poll(()=>page.evaluate(()=>{
  const {audio,phase}=(window as any).cityDrive();
  return phase==='finish'&&Math.max(audio.exhaust,audio.intake)<.005;
 })).toBe(true);
 await go.click();
 await expect.poll(()=>page.evaluate(()=>{const d=(window as any).cityDrive();return [d.phase,d.tireEffects.segments];})).toEqual(['ready',0]);
});
