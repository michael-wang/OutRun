import {gameDigest} from '../../asset-digest.mjs';
import payload from './payload.js'
const root=import.meta.env.BASE_URL+(import.meta.env.DEV?'content/homeward-d12/':'runtime/homeward-d12/')
const sha=async data=>Array.from(new Uint8Array(await gameDigest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('')
// Request approved payloads together. Verify the decoded bytes before touching the chassis.
export async function fetchModel(name,signal){
 const {file,bytes,sha256}=payload[name]
 const start=performance.now()
 for(const retry of [false,true]){
  signal.throwIfAborted()
  const url=root+file+'?rev='+sha256+(retry?'&plain=1':'')
  try{
   const response=await fetch(url,{signal,cache:retry?'reload':'default'})
   if(!response.ok)throw Error('HTTP '+response.status)
   const data=await response.arrayBuffer()
   if(data.byteLength!==bytes||await sha(data)!==sha256)throw Error('Wrong model '+name)
   signal.throwIfAborted()
   return {data,meta:{name,sha256,bytes,elapsed:performance.now()-start,retry,
    encoding:response.headers.get('content-encoding')||'identity',url}}
  }catch(e){if(signal.aborted||retry)throw e}
 }
}
