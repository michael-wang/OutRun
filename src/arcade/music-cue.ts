// HWM1 stores the gzip cue in four byte lanes, with a little-endian length.
// Reuse the packed byte array as a view and release both buffers after load.
function cueStream(buffer:ArrayBuffer){
 const header=new DataView(buffer,0,8);
 const size=header.getUint32(4,true);
 if(header.getUint32(0)!==0x48574d31||size!==buffer.byteLength-8)throw Error('Invalid music cue');
 const packed=new Uint8Array(buffer,8),cue=new Uint8Array(size);
 let offset=0;
 for(let lane=0;lane<4;lane++){
  for(let i=lane;i<size;i+=4)cue[i]=packed[offset++];
 }
 return new Blob([cue]).stream().pipeThrough(new DecompressionStream('gzip'));
}

export async function loadMusicCue(path:string,id:number|string,signal:AbortSignal){
 const response=await fetch(import.meta.env.BASE_URL+'runtime/'+path+'.hwm',{signal});
 if(!response.ok)throw Error('Missing music cue');
 const buffer=await response.arrayBuffer();
 signal.throwIfAborted();
 const data=await new Response(cueStream(buffer)).blob();
 const line=(await data.slice(0,256).text()).split('\n')[0];
 const meta=JSON.parse(line);
 if(meta.id!==id)throw Error('Wrong music cue');
 signal.throwIfAborted();
 const bytes=new TextEncoder().encode(line+'\n').length;
 return {title:meta.title+' · '+meta.artist,mp3:data.slice(bytes,data.size,'audio/mpeg')};
}
