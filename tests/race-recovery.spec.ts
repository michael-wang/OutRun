import {test,expect,type Page} from '@playwright/test';
import {RACE_CHECKPOINT_KEY} from '../src/race-recovery';

test.use({viewport:{width:915,height:412},isMobile:true,hasTouch:true,serviceWorkers:'block'});
async function raceMenu(page:Page){
 await page.goto('/');
 await page.locator('#boot-enter').tap();
 await page.locator('[data-stage=coast]').tap();
 await page.locator('#start-race').tap();
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','ready',{timeout:120000});
 await page.locator('#race-start').tap();
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:process.env.CI?90000:10000});
}
test('phone-call style reload restores race, traffic and time as a paused game',async({page})=>{
 test.setTimeout(240000);
 await raceMenu(page);
 await page.keyboard.down('Space');
 await expect.poll(()=>page.evaluate(()=>(window as any).__drive.race().time),{timeout:15000}).toBeGreaterThan(1.5);
 await page.keyboard.up('Space');
 await page.locator('#pause').tap();
 await expect(page.locator('#trip-pause-dock')).toBeVisible();
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'null'),RACE_CHECKPOINT_KEY);
 expect(saved).not.toBeNull();
 // Coast starts with one pursuit target. Further duels are dispatched in sequence.
 expect(saved.race.rivals).toHaveLength(1);
 expect(saved.race.duels.next).toBe(1);
 expect(saved.traffic.world.cars.length).toBeGreaterThan(0);
 await page.reload();
 await expect(page.locator('#trip-pause-dock')).toBeVisible({timeout:120000});
 await expect(page.locator('#game-loading')).toBeHidden({timeout:120000});
 const recovered=await page.evaluate(()=>{
  const g=(window as any).__drive;
  const snap=g.snapshot();
  return {race:g.race(),state:g.driveState(),traffic:g.trafficWorld(),cameraGap:Math.hypot(...snap.camera.position.map((v:number,i:number)=>v-snap.position[i])),cameraRise:snap.camera.position[1]-snap.position[1],timer:Number(document.querySelector('[data-cp-time]')?.textContent)};
 });
 expect(recovered.state.mode).toBe('paused');
 expect(recovered.cameraGap).toBeGreaterThan(4);
 expect(recovered.cameraRise).toBeGreaterThan(1);
 expect(recovered.timer).toBeGreaterThan(0);
 expect(recovered.state.distance).toBeCloseTo(saved.player.distance,3);
 expect(recovered.race.time).toBeCloseTo(saved.race.time,3);
 expect(recovered.race.rivals.map((r:any)=>r.distance)).toEqual(saved.race.rivals.map((r:any)=>r.distance));
 expect(recovered.traffic.total).toBe(saved.traffic.world.cars.length);
 await page.locator('#tp-resume').tap();
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing');
 await expect.poll(()=>page.evaluate(()=>(window as any).__drive.race().time)).toBeGreaterThan(saved.race.time+.2);
});
test('a deliberate return to stage select clears the checkpoint',async({page})=>{
 test.setTimeout(180000);
 await raceMenu(page);
 await page.keyboard.down('Space');
 await expect.poll(()=>page.evaluate(()=>(window as any).__drive.race().time),{timeout:15000}).toBeGreaterThan(.5);
 await page.keyboard.up('Space');
 await page.locator('#pause').tap();
 await page.locator('#tp-end').tap();await page.locator('#tp-exit').tap();
  await page.locator('#exit-accept').click();
 await expect(page.locator('#racing-menu')).toBeVisible();
 expect(await page.evaluate(key=>localStorage.getItem(key),RACE_CHECKPOINT_KEY)).toBeNull();
});

test('a legacy beach link recovers the ordinary race after an independent development restart',async({page})=>{
 test.setTimeout(240000);
 await raceMenu(page);
 await page.keyboard.down('Space');
 await expect.poll(()=>page.evaluate(()=>(window as any).__drive.snapshot().distance)).toBeGreaterThan(355);
 await page.keyboard.up('Space');
 await page.locator('#pause').tap();
 await page.goto('/?beach2=1&at=4600');
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing',{timeout:90000});
 const checkpoint=()=>page.evaluate(key=>localStorage.getItem(key),RACE_CHECKPOINT_KEY);
 const saved=await checkpoint();expect(saved).not.toBeNull();
 expect(await page.evaluate(()=>(window as any).__drive.snapshot().distance)).toBe(4600);
 await page.locator('#pause').tap();await page.locator('#tp-end').tap();await page.locator('#tp-restart').tap();await page.locator('#tp-accept').tap();
 await expect(page.locator('html')).toHaveAttribute('data-drive-mode','playing');
 expect(await checkpoint()).toBe(saved);
 await page.goto('/?beach2=1');
 await expect(page.locator('#trip-pause-dock')).toBeVisible({timeout:90000});
 expect(await page.evaluate(()=>(window as any).__drive.snapshot().distance)).toBeCloseTo(JSON.parse(saved!).player.distance,3);
 expect(await page.evaluate(()=>(window as any).__drive.macroInspect().beach2)).toBe(true);
});
