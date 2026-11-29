import {expect,it} from 'vitest';
import {Color} from 'three';
import {landwardBlock} from '../src/coast-rural-vignette';

it('keeps both fitted fleet boats inside the same repair-shed footprint and draw budget',()=>{
 const sheds=[landwardBlock('boatworks'),landwardBlock('boatworks',true)];
 for(const shed of sheds)shed.computeBoundingBox();
 expect(sheds[0].boundingBox!.min.toArray()).toEqual(sheds[1].boundingBox!.min.toArray());
 expect(sheds[0].boundingBox!.max.toArray()).toEqual(sheds[1].boundingBox!.max.toArray());
 for(const [i,shed] of sheds.entries()){
  expect(shed.index!.count/3).toBeGreaterThan(800);
  expect(shed.index!.count/3).toBeLessThan(1400);
  const position=shed.getAttribute('position'),colors=shed.getAttribute('color');
  expect(position.count).toBe(colors.count);
  expect(position.count).toBe(shed.getAttribute('normal').count);
  expect(shed.index!.array.every(index=>index<position.count)).toBe(true);
  const color=new Color(i===0?'#92564b':'#599b98');
  const matchingHull=Array.from({length:position.count},(_,j)=>j).filter(j=>
   Math.abs(colors.getX(j)-color.r)+Math.abs(colors.getY(j)-color.g)+Math.abs(colors.getZ(j)-color.b)<1e-5
  );
  expect(matchingHull.length).toBeGreaterThan(24);
  expect(matchingHull.every(j=>position.getY(j)<shed.boundingBox!.max.y-2)).toBe(true);
 }
});
