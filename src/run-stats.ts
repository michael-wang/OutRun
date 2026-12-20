import type {RacingStage} from './racing-stages';

type Stage=RacingStage['id'];
type Finish='finish'|'timeout'|'restart'|'exit';
type Fault='script'|'promise'|'load'|'webgl_lost'|'webgl_restored';
type Control='gamepad'|'touch'|'keyboard'|'tilt';
export type StatEvent={
 event:'drive_started'|'drive_ended'|'drive_sector'|'drive_fault';
 stage:Stage; run_id?:string; control?:Control; seconds?:number;
 outcome?:Finish; sector_m?:number; stalled?:boolean; fault?:Fault;
};

// A run starts on the first driving frame, never on menu selection or countdown.
// Keep only one aggregate per 500 m. Never keep samples of speed, input or frame time.
export class RunStats{
 private stage?:Stage;
 private id?:string;
 private last?:number;
 private elapsed=0;
 private sector=-1;
 private stalled=false;
 private lowSince?:number;
 private lowFrames=0;
 private slowWindows=0;
 private modes={keyboard:0,gamepad:0,touch:0,tilt:0};
 private faults=new Set<Fault>();
 private control:Control='touch';
 constructor(private readonly emit:(event:StatEvent)=>void,private readonly newId:()=>string){}
 enter(stage:Stage){
  this.end('exit');
  this.stage=stage;
  this.faults.clear();
 }
 leave(){
  this.end('exit');
  this.stage=undefined;
 }
 private send(event:StatEvent['event'],fields:Partial<StatEvent>={}){
  if(this.stage)this.emit({event,stage:this.stage,run_id:this.id,...fields});
 }
 fault(fault:Fault){
  if(!this.stage||this.faults.has(fault))return;
  this.faults.add(fault);
  this.send('drive_fault',{fault,sector_m:this.sector<0?undefined:this.sector});
 }
 pause(){
  this.last=undefined;
  this.lowSince=undefined;
  this.lowFrames=this.slowWindows=0;
 }
 private closeSector(){
  if(this.sector>=0)this.send('drive_sector',{sector_m:this.sector,stalled:this.stalled});
 }
 frame(now:number,metres:number,source:string,tilt:boolean){
  if(!this.stage||!Number.isFinite(metres)||!Number.isFinite(now))return;
  const mode:Control=source==='keyboard'||source==='gamepad'?source:tilt?'tilt':'touch';
  if(!this.id){
   this.id=this.newId();
   this.control=mode;
   this.send('drive_started',{control:mode});
  }
  const next=Math.floor(Math.max(0,metres)/500)*500;
  if(this.sector<0)this.sector=next;
  if(this.last!==undefined&&now>this.last){
   const gap=now-this.last;
   this.elapsed+=gap;
   this.modes[mode]+=gap;
   // Attribute the wait to the scene on screen before moving across a boundary.
   if(gap>100)this.stalled=true;
   if(this.lowSince===undefined)this.lowSince=this.last;
   this.lowFrames++;
   if(now-this.lowSince>=1000){
    this.slowWindows=this.lowFrames*1000<30*(now-this.lowSince)?this.slowWindows+1:0;
    if(this.slowWindows>=3)this.stalled=true;
    this.lowSince=now;this.lowFrames=0;
   }
  }
  this.last=now;
  if(next>this.sector){
   this.closeSector();
   this.sector=next;this.stalled=false;
  }
 }
 end(outcome:Finish){
  if(!this.id)return;
  this.closeSector();
  for(const key of Object.keys(this.modes) as Control[]){
   if(this.modes[key]>this.modes[this.control])this.control=key;
  }
  this.send('drive_ended',{outcome,control:this.control,seconds:Math.round(this.elapsed/1000)});
  this.id=undefined;this.elapsed=0;this.sector=-1;this.stalled=false;
  this.modes={keyboard:0,gamepad:0,touch:0,tilt:0};
  this.faults.clear();
  this.pause();
 }
}
