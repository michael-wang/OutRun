import {afterEach,expect,it,vi} from 'vitest';

afterEach(()=>{vi.unstubAllEnvs();vi.resetModules();});

it('keeps unfinished harbour and woods deferred only in isolated Kenting trial modes',async()=>{
 for(const mode of ['immediate','relocated'] as const){
  vi.resetModules();vi.stubEnv('VITE_KENTING_INSTALLATION',mode);
  const sources=await import('../src/content/kenting-neighbours');
  for(const id of ['working-harbour','coastal-woods'])expect(sources.heroDeferred(id)).toBe(true);
  for(const station of [4490,4570,4775])expect(sources.landingDeferred(station)).toBe(true);
  for(const id of ['quay-trawler','quay-longliner'])expect(sources.boatDeferred(id)).toBe(true);
  expect(sources.landingDeferred(8920)).toBe(false);
  expect(sources.boatDeferred('bay-sail-entry')).toBe(false);
  expect(sources.heroDeferred('bay-entrance')).toBe(false);
 }
});
