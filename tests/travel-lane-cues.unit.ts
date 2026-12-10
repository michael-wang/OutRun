import {it,expect} from 'vitest';
import {overlapsTravelLane} from '../src/mountain/wr-collision-hazard-rims';
it('only marks a road hazard once its footprint reaches a travel lane, not the shoulder',()=>{
 const road={leftHalf:7,rightHalf:5};
 expect(overlapsTravelLane(road,5.65,1)).toBe(false);
 expect(overlapsTravelLane(road,5.2,1)).toBe(true);
 expect(overlapsTravelLane(road,-7.8,1)).toBe(false);
 expect(overlapsTravelLane(road,-6.5,1)).toBe(true);
 expect(overlapsTravelLane(road,0,1)).toBe(true);
});
