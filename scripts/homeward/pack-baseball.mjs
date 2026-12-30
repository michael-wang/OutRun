// node scripts/homeward/pack-baseball.mjs <private folder copied from Downloads>
// Keep originals, cover art and intermediate audio out of the public tree.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';

const dir=process.argv[2];
if(!dir)throw Error('Expected local Good_Jobs.mp3 and Cheerleaders.mp3');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const cues=[
 {name:'baseball-drive',id:19142,title:'Good Jobs',file:'Good_Jobs.mp3',gain:-7.3,end:101.1,
  sha:'a11c5f6dd07ef71c9b69c8fa1a2d8f0275e3130eff521bf7b2c4b908d07292e8'},
 {name:'baseball-field',id:19346,title:'Cheerleaders',file:'Cheerleaders.mp3',gain:-8.8,end:27.6,
  sha:'3d43f217643cbdb8fd6668ea2b3f5a43dc25ed1803b52d5e8faa29de6014b4f6'},
];
for(const cue of cues){
 if(sha(readFileSync(join(dir,cue.file)))!==cue.sha)throw Error('Unexpected source for '+cue.title);
}
// Both masters are louder than the driving mix. Target -16 LUFS before the
// volume slider. Keep guard audio past the loop point for MP3 decoder delay.
for(const {name,id,title,file,gain,end,sha:source} of cues){
 const mp3=execFileSync('ffmpeg',['-v','error','-i',join(dir,file),'-vn','-map_metadata','-1',
  '-af','atrim=end='+end+',volume='+gain+'dB,aresample=32000',
  '-ac','2','-c:a','libmp3lame','-b:a','160k','-f','mp3','pipe:1'],{maxBuffer:4*1024*1024,windowsHide:true});
 const meta={id,title,artist:'Anonyment'};
 const data=gzipSync(Buffer.concat([Buffer.from(JSON.stringify(meta)+'\n'),mp3]),{level:1});
 const bank=Buffer.alloc(data.length+8);
 bank.write('HWM1');bank.writeUInt32LE(data.length,4);
 let offset=8;
 for(let lane=0;lane<4;lane++)for(let i=lane;i<data.length;i+=4)bank[offset++]=data[i];
 writeFileSync(new URL('../../public/runtime/homeward-music/'+name+'.hwm',import.meta.url),bank);
 console.log(JSON.stringify({...meta,source,gain,end,bytes:bank.length,pack:sha(bank)}));
}
