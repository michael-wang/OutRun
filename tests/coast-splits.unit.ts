import {it,expect} from 'vitest';
import {CoastSplits} from '../src/coast-splits';
const gates=[{at:100},{at:150},{at:300}];
it('records each crossing at interpolated race time even after a long stop or rollback',()=>{
 const splits=new CoastSplits(gates,10);
 splits.advance(10,10,0,400);
 splits.advance(90,160,400,7);
 expect(splits.history).toEqual([{gate:1,time:401,sector:401},{gate:2,time:406,sector:5}]);
 splits.advance(160,140,407,3);splits.advance(140,150,410,1);
 expect(splits.history).toHaveLength(2);
});
it('restores real splits and starts a jump without fabricating earlier sector times',()=>{
 const s=new CoastSplits(gates,120);
 s.advance(120,150,0,3);const saved=s.history;s.reset(170,6,saved);
 s.advance(290,310,6,2);expect(s.history).toEqual([{gate:2,time:3,sector:3},{gate:3,time:7,sector:4}]);
 s.reset(10);expect(s.next).toBe(0);expect(s.history).toHaveLength(0);
});
