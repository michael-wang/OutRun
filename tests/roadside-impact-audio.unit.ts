import {expect,it} from 'vitest';
import {renderRoadsideImpact} from '../src/arcade/roadside-impact-audio';

const rate=48000;
const rms=(p:Float32Array,a:number,b:number)=>{
 const from=Math.round(a*rate),to=Math.min(p.length,Math.round(b*rate));let sum=0;
 for(let i=from;i<to;i++)sum+=p[i]**2;
 return Math.sqrt(sum/(to-from));
};
it('layers a forceful broadband onset and a short, fading scrape without clipping or ringing',()=>{
 const heavy=renderRoadsideImpact(rate,'steel',true,614);
 const light=renderRoadsideImpact(rate,'steel',false,614);
 expect(Math.abs(heavy[0])).toBe(0);
 expect(Math.max(...heavy.map(Math.abs))).toBeLessThan(.94);
 expect(rms(heavy,.005,.03)).toBeGreaterThan(rms(light,.005,.03)*1.25);
 expect(rms(heavy,.08,.18)).toBeGreaterThan(.022);
 expect(rms(heavy,.33,.39)).toBeLessThan(rms(heavy,.08,.18)*.28);
 // The previous sound's two continuous sine oscillators had strong
 // periodicity. A scrape instead de-correlates far faster at these lags.
 for(const hz of [1370,2213]){
  const lag=Math.round(rate/hz),from=Math.round(rate*.08),to=Math.round(rate*.21);
  let dot=0,aa=0,bb=0;
  for(let i=from;i<to;i++){dot+=heavy[i]*heavy[i+lag];aa+=heavy[i]**2;bb+=heavy[i+lag]**2;}
  expect(Math.abs(dot/Math.sqrt(aa*bb))).toBeLessThan(.26);
 }
});
it('keeps distinct light/hard and steel/concrete takes with bounded length',()=>{
 const steel=renderRoadsideImpact(rate,'steel',false,195);
 const slab=renderRoadsideImpact(rate,'concrete',false,195);
 expect(steel.length/rate).toBeCloseTo(.31);expect(slab.length/rate).toBeCloseTo(.24);
 expect(steel[600]).not.toBe(slab[600]);
 expect(steel[600]).not.toBe(renderRoadsideImpact(rate,'steel',false,614)[600]);
});
