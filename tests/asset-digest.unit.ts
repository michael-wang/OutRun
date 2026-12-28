import {it,expect,vi} from 'vitest';
import {gameDigest} from '../src/asset-digest.mjs';
it('verifies only the supplied byte range even without Web Crypto on HTTP',async()=>{
  vi.stubGlobal('crypto',{});
  try{
   const bytes=new TextEncoder().encode('-abc-').subarray(1,4);
   const digest=await gameDigest('SHA-256',bytes);
   expect(Buffer.from(digest).toString('hex')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
   // @ts-expect-error Verify the runtime guard for unsupported input from JavaScript.
   await expect(gameDigest('unknown',bytes)).rejects.toThrow();
  }finally{vi.unstubAllGlobals()}
 });
