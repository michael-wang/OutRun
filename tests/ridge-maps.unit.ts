import {afterEach,describe,expect,it,vi} from 'vitest';
import {prepareMaps} from '../src/wild-ridge-h1/prepare-maps';
import {ridgePixels} from '../src/wild-ridge-h1/texture-data';

describe('Wild Ridge phone textures',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it('attaches each transferred buffer directly to its scene texture before use',async()=>{
  const pixels=ridgePixels(),terminate=vi.fn();
  vi.stubGlobal('Worker',class{
   terminate=terminate;
   onmessage!:(event:{data:typeof pixels})=>void;
   constructor(){queueMicrotask(()=>this.onmessage({data:pixels}));}
  });
  const maps=prepareMaps(new AbortController().signal)!;
  const {cloud,grain,pebbles}=maps;
  await maps.fill();
  expect(cloud.image.data).toBe(pixels.cloud);
  expect(grain.image.data).toBe(pixels.grain);
  expect(pebbles.image.data).toBe(pixels.pebbles);
  expect(terminate).toHaveBeenCalledTimes(1);
 });
 it('rebuilds all maps if offline worker creation fails',async()=>{
  vi.stubGlobal('Worker',class{constructor(){throw Error('blocked');}});
  const maps=prepareMaps(new AbortController().signal)!;
  await maps.fill();
  expect([maps.cloud,maps.grain,maps.pebbles].map(t=>t.image.data.byteLength)).toEqual([4194304,1048576,4194304]);
 });
 it('terminates on exit without constructing more data',async()=>{
  const terminate=vi.fn(),controller=new AbortController();
  vi.stubGlobal('Worker',class{terminate=terminate;});
  const maps=prepareMaps(controller.signal)!;
  controller.abort();
  await expect(maps.fill()).rejects.toMatchObject({name:'AbortError'});
  expect(terminate).toHaveBeenCalledTimes(1);
  expect(maps.cloud.image.data).toBeNull();
 });
});
