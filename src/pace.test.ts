import {it,expect} from 'vitest';
import {DEFAULT_PACE,AUTHORING_PACE,worldSpeed} from './pace';
import {REFERENCE_TRAVEL} from './challenges';

it('matches indicated m/s throughout the drive and retains the authored road geometry',()=>{
 for(const kmh of [0,50,100,200,250])expect(worldSpeed(kmh/3.6)).toBe(kmh/3.6);
 expect(DEFAULT_PACE).toBe(1);
 expect(AUTHORING_PACE).toBe(1.75);
 expect(REFERENCE_TRAVEL).toBeCloseTo((230/3.6)*1.75,9);
});
