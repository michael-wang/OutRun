// Usage: node scripts/homeward/pack-fanfare.mjs <local OpenTracks 22159 track 1 MP3>
// Only the game package belongs in public/. Keep the source recording private.
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

const path=process.argv[2];
if(!path)throw Error('Expected the local MP3 for 明日へのファンファーレ (OpenTracks 22159)');
const input=readFileSync(path);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
 'format=duration,format_name:format_tags=title,artist','-of','json',path],{encoding:'utf8'})).format;
const seconds=Number(info.duration);
if(info.format_name!=='mp3'||!(seconds>=15&&seconds<18.5))throw Error('Expected a 16 second MP3');
const title='明日へのファンファーレ';
if(sha(input)!=='f1a03eb3a980fcc5454aec537770240b07a4e10c86343737b7c29134aa8499f4')
 throw Error('Source differs from the selected OpenTracks 22159 track 1 master');

// Limit the gain by true peak as well as loudness. The game applies the player's
// music volume after decoding, just like the Swallow guitar track.
const report=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',path,'-vn',
 '-af','ebur128=peak=true','-f','null','-'],{encoding:'utf8'});
if(report.status!==0)throw Error('Could not measure fanfare loudness');
const summary=report.stderr.split('Summary:').at(-1);
const loudness=Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
const peak=Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
const gain=Math.min(-14.2-loudness,-1.5-peak);
if(!Number.isFinite(gain))throw Error('Invalid loudness measurement');
const mp3=execFileSync('ffmpeg',['-v','error','-i',path,'-vn','-map_metadata','-1',
 '-af','volume='+gain.toFixed(2)+'dB,afade=t=in:d=0.012,afade=t=out:st='+(seconds-.24)+':d=0.22',
 '-ar','44100','-ac','2','-c:a','libmp3lame','-b:a','192k','-f','mp3','pipe:1']);
const meta={id:22159,title,artist:'のる (Noru)'};
const cue=gzipSync(Buffer.concat([Buffer.from(JSON.stringify(meta)+'\n'),mp3]),{level:1});
const bank=Buffer.alloc(cue.length+8);
bank.write('HWM1');bank.writeUInt32LE(cue.length,4);
let offset=8;
for(let lane=0;lane<4;lane++){
 for(let i=lane;i<cue.length;i+=4)bank[offset++]=cue[i];
}
writeFileSync(new URL('../../public/runtime/homeward-music/mandarin-finish.hwm',import.meta.url),bank);
console.log(JSON.stringify({...meta,seconds,loudness,peak,gain:Number(gain.toFixed(2)),source:sha(input),bytes:bank.length,pack:sha(bank)},null,2));
