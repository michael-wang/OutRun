import {test,expect} from '@playwright/test';

test.use({viewport:{width:1024,height:576},isMobile:false,hasTouch:false});

test('the main-menu Coast race ignores a civilian pass and gestures once on a completed Rival pass',async({page})=>{
 await page.goto('/');
 await page.locator('[data-stage=coast]').click();
 await page.locator('#start-race').click();
 await page.locator('#race-start').click({timeout:50000});
 const result=await page.evaluate(()=>{
  const g=(window as any).__drive;
  const random=Math.random;
  try{
   g.manual(true);
   // Take a separate lane around the ordinary bus. Force a low roll so
   // the old civilian lottery would visibly applaud if still called.
   Math.random=()=>.10;
   g.reset({distance:350,speed:0});
   const bus=g.trafficWorld().rows.find((row:any)=>row.id===0),lane=bus.lateral<0?4.6:-4.6;
   g.reset({distance:bus.distance-130,speed:75,lateral:lane});
   let regularPassQuiet=false;
   for(let n=0;n<59;n++){
    const s=g.driveState(),steer=Math.max(-1,Math.min(1,s.requiredSteer+(lane-s.lateral)*.2-s.velocityHeading*.27));
    g.advance(.05,{gas:true,brake:false,steer},false);
    if(g.traffic().passedCount){
     const {cheerTime,heroineAction}=g.occupants();
     regularPassQuiet=g.rivalPassCount()===0&&cheerTime<0&&!heroineAction;
     break;
    }
   }
   Math.random=()=>.80;
   g.reset({distance:350,speed:72,lateral:0});
   for(let i=0;i<175;i++){
    const s=g.driveState(),curvature=g.sample(s.distance+s.speed*.14).curvature;
    const grip=16.9+37*g.handling().slideBlend+7.4*(1-Math.min(1,Math.abs(curvature)/.005));
    const goal=curvature*s.speed*s.speed-s.lateral*2-s.velocityHeading*s.speed*1.1;
    const steer=Math.sign(goal)*Math.min(1,.055+.945*Math.pow(Math.abs(goal)/grip,1/1.28));
    g.advance(.075,{gas:true,brake:false,steer},false);
    const {cheerTime,cheer}=g.occupants();
    if(g.rivalPassCount())return {regularPassQuiet,cheerTime,cheer,count:g.rivalPassCount()};
   }
   return {regularPassQuiet,cheerTime:-1,cheer:null,count:0};
  }finally{Math.random=random;}
 });
 expect(result.regularPassQuiet).toBe(true);
 expect(result.count).toBe(1);
 expect(result.cheer).toBe('wave');
 expect(result.cheerTime).toBeGreaterThanOrEqual(0);
 if(await page.evaluate(()=>!!(window as any).breezeReview)){
  const pose=await page.evaluate(()=>{
   const w=window as any;
   // Another completed overtake can start a fresh gesture in the same group.
   const input={gas:true,brake:false,steer:0};
   for(let i=0;i<35&&w.__drive.occupants().cheerTime<.65;i++)w.__drive.advance(.05,input,false);
   w.__drive.advance(0,input);
   const actor=w.breezeReview().actor;
   return {frame:actor.pose,bridge:actor.sceneTime,port:actor.portTime};
  });
  expect(pose).toEqual({frame:955,bridge:-1,port:-1});
  await page.screenshot({path:test.info().outputPath('rival-wave.png')});
 }
});
