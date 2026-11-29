// Original stereo score "Saltlight Run". Run from the repository root with Node and FFmpeg.
import {spawnSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
const rate=32000, beat=60/132, bars=48, duration=beat*4*bars;
const frames=Math.round(duration*rate), left=new Float32Array(frames),right=new Float32Array(frames);
const tau=2*Math.PI,hz=n=>440*2**((n-69)/12);
let seed=5400;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;}
function voice(at,beats,pan,level,sample){
 const start=Math.round(at*beat*rate),count=Math.round(beats*beat*rate);
 const l=level*Math.cos((pan+1)*Math.PI/4),r=level*Math.sin((pan+1)*Math.PI/4);
 for(let i=0;i<count;i++){
  const t=i/rate, end=Math.min(1,(count-i)/(rate*.014));
  const y=sample(t)*end, j=(start+i)%frames;left[j]+=y*l;right[j]+=y*r;
 }
}
function note(at,pitch,len,pan,gain,kind){
 const f=hz(pitch);
 voice(at,len,pan,gain,t=>{
  const a=t*tau*f+(kind==='lead'?.023*Math.sin(t*31)*Math.min(1,t*4):0);
  if(kind==='bass')return Math.min(1,t*220)*Math.exp(-t*3)*(Math.sin(a)+.28*Math.sin(2*a)+.17*Math.sin(3*a)*Math.exp(-t*5));
  if(kind==='keys')return Math.min(1,t*160)*Math.exp(-t*5)*(Math.sin(a+.8*Math.exp(-t*8)*Math.sin(2*a))+.22*Math.sin(2.003*a));
  if(kind==='guitar')return Math.min(1,t*175)*Math.exp(-t*2.8)*(.75*Math.sin(a+.34*Math.exp(-t*3)*Math.sin(3*a))+.30*Math.sin(2.006*a)+.12*Math.sin(4*a));
  return Math.min(1,t*80)*Math.exp(-t*1.65)*(.8*Math.sin(a)+.32*Math.sin(2*a)+.24*Math.sin(3*a)+.10*Math.sin(5*a));
 });
}
// E major. The guitar calls before the downbeat; a lower, wide electric piano answers.
const harmony=[
 [40,[56,59,63,66],71],[37,[52,56,59,63],68],[33,[52,56,59,61],69],[35,[51,54,57,61],66],
 [42,[54,57,61,64],69],[33,[52,56,59,61],73],[40,[54,56,59,63],71],[35,[51,54,57,61],66],
];
const call=[
 [[0,71,.70],[.88,68,.27],[1.5,66,.47],[2.5,68,.7],[3.5,71,.39]],
 [[.25,73,1.10],[1.75,71,.42],[2.5,68,.90]],
 [[0,69,.60],[.75,73,.36],[1.5,76,.85],[2.88,73,.36],[3.5,71,.44]],
 [[0,66,1.15],[1.65,63,.36],[2.5,66,.67],[3.55,68,.38]]
];
for(let bar=0;bar<bars;bar++){
 const chapter=Math.floor(bar/12),at=4*bar,middle=chapter===2,last=chapter===3;
 // A muted syncopated headland, a sustained bay theme, and a harmonised return at dusk.
 const [root,chord,answer]=harmony[(middle?4:0)+bar%4];
 const kick=chapter===1?[0,1.5,2,3.5]:middle?[0,2.75]:bar%2?[0,1.5,2.75]:[0,1.75,2.5];
 for(const t of kick)voice(at+t,.58,0,.63,s=>Math.exp(-s*15)*Math.sin(tau*(49*s+1.78*(1-Math.exp(-50*s)))));
 for(const t of [1,3]){let prev=0;voice(at+t,.65,.09,.28,s=>{const n=random(),edge=n-prev;prev=n;return Math.exp(-s*21)*(.46*edge+.61*Math.sin(tau*172*s));});}
 for(let i=0;i<8;i++){let prev=0;voice(at+.5*i+(i%2?.025:0),.30,i%2?.46:-.33,i%2?.056:.089,s=>{const n=random(),v=n-prev;prev=n;return v*Math.exp(-s*(i===7?28:60));});}
 for(const [t,n,len] of [[0,0,.86],[1.25,7,.32],[1.88,12,.36],[2.5,0,.59],[3.5,bar%2?5:7,.37]])note(at+t,root+n,len,-.06,.45,'bass');
 for(const t of (middle?[0,2]:[.50,1.75,3.12]))chord.forEach((p,j)=>note(at+t+j*.022,p,middle?1.65:.72,(j-1.5)*.40,.12,'keys'));
 if(chapter===1){
   for(const [t,i] of [[.25,1],[1,0],[1.75,3],[2.5,2],[3.25,1]])note(at+t,chord[i]+12,.36,-.14,.32,'guitar');
   if(bar%2)note(at+3,answer,.78,.43,.22,'keys');
 }else if(last&&bar%4!==0){
   for(const [t,n,len] of [[0,answer+5,1.35],[1.5,answer+2,.6],[2.5,answer,1.15]]){note(at+t,n,len,.20,.30,'lead');note(at+t+.08,n-5,len,-.38,.22,'guitar');}
 }else if(!middle)for(const [t,n,len] of call[bar%4]){
   note(at+t,n,len,-.12,.36,'guitar');note(at+t+.38,n,len,.55,.065,'guitar');
   if(last&&bar%2===0)note(at+t,n+7,len,.25,.11,'keys');
 }else{
   note(at+.5,answer,.75,.28,.30,'keys');note(at+1.75,answer-5,.42,-.2,.21,'guitar');
   note(at+2.5,answer+2,1.07,-.05,.27,'guitar');
 }
 if(bar%8===7)for(let i=0;i<3;i++)voice(at+3.25+i*.25,.28,.35-i*.3,.22,s=>Math.exp(-s*17)*Math.sin(tau*(165-i*27)*s));
}
const pcm=Buffer.alloc(frames*4);
for(let i=0;i<frames;i++)for(const [ch,buf] of [left,right].entries())pcm.writeInt16LE(Math.round(28200*Math.tanh(buf[i]*1.24)),4*i+2*ch);
mkdirSync('src/assets/music',{recursive:true});
const res=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','s16le','-ar',String(rate),'-ac','2','-i','pipe:0','-c:a','libvorbis','-q:a','4','-metadata','title=Saltlight Run','src/assets/music/saltlight-run.ogg'],{input:pcm});
if(res.status!==0)throw Error(String(res.stderr||res.error));console.log(frames/rate,'seconds');
