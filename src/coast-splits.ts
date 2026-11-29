/** Race timing is informational. A mid-course entry skips earlier gates. */
export interface CoastSplit {gate:number;time:number;sector:number}
export class CoastSplits {
 next=0;
 lastTime=0;
 history:CoastSplit[]=[];
 constructor(private readonly gates:readonly {at:number}[],entry:number){this.reset(entry);}
 reset(entry:number,elapsed=0,saved?:CoastSplit[]){
  const ahead=this.gates.findIndex(g=>g.at>entry);
  this.next=ahead<0?this.gates.length:ahead;
  this.history=[];
  if(Array.isArray(saved))for(const s of saved){
   const last=this.history.at(-1);
   if(!s||!Number.isInteger(s.gate)||s.gate<1||s.gate>this.next||s.gate<=(last?.gate??0)||
    !Number.isFinite(s.time)||s.time<(last?.time??0)||s.time>elapsed||!Number.isFinite(s.sector)||s.sector<0)break;
   this.history.push({...s});
  }
  this.lastTime=this.history.at(-1)?.time??elapsed;
 }
 advance(from:number,to:number,time:number,dt:number){
  if(to<=from)return;
  while(this.next<this.gates.length&&this.gates[this.next].at<=to){
   const at=this.gates[this.next++].at;
   if(at<=from)continue;
   const crossing=time+dt*(at-from)/(to-from);
   this.history.push({gate:this.next,time:crossing,sector:crossing-this.lastTime});
   this.lastTime=crossing;
  }
 }
}
