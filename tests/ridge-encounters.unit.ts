import {expect,it} from 'vitest';
import {Scene} from 'three';
import {disposeScene} from '../src/dispose-scene';
import {newDrive} from '../src/wild-ridge-h1/drive';
import {createEncounter} from '../src/wild-ridge-h1/encounters';
import {encounterView} from '../src/wild-ridge-h1/encounter-view';
import {laneEdge,point} from '../src/wild-ridge-h1/route';
import {advanceFleet,newDriver,roster} from '../src/wild-ridge-h1/traffic';

// Local fixtures, not placements in the playable route.
for(const site of [{kind:'rockfall',at:2210,side:1},{kind:'deer',at:6010,side:-1}] as const){
 it(site.kind+' shares the new road, warning, traffic and swept impact and resets for replay',()=>{
  const event=createEncounter(site),view=encounterView(event),scene=new Scene();
  scene.add(view.root);
  const {at,kind}=site,rock=kind==='rockfall';
  const d=newDrive(at-300);
  const advance=(s:number,dt:number,x=0)=>{
   const prev=d.s,px=d.m.lateral;
   d.s=s;d.m.lateral=x;d.elapsed+=dt;
   return event.step(d,prev,px,dt);
  };
  expect(event.warning(d.s)).toBeNull();
  const trigger=at-(rock?216:137);
  advance(trigger-5,.9);
  expect(event.warning(d.s)).toBeTruthy();
  expect(event.traffic()).toEqual([]);
  advance(trigger+5,.2);
  expect(event.age).toBeCloseTo(.1);
  advance(at-35,rock?2.7:1.8);
  view.update();
  const [body]=event.traffic(),model=view.root.children[0];
  expect(body.avoid).toBe(true);
  expect(Math.abs(body.x)).toBeLessThan(laneEdge(body.s));
  expect(model.visible).toBe(true);
  expect(model.position.distanceTo(point(body.s,body.x,event.pose(0)!.lift))).toBeLessThan(.001);
  if(rock){
   const car=newDriver(5);
   car.s=body.s-13;
   advanceFleet({next:roster.length,cars:[car],decision:0},d,1/60,false,event.traffic());
   expect(car.braking).toBe(true);
  }else expect(body.vx).toBeGreaterThan(0);
  d.m.speed=80;
  advance(body.s-4,.03,body.x);
  expect(advance(body.s+4,.1,body.x)?.kind).toBe(kind);
  expect(d.m.speed).toBeLessThan(80);
  expect(event.traffic().some(b=>Math.abs(b.s-body.s)<1)).toBe(false);
  advance(body.s+4,.1,body.x);
  expect(d.hits).toBe(1);
  event.reset();view.update();
  expect(view.root.children.every(m=>!m.visible)).toBe(true);
  expect(event.traffic()).toEqual([]);
  d.s=trigger;
  advance(at-20,3.9,-4);
  expect(advance(at+6,.32,-4)).toBeUndefined();
  expect(event.age).toBeGreaterThan(4);
  disposeScene(scene);
 });
}
