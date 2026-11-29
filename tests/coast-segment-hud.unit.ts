import {afterEach,expect,it,vi} from 'vitest';
import {coastAuthoredRoad} from '../src/content/authored-road';

async function segmentName(site:'original'|'relocated'|'immediate'){
 vi.resetModules();
 vi.stubEnv('VITE_KENTING_INSTALLATION',site);
 const {coastSegmentNameAt}=await import('../src/coast-journey-layout');
 return (station:number)=>coastSegmentNameAt(station,coastAuthoredRoad.startDistance);
}
afterEach(()=>vi.unstubAllEnvs());

it('reports all nine chapter boundaries in HUD metres in both unshifted installations',async()=>{
 for(const mode of ['original','immediate'] as const){
  const name=await segmentName(mode);
  const segments=[[350,1250,"教學 · 潮埕起跑"],[1250,2800,"斜層岩鼻"],[2800,3820,"河谷聚落"],[3820,4860,"迎風鞍部"],[4860,6070,"墾丁海灣"],[6070,7100,"潮台斷層"],[7100,7800,"漁火港灣"],[7800,9100,"藍脊切通"],[9100,10150,"亮燈的田埂"]] as const;
  for(const [start,end,label] of segments){
   expect(name(start)).toBe(label);expect(name(end-.01)).toBe(label);
  }
  expect(name(10150)).toBe('亮燈的田埂');
 }
});
it('maps the optional relocated Kenting installation only inside its ports',async()=>{
 const name=await segmentName('relocated');
 expect(name(4349.99)).toBe('迎風鞍部');expect(name(4350)).toBe('海灘入口連接道');
 expect(name(5000)).toBe('墾丁海水浴場');expect(name(7450)).toBe('海岬出口連接道');
 expect(name(8450)).toBe('藍脊切通');
});
