import {expect,test} from '@playwright/test';
import type {Mesh,Scene} from 'three';

test('the road crew and steering wheel follow the same chassis displacement as the seats',async({page})=>{
 // Observe the actual Three scene without publishing a new game debug API.
 await page.addInitScript(()=>{
  const observer=new EventTarget(),scenes:Scene[]=[];
  observer.addEventListener('observe',event=>{
   const item=(event as CustomEvent).detail;
   if(item.isScene)scenes.push(item);
  });
  Object.assign(window,{__THREE_DEVTOOLS__:observer,scenes});
 });
 await page.goto('/?car=mandarin');
 await page.locator('button[data-stage=coast]').click();
 await page.locator('#start-tour').click();
 await page.locator('[data-gas-ready]').waitFor({timeout:90000});
 await page.locator('#game-loading').waitFor({state:'hidden'});
 const measured=await page.evaluate(()=>{
  const {scenes}=window as unknown as {scenes:Scene[]};
  const scene=scenes.find(s=>s.getObjectByName('Sea Breeze • R12'))!;
  const car=scene.getObjectByName('stable-cabin')!.parent!;
  const shell=car.children.find(c=>c.children.some(o=>{
   const material=(o as Mesh).material;
   return !Array.isArray(material)&&material?.name.startsWith('01 |');
  }))!;
  const parts=['R7 • Last light','Sea Breeze • R12'].map(name=>car.getObjectByName(name)!);
  parts.push(shell.children.find(o=>o.name==='Steering')!);
  const sample=()=>{
   car.updateWorldMatrix(true,true);
   const inverse=shell.matrixWorld.clone().invert();
   return parts.map(part=>inverse.clone().multiply(part.matrixWorld));
  };
  const pos=car.position.clone(),rot=car.rotation.clone(),base=sample(),y=shell.matrixWorld.elements[13];
  try{
   car.userData.applyChassisMotion(.017,.005);
   const moved=sample();
   return {rise:shell.matrixWorld.elements[13]-y,errors:moved.map((matrix,i)=>
    Math.max(...matrix.elements.map((n,j)=>Math.abs(n-base[i].elements[j]))))};
  }finally{
   car.position.copy(pos);car.rotation.copy(rot);
   car.userData.applyChassisMotion(0,0);car.updateWorldMatrix(true,true);
  }
 });
 expect(measured.rise).toBeCloseTo(.017,8);
 for(const error of measured.errors)expect(error).toBeLessThan(1e-8);
});
