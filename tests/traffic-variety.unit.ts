import {it,expect} from 'vitest';
import * as THREE from 'three';
import {trafficRecipe,trafficCruise,trafficLayout,Traffic,TRAFFIC_LIMIT} from '../src/traffic';
import {createState} from '../src/handling';
import {straightRoad} from './fixtures/straight-road';

const sample=straightRoad();

it('clusters, gaps and individual personalities are deterministic and mostly slower',()=>{
 for(const seed of [1,2,7]){const a=trafficRecipe(seed,69000);expect(a).toEqual(trafficRecipe(seed,69000));const groups=new Map<number,typeof a>();for(const x of a)groups.set(x.group,[...(groups.get(x.group)??[]),x]);expect([...groups.values()].every(g=>g.length>=1&&g.length<=4)).toBe(true);expect([...groups.values()].some(g=>g.length===1)).toBe(true);expect([...groups.values()].some(g=>g.length>=3)).toBe(true);const gaps=a.slice(1).map((x,i)=>x.distance-a[i].distance);expect(Math.max(...gaps)).toBeGreaterThan(800);expect(Math.max(...gaps)).toBeLessThan(1200);expect(a.length).toBeGreaterThan(350);expect(a.length).toBeLessThan(500);expect(a.filter(x=>x.speed*3.6<180).length/a.length).toBeGreaterThan(.65);expect(a.some(x=>x.speed*3.6>=260&&x.speed*3.6<=290)).toBe(true);expect(a.some(x=>x.type===2&&x.speed*3.6>190)).toBe(true);for(const x of a)expect(x.speed).toBe(trafficCruise(seed,x.id,x.type));for(let t=0;t<600;t+=10)expect(trafficLayout(seed,t,t*110,69000).length).toBeLessThanOrEqual(TRAFFIC_LIMIT);}
});
it('forward impact keeps a mass-sensitive reaction while the civilian resumes driving',()=>{
 const boosts=[],sideVelocities=[];for(const type of [0,1,2,3]){const a=trafficRecipe(1,69000).find(x=>x.type===type)!,traffic=new Traffic(new THREE.Scene(),sample,()=>7,69000,1);traffic.update(0,a.distance-100);traffic.update(.05,a.distance-100);const actor=traffic.inspect().actors.find(x=>x.id===a.id)!;const s={...createState(),distance:a.distance-3,lateral:actor.lateral,speed:80};const e=traffic.hit(0,s,{distance:s.distance-(a.speed+80)*.05,lateral:s.lateral},.05)!;expect(e.relativeSpeed).toBeCloseTo(80);const reaction=traffic.inspect().reactions.find(x=>x.id===a.id)!;
 const boost=reaction.boost;boosts.push(boost);sideVelocities.push(Math.abs(reaction.velocity));expect(boost).toBeGreaterThan(0);let previous=actor.distance;for(let i=1;i<360;i++){traffic.update(.05+i/120,s.distance);const actor=traffic.inspect().actors.find(x=>x.id===a.id);if(actor){expect(actor.speed).toBeGreaterThan(0);expect(actor.stationary).toBeFalsy();expect(actor.distance).toBeGreaterThan(previous);previous=actor.distance;}}traffic.reset();expect(traffic.inspect().reactions).toHaveLength(0);traffic.dispose();}// Lighter vehicles still react more.
 expect(Math.max(...boosts)).toBeLessThanOrEqual(3);
 expect(sideVelocities[0]).toBeGreaterThan(sideVelocities[1]);
 expect(sideVelocities[0]).toBeGreaterThan(sideVelocities[2]);
});
