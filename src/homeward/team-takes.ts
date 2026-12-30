import {parts,phraseLength,teamLines,type TeamLine} from './team-cheers';

// Private recordings stay on this device and origin. Only the separate,
// local rehearsal page writes them. Game startup never opens the mic.
export type Take={key:TeamLine;blob:Blob};
export function localTakes(change?:Take|TeamLine):Promise<Take[]>{
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open('homeward-r1-voices',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('lines',{keyPath:'key'});
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result,tx=db.transaction('lines',change?'readwrite':'readonly'),store=tx.objectStore('lines');
   if(typeof change==='string')store.delete(change);
   else if(change)store.put(change);
   const rows=store.getAll();
   tx.oncomplete=()=>resolve(rows.result);
   tx.onabort=()=>reject(tx.error);
   db.close();
  };
 });
}

// Keep the source recording untouched. Find speech boundaries in short
// windows, leaving room for consonants and breaths on both sides.
function bounds(b:AudioBuffer){
 const v=b.getChannelData(0),n=Math.round(b.sampleRate*.01);
 const rms=[];
 let max=0;
 for(let i=0;i<v.length;i+=n){
  let square=0;
  for(let j=i;j<Math.min(v.length,i+n);j++)square+=v[j]*v[j];
  const level=Math.sqrt(square/n);
  max=Math.max(level,max);rms.push(level);
 }
 if(max<.003)throw Error('聲音太小，請靠近一點再錄一次。');
 let a=0,z=rms.length;
 while(rms[a]<max*.062)a++;
 while(rms[z-1]<max*.043)z--;
 if(z-a<20)throw Error('這一段太短了，請把整句錄完。');
 const start=Math.max(0,a*n/b.sampleRate-.046);
 const end=Math.min(b.duration,z*n/b.sampleRate+.083);
 return {start,length:end-start};
}

// Premix once at load. The game only needs a single stereo source at
// playback, even when all eight parts sound at once. Pauses seek the mix.
export async function mixTake(ctx:AudioContext,{key,blob}:Take){
 if(!blob.size||blob.size>2*1024*1024)throw Error('請選擇 2 MB 以內的單句錄音。');
 const input=await ctx.decodeAudioData(await blob.arrayBuffer());
 if(input.duration>12)throw Error('請只錄這一句，前後不用留太久。');
 const {start,length}=bounds(input);
 const target=phraseLength(key);
 if(length>target*1.26)throw Error('請稍微加快，這句大約 '+target.toFixed(1)+' 秒。');
 const rate=Math.max(.94,length/target);
 const sr=32000;
 const job=new OfflineAudioContext(2,Math.ceil(sr*teamLines[key].span),sr);
 for(const part of parts(key)){
  const src=job.createBufferSource(),p=job.createStereoPanner(),gain=job.createGain();
  src.buffer=input;src.playbackRate.value=part.rate*rate;p.pan.value=part.pan;
  const a=part.delay,z=a+length/src.playbackRate.value;
  gain.gain.setValueAtTime(0,a).linearRampToValueAtTime(part.level,a+.009);
  gain.gain.setValueAtTime(part.level,z-.025).linearRampToValueAtTime(0,z);
  src.connect(gain).connect(p).connect(job.destination);
  src.start(a,start,length);
 }
 const mixed=await job.startRendering();
 let peak=0,sum=0,count=0;
 for(let i=0;i<2;i++){
  const samples=mixed.getChannelData(i);
  for(const v of samples){
   peak=Math.max(peak,Math.abs(v));
   if(Math.abs(v)>.002){sum+=v*v;count++;}
  }
 }
 if(!count)throw Error('沒有可播放的音訊，請換一段錄音。');
 const level=Math.min(.82/peak,(key==='salute'?.122:.095)/Math.sqrt(sum/count));
 for(let i=0;i<2;i++){
  const samples=mixed.getChannelData(i);
  for(let j=0;j<samples.length;j++)samples[j]*=level;
 }
 return mixed;
}
