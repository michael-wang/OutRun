import {describe,it,expect} from 'vitest';
import {sceneryGroundMixAt,sceneryFarReach,type ScenerySection} from '../src/scenery-cross-section';

const fakeStageSection=(kind:ScenerySection['kind'],left:ScenerySection['left'],right:ScenerySection['right']):readonly ScenerySection[]=>[
 {id:'test-section',kind,start:0,end:1500,left,right},
];

describe('Scenery Credibility R1.0 — city cross-section and physical grounding',()=>{
 it('eases role transitions over absolute route distance with no stream chunk seam discontinuity',()=>{
  const sections=[
   ...fakeStageSection('waterfront-left','sea','city'),
   {id:'urban',kind:'urban-both' as const,start:1500,end:3200,left:'city' as const,right:'city' as const},
  ];
  for(const point of [1320,1499,1500,1501,1680]){
   const before=sceneryGroundMixAt(sections,point-.01);
   const after=sceneryGroundMixAt(sections,point+.01);
   expect(Math.abs(before.leftLand-after.leftLand)).toBeLessThan(.001);
   expect(Math.abs(before.rightSea-after.rightSea)).toBeLessThan(.001);
  }
  expect(sceneryGroundMixAt(sections,1300).leftLand).toBe(0);
  expect(sceneryGroundMixAt(sections,1500).leftLand).toBeCloseTo(.5);
  expect(sceneryGroundMixAt(sections,1700).leftLand).toBe(1);
 });
 it('avoids extending far terrain across tight hairpins',()=>{
  expect(sceneryFarReach(0)).toBe(450);
  expect(sceneryFarReach(.0016)).toBeGreaterThan(300);
  expect(sceneryFarReach(.005)).toBe(160);
 });
});
