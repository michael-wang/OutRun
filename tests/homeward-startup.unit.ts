import {afterEach,describe,expect,it,vi} from 'vitest';
import {loadAtlas,loadWorldData} from '../src/homeward/world';
import {requiredAsset} from '../src/homeward/required-asset';

const atlas={tiles:[{key:'0_0',offset:0,count:1,x:0,z:0}],labels:[],lettering:[],river:[],rotors:[],anchors:[]};
afterEach(()=>vi.unstubAllGlobals());

describe('Homeward grid prerequisites',()=>{
 it('keeps the normal read single and retries only the missing resource',async()=>{
  const {signal}=new AbortController();
  const ok=vi.fn(async()=>1);
  const missing=vi.fn(async(retry:boolean)=>{
   if(!retry)throw Error('interrupted');
   return 2;
  });
  expect(await Promise.all([requiredAsset(signal,ok),requiredAsset(signal,missing)])).toEqual([1,2]);
  expect(ok).toHaveBeenCalledTimes(1);
  expect(missing.mock.calls).toEqual([[false],[true]]);
 });
 it.each([
  ()=>new Response('',{status:503}),
  ()=>new Response('<html/>',{headers:{'Content-Type':'text/html'}}),
  ()=>new Response('{"tiles":['),
  ()=>Response.json({...atlas,tiles:[]}),
 ])('recovers the same versioned index after an unusable response (%#)',async(first)=>{
  const read=vi.fn<typeof fetch>().mockResolvedValueOnce(first()).mockResolvedValueOnce(Response.json(atlas));
  vi.stubGlobal('fetch',read);
  const {signal}=new AbortController();
  expect(await loadAtlas(signal)).toEqual(atlas);
  expect(read).toHaveBeenCalledTimes(2);
  expect(read.mock.calls[0][0]).toMatch(/\/atlas\.json$/);
  expect(read.mock.calls[1]).toEqual(read.mock.calls[0]);
  expect(read.mock.calls[0][1]).toMatchObject({cache:'no-store',signal});
 });
 it('leaves a persistent failure to the retry screen',async()=>{
  const read=vi.fn(async()=>new Response('',{status:503}));
  vi.stubGlobal('fetch',read);
  await expect(loadAtlas(new AbortController().signal)).rejects.toThrow('atlas.json (HTTP 503)');
  expect(read).toHaveBeenCalledTimes(2);
 });
 it('validates the packed fallback against the current index before scene creation',async()=>{
  const {signal}=new AbortController();
  const read=vi.fn(async(url:string)=>new Response(new ArrayBuffer(url.endsWith('journey.bin')?48:4)));
  vi.stubGlobal('fetch',read);
  const map=await loadWorldData(atlas,true,signal);
  expect(map.packed?.get('0_0')).toHaveLength(12);
  await expect(loadWorldData({...atlas,tiles:[{...atlas.tiles[0],count:2}]},true,signal))
   .rejects.toThrow('回帆線景物資料不完整');
 });
 it('does not start raw fallback downloads when the stage closes during gzip loading',async()=>{
  const session=new AbortController();
  const read=vi.fn(async()=>{session.abort();throw Error('offline')});
  vi.stubGlobal('fetch',read);
  const gzip={'journey-land':4,far:4,journey:48};
  await expect(loadWorldData({...atlas,gzip},true,session.signal)).rejects.toMatchObject({name:'AbortError'});
  expect(read).toHaveBeenCalledTimes(3);
 });
 it('never starts another read after leaving the stage',async()=>{
  const session=new AbortController();
  const read=vi.fn(async()=>{session.abort();throw Error('interrupted')});
  await expect(requiredAsset(session.signal,read)).rejects.toMatchObject({name:'AbortError'});
  await expect(requiredAsset(session.signal,read)).rejects.toMatchObject({name:'AbortError'});
  expect(read).toHaveBeenCalledTimes(1);
 });
});
