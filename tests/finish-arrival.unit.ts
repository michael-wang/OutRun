import {expect,it} from 'vitest';
import {createArrival,previousTimesFor,stepArrival} from '../src/arcade/arrival';
it('brakes to a finite stop regardless of frame partition and never accelerates a slow finisher',()=>{
 for(const speed of [0,2,38,75]){
  const a=createArrival(speed,200),b=createArrival(speed,200);let previous=speed;
  for(let i=0;i<200;i++){const r=stepArrival(a,.023);expect(r.speed).toBeLessThanOrEqual(previous);previous=r.speed;}
  expect(stepArrival(a,0)).toEqual(stepArrival(b,10));expect(stepArrival(b,1)).toEqual({offset:Math.min(speed*2,50),speed:0,stopped:true});
 }
});
it('both timings return the prior podium and preserve unrelated keys and the other course',()=>{
 const data=new Map<string,string>([['saved-settings','keep']]);
 const store={get length(){return data.size;},key:(i:number)=>[...data.keys()][i]??null,getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);},removeItem:(k:string)=>{data.delete(k);}};
 for(const v of [233,240,220,245])previousTimesFor('coast',v,store);
 expect(previousTimesFor('city',110,store)).toEqual([]);
 expect(previousTimesFor('coast',191,store)).toEqual([220,233,240]);
 expect(previousTimesFor('city',null,store)).toEqual([110]);
 expect(previousTimesFor('coast',null,store)).toEqual([191,220,233]);
 expect(data.get('saved-settings')).toBe('keep');
});
