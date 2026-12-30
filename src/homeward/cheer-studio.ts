import {teamKeys,chaseLines,teamLines,type TeamLine} from './team-cheers';
import {loadTeam,localTakes,mixTake,type Take} from './team-takes';

if(!import.meta.env.DEV||window.top!==window||!['127.0.0.1','localhost','[::1]'].includes(location.hostname)){
 throw Error('僅供本機配音');
}
const output=document.querySelector('output')!;
const all=document.querySelector<HTMLButtonElement>('#rehearse')!;
let clips=new Map<TeamLine,AudioBuffer>(),edited=new Set<TeamLine>(),local=new Set<TeamLine>();
const rows=new Map<TeamLine,HTMLElement>();
const hints={notice:'認真地跟教練報告',invite:'先肯定，再招呼大家',thanks:'朝窗外喊，前後排接力',salute:'抬手敬禮，一起大聲喊'};
let ctx:AudioContext|undefined,recording:MediaRecorder|undefined;
let playing:AudioBufferSourceNode[]=[];
function status(message=''){
 for(const [key,row] of rows){
  const line=teamLines[key],ok=clips.has(key);
  row.classList.toggle('saved',local.has(key));
  row.querySelector('b')!.textContent=line.who+' · '+hints[key]+(edited.has(key)?'　✓ 專案版':ok?'　✓ 本機版':'');
  row.querySelector<HTMLButtonElement>('.play')!.disabled=!ok;
 }
 all.disabled=!chaseLines.every(key=>clips.has(key));
 output.value=message||('已載入 '+clips.size+' / 4 句。'+(clips.size===4?'可以出發了！':'還沒錄的句子會先顯示字幕。'));
}
function silence(){
 for(const src of playing){src.onended=null;src.stop();src.disconnect();}
 playing=[];
}
function audio(){
 silence();
 ctx??=new AudioContext();
 void ctx.resume();
 return ctx;
}
function preview(keys:readonly TeamLine[]){
 const sound=audio(),start=sound.currentTime+.05;
 for(const key of keys){
  const src=sound.createBufferSource();
  src.buffer=clips.get(key)!;src.connect(sound.destination);playing.push(src);
  src.onended=()=>{
   src.disconnect();playing=playing.filter(x=>x!==src);
   if(!playing.length)status();
  };
  src.start(start+teamLines[key].at-teamLines[keys[0]].at);
 }
 output.value=keys.length>1?'正在試聽車內對話…':'正在試聽　'+teamLines[keys[0]].words;
}
function lock(on:boolean){
 document.querySelectorAll<HTMLButtonElement>('button').forEach(b=>b.disabled=on);
 document.querySelector('nav')!.inert=on;
}
async function save(take:Take){
 lock(true);output.value='正在整理錄音…';
 let message='';
 try{
  const buffer=await mixTake(audio(),take);
  await localTakes(take);clips.set(take.key,buffer);local.add(take.key);edited.delete(take.key);
 }catch(error){
  message=error instanceof Error&&!(error instanceof DOMException)?error.message:'這個檔案無法讀取或儲存，請檢查格式和瀏覽器空間。';
 }finally{lock(false);status(message);}
}
async function record(key:TeamLine,row:HTMLElement,button:HTMLButtonElement){
 if(recording){if(recording.state==='recording')recording.stop();return;}
 audio();lock(true);output.value='正在連接麥克風…';
 let stream:MediaStream|undefined;
 const close=()=>stream?.getTracks().forEach(track=>track.stop());
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(document.hidden){close();lock(false);status();return;}
  const rec=new MediaRecorder(stream),chunks:Blob[]=[];
  let failed=false;
  rec.onerror=()=>{failed=true;};
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  rec.onstop=()=>{
   close();clearTimeout(timeout);recording=undefined;
   row.classList.remove('active');button.textContent='錄音';
   if(failed||!chunks.length||document.hidden){lock(false);status('錄音已取消。');return;}
   void save({key,blob:new Blob(chunks,{type:rec.mimeType})});
  };
  rec.start();recording=rec;
  const timeout=setTimeout(()=>{if(rec.state==='recording')rec.stop();},7000);
  row.classList.add('active');button.disabled=false;button.textContent='停止錄音';
  output.value='錄音中，說完請按停止。';
 }catch{
  close();lock(false);status('無法使用麥克風，請檢查瀏覽器權限，或按「選檔」。');
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){silence();if(recording?.state==='recording')recording.stop();}
});
all.onclick=()=>preview(chaseLines);
for(const key of teamKeys){
 const row=document.querySelector('template')!.content.firstElementChild!.cloneNode(true) as HTMLElement;
 rows.set(key,row);document.querySelector('#lines')!.append(row);
 row.querySelector('strong')!.textContent=teamLines[key].words;
 const rec=row.querySelector<HTMLButtonElement>('.rec')!,file=row.querySelector('input')!;
 rec.onclick=()=>record(key,row,rec);
 row.querySelector<HTMLButtonElement>('.play')!.onclick=()=>preview([key]);
 row.querySelector<HTMLButtonElement>('.load')!.onclick=()=>{audio();file.click();};
 file.onchange=()=>{const blob=file.files?.[0];file.value='';if(blob)void save({key,blob});};
 row.querySelector<HTMLButtonElement>('.clear')!.onclick=async()=>{
  silence();
  if(!confirm('清除此瀏覽器的「'+teamLines[key].words+'」錄音？專案版將會保留。'))return;
  try{await localTakes(key);await init();}
  catch{status('清除失敗，錄音仍保留。');}
 };
}
async function init(){
 lock(true);let error='';
 try{
  ctx??=new AudioContext();
  ({clips,edited,local}=await loadTeam(ctx));
 }catch{error='部分錄音無法讀取。請確認本機儲存權限或重錄。';}
 lock(false);status(error);
}
void init();
