import {createHash,webcrypto} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {expect,it,vi} from 'vitest';

const scope='https://example.org/OutRun/';
const prefix='outrun:'+scope+':';
const path='runtime/homeward-d12/r12.sea',model=scope+path;
const sha256=createHash('sha256').update('gold').digest('hex');
const oldMap='homeward-data/0.12.102/',newMap='homeward-data/0.12.103/';
const mapHashes={
 [newMap+'atlas.json']:sha256,[newMap+'journey.bin.gz']:{stored:sha256,decoded:createHash('sha256').update('raw').digest('hex')},
};
const normal=model+'?rev='+sha256,retry=normal+'&plain=1';
const source=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8')
 .replace('/* MODEL_FILES */ {}',JSON.stringify({[path]:{sha256,bytes:4}}))
 .replace('/* ASSET_HASHES */ {}',JSON.stringify({'assets/shared.js':sha256,'assets/new-bundle.js':sha256,'road.bin':sha256,...mapHashes}))
 .replace("'BUILD_REVISION'","'new-build'")
 .replace('/* BUILD_FILES */ []',JSON.stringify(['index.html','assets/new-bundle.js','assets/shared.js','road.bin',...Object.keys(mapHashes)]));

function harness(){
 type Handler=(event:any)=>void;
 const handlers=new Map<string,Handler>();
 const entries=new Map<string,Map<string,Response>>();
 const urlOf=(input:Request|string)=>typeof input==='string'?input:input.url;
 const open=async(name:string)=>{
  if(!entries.has(name))entries.set(name,new Map());
  const items=entries.get(name)!;
  return {
   keys:async()=>[...items.keys()].map(url=>new Request(url)),
   addAll:async(requests:Request[])=>{for(const req of requests)items.set(req.url,new Response('cached:'+req.url));},
   match:async(key:Request|string)=>items.get(urlOf(key))?.clone(),
   put:async(key:Request|string,value:Response)=>{items.set(urlOf(key),value.clone());},
  };
 };
 const caches={
  open,
  keys:async()=>[...entries.keys()],
  delete:async(name:string)=>entries.delete(name),
 };
 const skipWaiting=vi.fn(async()=>{});
 const claim=vi.fn(async()=>{});
 const fetch=vi.fn(async(_input:RequestInfo|URL,_init?:RequestInit)=>new Response('latest-network-html',{status:200}));
 const self={
  registration:{scope},skipWaiting,clients:{claim},
  addEventListener:(kind:string,handler:Handler)=>{handlers.set(kind,handler);},
 };
 runInNewContext(source,{self,caches,fetch,URL,URLSearchParams,Request,Response,crypto:webcrypto});
 const lifecycle=async(kind:'install'|'activate')=>{
  let work:Promise<unknown>|undefined;
  handlers.get(kind)!({waitUntil:(promise:Promise<unknown>)=>{work=promise;}});
  if(!work)throw new Error(kind+' did not register a lifecycle promise');
  await work;
 };
 const request=async(url:string,mode:'navigate'|'cors'='cors',cache:RequestCache='default')=>{
  let result:Promise<Response>|undefined;
  handlers.get('fetch')!({
   waitUntil:(promise:Promise<void>)=>{void promise;},
   request:{url,method:'GET',mode,cache},
   respondWith:(promise:Promise<Response>)=>{result=promise;},
  });
  if(!result)throw new Error('Unexpected unmanaged fetch: '+url);
  return result;
 };
 return {caches,fetch,skipWaiting,claim,lifecycle,request};
}

it('precaches the new release before activating and claiming existing tabs',async()=>{
 const worker=harness();
 const old=await worker.caches.open(prefix+'previous');
 const script=(bytes:string)=>new Response(bytes,{headers:{'Content-Type':'text/javascript; charset=UTF-8'}});
 await old.put(scope+'road.bin',new Response('gold'));
 await old.put(scope+'assets/shared.js',script('gold'));
 await old.put(scope+'assets/new-bundle.js',script('fold'));
 await worker.lifecycle('install');
 const current=await worker.caches.open(prefix+'new-build');
 expect(await (await current.match(scope+'road.bin'))?.text()).toBe('gold');
 expect(await (await current.match(scope+'assets/shared.js'))?.text()).toBe('gold');
 expect(await (await current.match(scope+'assets/new-bundle.js'))?.text()).toBe('cached:'+scope+'assets/new-bundle.js');
 expect(await (await old.match(scope+'assets/new-bundle.js'))?.text()).toBe('fold');
 expect(worker.skipWaiting).toHaveBeenCalledTimes(1);
 const keys=await worker.caches.keys();
 expect(keys).toContain(prefix+'new-build');
 expect(await (await worker.caches.open(prefix+'new-build')).match(scope+'index.html')).toBeDefined();
 await worker.lifecycle('activate');
 expect(worker.claim).toHaveBeenCalledTimes(1);
});

it('reuses only verified maps across version directories, including HTTP-decoded gzip',async()=>{
 const worker=harness(),old=await worker.caches.open(prefix+'previous');
 await old.put(scope+oldMap+'atlas.json',new Response('fold'));
 await old.put('https://example.org/Other/'+oldMap+'atlas.json',new Response('gold'));
 await old.put(scope+oldMap+'journey.bin.gz',new Response('raw',{headers:{'Content-Encoding':'gzip'}}));
 await worker.lifecycle('install');
 const current=await worker.caches.open(prefix+'new-build');
 expect(await (await current.match(scope+newMap+'atlas.json'))?.text()).toBe('cached:'+scope+newMap+'atlas.json');
 expect(await (await current.match(scope+newMap+'journey.bin.gz'))?.text()).toBe('raw');
 expect(await (await old.match(scope+oldMap+'atlas.json'))?.text()).toBe('fold');
});

it('refreshes navigation from the network but still starts offline from the complete cache',async()=>{
 const worker=harness();
 await worker.lifecycle('install');
 await worker.lifecycle('activate');
 const fresh=await worker.request(scope+'?at=5200','navigate');
 expect(await fresh.text()).toBe('latest-network-html');
 expect(worker.fetch).toHaveBeenCalledTimes(1);
 expect(worker.fetch.mock.calls[0][1]).toEqual({cache:'no-cache'});
 worker.fetch.mockRejectedValueOnce(new Error('offline'));
 const offline=await worker.request(scope+'?at=5200','navigate');
 expect(await offline.text()).toBe('cached:'+scope+'index.html');
});

it('returns to the menu offline from a standalone stage with a fragment',async()=>{
 const worker=harness();
 await worker.lifecycle('install');
 worker.fetch.mockRejectedValueOnce(new Error('offline'));
 expect(await (await worker.request(scope+'#homeward','navigate')).text()).toBe('cached:'+scope+'index.html');
});

it('keeps one older release for lazy-loaded assets in still-open game tabs',async()=>{
 const worker=harness();
 await (await worker.caches.open('other-app')).put(scope+'assets/previous.js',new Response('unrelated'));
 await (await worker.caches.open(prefix+'obsolete')).put(scope+'assets/obsolete.js',new Response('obsolete'));
 const old=await worker.caches.open(prefix+'previous');
 await old.put(scope+'assets/previous.js',new Response('previous-code'));
 await old.put(model,new Response('past'));
 await worker.lifecycle('install');
 await worker.lifecycle('activate');
 const keys=await worker.caches.keys();
 expect(keys).toContain(prefix+'new-build');
 expect(keys).toContain(prefix+'previous');
 expect(keys).not.toContain(prefix+'obsolete');
 const previous=await worker.request(scope+'assets/previous.js');
 expect(await previous.text()).toBe('previous-code');
 const current=await worker.caches.open(prefix+'new-build');
 await current.put(model,new Response('gold'));
 const oldURL=model+'?rev='+createHash('sha256').update('past').digest('hex');
 expect(await (await worker.request(oldURL)).text()).toBe('past');
 expect(await (await worker.request(normal)).text()).toBe('gold');
 await old.put(model,new Response('corrupt'));
 expect(await (await worker.request(oldURL)).text()).toBe('gold');
 expect(worker.fetch).not.toHaveBeenCalled();
});

it('repairs a corrupt cached model once and reuses the verified bytes offline',async()=>{
 const worker=harness(),cache=await worker.caches.open(prefix+'new-build');
 await cache.put(model,new Response('fold'));
 expect(await (await worker.request(normal)).text()).toBe('fold');
 await worker.request(retry);
 await worker.request(model+'?rev=wrong&plain=1','cors','reload');
 await worker.request(normal,'cors','reload');
 expect(worker.fetch).not.toHaveBeenCalled();
 worker.fetch.mockResolvedValueOnce(new Response('gold'));
 expect(await (await worker.request(retry,'cors','reload')).text()).toBe('gold');
 expect(worker.fetch).toHaveBeenCalledTimes(1);
 worker.fetch.mockRejectedValue(new Error('offline'));
 expect(await (await worker.request(normal)).text()).toBe('gold');
 expect(worker.fetch).toHaveBeenCalledTimes(1);
});

it.each(['gold!','fold'])('rejects a wrong model (%s) on both repair and cache miss',async bytes=>{
 const worker=harness(),cache=await worker.caches.open(prefix+'new-build');
 worker.fetch.mockImplementation(async()=>new Response(bytes));
 expect((await worker.request(normal)).ok).toBe(false);
 expect(await cache.match(model)).toBeUndefined();
 await cache.put(model,new Response('keep'));
 expect((await worker.request(retry,'cors','reload')).ok).toBe(false);
 worker.fetch.mockRejectedValueOnce(new Error('offline'));
 await expect(worker.request(retry,'cors','reload')).rejects.toThrow('offline');
 expect(await (await cache.match(model))?.text()).toBe('keep');
});
