import {expect,it} from 'vitest';
import {CITY_PLAZA,CITY_PLAZA_SPECTATORS} from '../src/city/finish-plaza';
import {createArrival,stepArrival} from '../src/arcade/arrival';
import {edge,length} from '../src/city/route.mjs';
import {layout} from '../src/city/city-data.mjs';

it('keeps the plaza and crowds out of the braking route',()=>{
 const a=createArrival(83.34,220),end=stepArrival(a,10).offset;
 expect(end).toBe(50);
 expect(CITY_PLAZA.pavementAt).toBeGreaterThan(end);
 expect(CITY_PLAZA.roadEnd).toBeGreaterThan(CITY_PLAZA.pavementAt);
 expect(CITY_PLAZA.stopRailAt-end).toBeGreaterThan(20);
 expect(CITY_PLAZA.farWallAt).toBeGreaterThan(CITY_PLAZA.stopRailAt+60);
 for(const {at,x} of CITY_PLAZA_SPECTATORS)expect(at>CITY_PLAZA.stopRailAt+3||Math.abs(x)>edge(length+at,Math.sign(x))+4).toBe(true);
 expect(layout().every(p=>p.at+p.width*.5<=7070)).toBe(true);
});
