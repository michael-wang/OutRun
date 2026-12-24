// node scripts/wild-ridge/pack-music.mjs <private directory of the three selected MP3s>
// Only converted per-car game data belongs under public/. Never copy the masters.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';

const dir=process.argv[2];
if(!dir)throw Error('Pass the local folder containing the three Wild Ridge recordings');
const sha=data=>createHash('sha256').update(data).digest('hex');
const output=new URL('../../public/runtime/wild-ridge-music/',import.meta.url);
// The selected masters have 2.5–3.7 s of final silence. Keep the natural
// decay and a short breath. Match the driving mix at about -15 LUFS.
const swallow={id:23191,title:'In Pursuit',artist:'Anonyment',file:'In_Pursuit.mp3',gain:-5.4,end:192.9,
 sha:'abf9538d2e77165908ad8a2df0e242415660e41ef3e90a5392679afd5b2cf854'};
const roads={id:18834,title:'Mountain Roads',artist:'のる',file:'Mountain_Roads.mp3',gain:-1.9,end:133.9,
 sha:'c010298fe72a858139f081a00ad5f19743ac27c5269b5e69acf5bee1949ca104'};
const wind={id:22035,title:'風とドライブ・ウェイ',artist:'のる',file:'風とドライブ・ウェイ.mp3',gain:0,end:161.2,
 sha:'78785214c38e6609a99e32d06496c8b0a4c2319c2fd63b3b1ce00debd87aaa1a'};
for(const t of [swallow,roads,wind]){
 if(sha(readFileSync(join(dir,t.file)))!==t.sha)throw Error('Unexpected recording for '+t.title);
}

function pack(name,tracks){
 const input=tracks.flatMap(t=>['-i',join(dir,t.file)]);
 const filters=tracks.map((t,i)=>'['+i+':a:0]aresample=44100,atrim=end='+t.end+
  ',asetpts=PTS-STARTPTS,volume='+t.gain+'dB,afade=t=out:st='+(t.end-.22)+':d=0.2[a'+i+']');
 // A single media stream crosses the B1/B2 boundary without another network
 // request, encoder padding, or a second browser autoplay permission.
 const concat=tracks.map((_,i)=>'[a'+i+']').join('')+'concat=n='+tracks.length+':v=0:a=1[out]';
 const mp3=execFileSync('ffmpeg',['-v','error',...input,'-filter_complex',[...filters,concat].join(';'),
  '-map','[out]','-map_metadata','-1','-ac','2','-c:a','libmp3lame','-b:a','160k','-f','mp3','pipe:1'],
  {maxBuffer:12*1024*1024,windowsHide:true});
 const meta={id:tracks.map(t=>t.id).join('+'),title:tracks.map(t=>t.title).join(' → '),artist:tracks[0].artist};
 const cue=gzipSync(Buffer.concat([Buffer.from(JSON.stringify(meta)+'\n'),mp3]),{level:1});
 const bank=Buffer.alloc(cue.length+8);
 bank.write('HWM1');bank.writeUInt32LE(cue.length,4);
 let offset=8;
 for(let lane=0;lane<4;lane++)for(let i=lane;i<cue.length;i+=4)bank[offset++]=cue[i];
 writeFileSync(new URL(name+'.hwm',output),bank);
 console.log(JSON.stringify({...meta,bytes:bank.length,pack:sha(bank)}));
}
mkdirSync(output,{recursive:true});
pack('swallow',[swallow]);
pack('mandarin',[roads,wind]);
