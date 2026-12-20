import {afterEach,expect,it,vi} from 'vitest';
import {RunStats,type StatEvent} from '../src/run-stats';
import {browserDay,packet,PlayStats,target} from '../src/play-stats';

function setup(){
 const log:StatEvent[]=[];
 let id=0;
 const s=new RunStats(row=>log.push(row),()=>String(++id));
 s.enter('homeward');
 return {s,log};
}
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers()});

it('waits for actual driving and counts one stalled visit per sector per run',()=>{
 const {s,log}=setup();
 s.pause();expect(log).toEqual([]);
 s.frame(0,0,'touch',true);
 s.frame(200,14,'touch',true);
 s.frame(450,32,'touch',true);
 s.frame(473,502,'touch',false);
 s.frame(496,499,'touch',false);
 s.end('finish');s.end('exit');
 expect(log.map(r=>r.event)).toEqual(['drive_started','drive_sector','drive_sector','drive_ended']);
 expect(log.slice(1,3)).toMatchObject([{sector_m:0,stalled:true},{sector_m:500,stalled:false}]);
 expect(log[3]).toMatchObject({control:'tilt',outcome:'finish'});
});
it('omits background time, restarts and duplicate menu returns',()=>{
 const {s,log}=setup();
 for(let i=0;i<=50;i++)s.frame(i*20,i,'gamepad',false);
 s.pause();
 for(let i=0;i<=50;i++)s.frame(31000+i*20,51+i,'gamepad',false);
 s.end('restart');s.frame(32999,0,'keyboard',false);s.leave();s.leave();
 expect(log.filter(r=>r.event==='drive_ended')).toMatchObject([
  {run_id:'1',outcome:'restart',control:'gamepad',seconds:2},{run_id:'2',outcome:'exit',seconds:0}
 ]);
 expect(log.filter(r=>r.stalled)).toHaveLength(0);
});
it('flags three consecutive low-FPS seconds even with no single long gap',()=>{
 const {s,log}=setup();
 for(let i=0;i<=75;i++)s.frame(i*40,i,'touch',false);
 s.end('timeout');
 expect(log[1].stalled).toBe(true);
});
it('retains normal 30 FPS and recovers after a short slow spell',()=>{
 const {s,log}=setup();
 for(let i=0;i<=50;i++)s.frame(i*40,i,'touch',false);
 for(let i=1;i<=90;i++)s.frame(2000+i*1000/30,i,'touch',false);
 s.end('finish');expect(log[1].stalled).toBe(false);
});
it('bounds errors and resets on stage changes',()=>{
 const {s,log}=setup();
 s.fault('load');s.fault('load');
 s.enter('city');s.frame(20,1200,'touch',false);s.fault('webgl_lost');s.fault('webgl_lost');
 s.fault('webgl_restored');s.leave();s.fault('script');
 expect(log.filter(r=>r.fault)).toMatchObject([{stage:'homeward',fault:'load'},{stage:'city',fault:'webgl_lost',sector_m:1000},{fault:'webgl_restored'}]);
});
function storage(){
 const m=new Map<string,string>();
 return {getItem:(key:string)=>m.get(key)??null,setItem:(k:string,v:string)=>m.set(k,v),removeItem:(key:string)=>m.delete(key)} as unknown as Storage;
}
it('rotates the identifier at Taipei midnight and never copies the UA or location',()=>{
 const mem=storage(),last=Date.parse('2026-12-20T15:59:59Z'),a=browserDay(mem,last);
 expect(browserDay(mem,last+400)).toEqual(a);
 expect(browserDay(mem,last+1000)).not.toEqual(a);
 const p=packet({event:'drive_started',stage:'city'},{device:'phone',model:'Android'},a,last);
 expect(p.properties).toMatchObject({$geoip_disable:true,$process_person_profile:false});
 expect(Object.keys(p.properties).sort()).toEqual(['$geoip_disable','$process_person_profile','device','game_mode','game_version','model','stage']);
});
it('only allows the deployed release origin and a public project token',()=>{
 const url=new URL('https://michael-wang.github.io/OutRun/');
 expect(target(url,true,'phc_example','us')).toBe('https://us.i.posthog.com/batch/');
 expect(target(url,false,'phc_example','us')).toBe('');
 expect(target(url,true,'private','us')).toBe('');
 expect(target(new URL('?at=200',url),true,'phc_example','us')).toBe('');
 expect(target(new URL('?stats=local',url),true,'phc_example','us')).toBe('');
 expect(target(new URL('?utm_source=share&fbclid=x',url),true,'phc_example','us')).toBe(target(url,true,'phc_example','us'));
 expect(target(new URL('https://example.com/OutRun/'),true,'phc_example','us')).toBe('');
 expect(target(new URL('http://localhost:5173/?stats=local'),false,'','')).toBe('local');
});
it('cancels buffered events on opt-out, tolerates offline, and omits referrers and credentials',async()=>{
 vi.useFakeTimers();
 const send=vi.fn().mockRejectedValue(new Error('offline'));
 vi.stubGlobal('localStorage',storage());vi.stubGlobal('window',globalThis);
 vi.stubGlobal('navigator',{userAgent:'iPhone'});vi.stubGlobal('document',{hidden:false});vi.stubGlobal('fetch',send);
 const client=new PlayStats('https://us.i.posthog.com/batch/','phc_example');
 client.enter('coast');client.frame(0,0,'touch',false);client.setEnabled(false);
 client.end('exit');await vi.advanceTimersByTimeAsync(11000);expect(send).not.toHaveBeenCalled();
 client.setEnabled(true);client.enter('city');client.frame(11000,25,'touch',false);client.end('finish');
 expect(send).toHaveBeenCalledTimes(1);
 const req=send.mock.calls[0][1];
 expect(req).toMatchObject({credentials:'omit',referrerPolicy:'no-referrer',keepalive:true});
 const payload=JSON.parse(req.body);
 expect(payload.batch).toHaveLength(3);
 expect(payload.batch[0].properties).toMatchObject({model:'iPhone',device:'phone',stage:'city'});
});
it('respects the saved opt-out and starts fresh next race with only a voluntarily available model',async()=>{
 const mem=storage(),model=vi.fn().mockResolvedValue({model:'Pixel 8'});
 vi.stubGlobal('localStorage',mem);vi.stubGlobal('document',{hidden:false});
 vi.stubGlobal('navigator',{userAgent:'Android Mobile',userAgentData:{getHighEntropyValues:model}});
 new PlayStats('local','').setEnabled(false);
 model.mockClear();
 const client=new PlayStats('local','');
 client.enter('homeward');client.frame(0,0,'touch',true);
 expect(model).not.toHaveBeenCalled();
 client.setEnabled(true);
 await Promise.resolve();
 client.frame(100,750,'touch',true);
 client.end('restart');
 expect(client.local).toEqual([]);
 client.frame(200,0,'touch',true);
 expect(model).toHaveBeenCalledWith(['model']);
 expect(client.local[0].properties).toMatchObject({model:'Pixel 8',device:'phone',control:'tilt'});
});
