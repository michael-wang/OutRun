import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import digests from '../../content/homeward-d12/sha256.json' with {type:'json'};
import payload from '../../src/homeward/d12/payload.js';

// Only driving assets belong in a build. The custody file also lists retired
// models, so never enumerate it to decide what to ship.
export const drivingModels=[payload.mandarin,payload.car,payload.road,payload.driver,payload.passenger];
const notices=['THREE-LICENSE.txt','MESHOPT-LICENSE.md','HUMANOIT-LICENSE.txt'];

export async function checkedD12(file){
 const bytes=await readFile('content/homeward-d12/'+file);
 if(createHash('sha256').update(bytes).digest('hex')!==digests[file])throw Error('Unexpected D12 payload: '+file);
 return bytes;
}

export async function* drivingAssets({includeMandarin=true}={}){
 for(const model of drivingModels){
  if(!includeMandarin&&model===payload.mandarin)continue;
  const {file,bytes,sha256}=model;
  const source=await checkedD12(file);
  if(bytes!==source.byteLength||sha256!==digests[file])throw Error('Driver manifest mismatch: '+file);
  yield {file,source};
 }
 for(const file of notices)yield {file,source:await checkedD12(file)};
}
