import {GAME_VERSION} from './build-info';
import {touring} from './touring';
import {RunStats,type StatEvent} from './run-stats';
import type {RacingStage} from './racing-stages';
import type {HomewardFrame} from './homeward/host';

const preference='outrun-stats-disabled';
const identity='outrun-stats-today';
// Public PostHog ingestion token only. No management key or dashboard access.
const projectToken='phc_ocfrzcyEZ8cBtTMd6YaYRD6Qc5nGASvrWuUtBWuZNoT5';
const uuid=()=>crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
type Stage=RacingStage['id'];
type DeviceInfo={device:'phone'|'tablet'|'desktop';model:string};
type Packet={event:string;distinct_id:string;timestamp:string;properties:Record<string,unknown>};

export function target(url:URL,prod:boolean,token:string,region:string){
 if(url.searchParams.get('stats')==='local'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname))return 'local';
 // Ordinary shared links count. Exclude practice, debug and test launch options.
 let special=false;
 url.searchParams.forEach((_,key)=>{if(!/^(utm_\w+|fbclid|gclid)$/i.test(key))special=true;});
 if(!prod||url.origin!=='https://michael-wang.github.io'||!['/OutRun/','/OutRun/index.html'].includes(url.pathname)||
    special||!/^phc_[a-zA-Z0-9_-]+$/.test(token)||!['eu','us'].includes(region))return '';
 return 'https://'+region+'.i.posthog.com/batch/';
}
export function browserDay(store:Storage,now:number,random=uuid){
 // One random browser identifier per Taipei calendar day. No long-lived seed.
 const day=new Date(now+8*3600000).toISOString().slice(0,10);
 const old=store.getItem(identity);
 if(old?.startsWith(day+'/')&&/^[0-9a-f-]{36}$/.test(old.slice(11)))return old.slice(11);
 const id=random();
 store.setItem(identity,day+'/'+id);
 return id;
}
function deviceInfo():DeviceInfo{
 const ua=navigator.userAgent;
 if(/iPad|Tablet/i.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)||(/Android/.test(ua)&&!/Mobile/.test(ua)))
  return {device:'tablet',model:/Macintosh|iPad/.test(ua)?'iPad':'Tablet'};
 if(/iPhone|Android|Mobile/.test(ua))return {device:'phone',model:/iPhone/.test(ua)?'iPhone':/Android/.test(ua)?'Android':'Phone'};
 return {device:'desktop',model:'Desktop'};
}
export function packet(stat:StatEvent,device:DeviceInfo,id:string,now:number):Packet{
 const {event,...fields}=stat;
 return {event,distinct_id:id,timestamp:new Date(now).toISOString(),
  properties:{...fields,...device,game_version:GAME_VERSION,game_mode:touring?'tour':'race',
   $process_person_profile:false,$geoip_disable:true}};
}

// One client in the shell. Homeward shares it, including the current run and opt-out.
export class PlayStats{
 private stage?:Stage;
 private device?:DeviceInfo;
 private queue:Packet[]=[];
 private timer?:number;
 private run?:RunStats;
 private waitForNext=false;
 readonly local:Packet[]=[];
 constructor(readonly endpoint:string,private token:string){
  if(!endpoint||typeof crypto==='undefined'||!crypto.getRandomValues)return;
  try{if(localStorage.getItem(preference)==='1')return;}catch{return;}
  this.enable();
 }
 get enabled(){return !!this.run;}
 private enable(){
  const device=this.device=deviceInfo();
  if(device.model==='Android'||device.model==='Tablet'){
   const hints=(navigator as Navigator & {userAgentData?:{getHighEntropyValues:(keys:string[])=>Promise<{model?:string}>}}).userAgentData;
   try{void hints?.getHighEntropyValues(['model']).then(({model})=>{
    if(model&&/^[a-zA-Z0-9 ._()+-]{2,48}$/.test(model))device.model=model.trim();
   }).catch(()=>{});}catch{/* The browser can withhold the commercial model. */}
  }
  this.run=new RunStats(event=>this.record(event),uuid);
  if(this.stage){
   this.run.enter(this.stage);
   this.waitForNext=true; // Enabling in a paused race must not create a partial run.
  }
 }
 setEnabled(on:boolean){
  if(!this.endpoint||on===this.enabled)return;
  try{
   if(on)localStorage.removeItem(preference);
   else{localStorage.setItem(preference,'1');localStorage.removeItem(identity);}
  }catch{/* Still honor the current tab's choice. */}
  if(on){this.enable();return;}
  this.queue=[];this.local.length=0;
  clearTimeout(this.timer);this.timer=undefined;
  this.device=this.run=undefined;
  this.waitForNext=!!this.stage;
 }
 private record(event:StatEvent){
  if(!this.device||!this.enabled||this.waitForNext)return;
  const now=Date.now();
  try{
   const data=packet(event,this.device,browserDay(localStorage,now),now);
   if(this.endpoint==='local'){
    this.local.push(data);
    if(this.local.length>240)this.local.shift();
    return;
   }
   this.queue.push(data);
   if(this.queue.length>=12)this.flush();
   else this.timer??=window.setTimeout(()=>this.flush(),10000);
  }catch{/* Storage unavailable: skip this sample. */}
 }
 flush(){
  clearTimeout(this.timer);this.timer=undefined;
  if(!this.queue.length)return;
  const batch=this.queue;this.queue=[];
  try{
   void fetch(this.endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
    keepalive:true,redirect:'error',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({api_key:this.token,batch})}).catch(()=>{});
  }catch{/* Best effort only. No retries on the game loop. */}
 }
 enter(stage:Stage){this.stage=stage;this.waitForNext=false;this.run?.enter(stage);}
 frame(now:number,metres:number,device:string,tilt:boolean){
  if(!this.run||this.waitForNext)return;
  if(document.hidden){this.pause();return;}
  this.run.frame(now,metres,device,tilt);
 }
 pause(){this.run?.pause();}
 end(reason:Parameters<RunStats['end']>[0]){
  this.run?.end(reason);this.waitForNext=false;this.flush();
 }
 leave(){this.run?.leave();this.stage=undefined;this.waitForNext=false;this.flush();}
 fault(code:Parameters<RunStats['fault']>[0]){this.run?.fault(code);this.flush();}
}

function connect(){
 const owner=(window.frameElement as HomewardFrame|null)?.homewardHost?.stats;
 const endpoint=window===window.top?
  target(new URL(location.href),import.meta.env.PROD&&!navigator.webdriver,projectToken,'us'):'';
 const stats:PlayStats=owner??new PlayStats(endpoint,projectToken);
 if(!stats.endpoint)return stats;
 if(endpoint==='local')Object.assign(window,{outrunLocalStats:stats.local});
 window.addEventListener('error',event=>{if(event instanceof ErrorEvent)stats.fault('script');});
 window.addEventListener('unhandledrejection',()=>stats.fault('promise'));
 document.addEventListener('webglcontextlost',()=>{stats.pause();stats.fault('webgl_lost');},true);
 document.addEventListener('webglcontextrestored',()=>{stats.pause();stats.fault('webgl_restored');},true);
 if(!owner){
  document.addEventListener('visibilitychange',()=>{stats.pause();if(document.hidden)stats.flush();});
  window.addEventListener('pagehide',event=>{if(event.persisted){stats.pause();stats.flush();}else stats.leave();});
  window.addEventListener('storage',e=>{if(e.key===preference)stats.setEnabled(e.newValue!=='1');});
 }
 return stats;
}

export const playStats:PlayStats=typeof window==='undefined'?new PlayStats('',''):connect();
