import {randomSource,sampleRate} from './acoustics';
import type {Impact} from './drive';

// Relative to the dry contact. The body transmits the first thud, then the
// struck surface responds. Each tail ends before the next eligible collision.
const profiles={
 rail:    {body:128,length:.56,drag:.33,ring:[376,637,1043,1691,2744],decay:.137},
 concrete:{body: 86,length:.39,drag:.22,ring:[127,228,359],decay:.039},
 curb:    {body:101,length:.26,drag:.07,ring:[155,201,275],decay:.035},
 car:     {body:119,length:.41,drag:.14,ring:[183,303,543,966],decay:.056},
 heavy:   {body: 73,length:.52,drag:.17,ring:[114,182,265,438],decay:.094},
 light:   {body:174,length:.30,drag:.09,ring:[412,756,1260,2210],decay:.047},
};
export function contactSample(kind:Impact['kind'],scrape:boolean,variation:number){
 const p=profiles[kind],out=new Float32Array(Math.ceil(sampleRate*p.length));
 const random=randomSource(1931+p.body*17+variation*467);
 const metal=kind==='rail',stone=kind==='concrete',rubber=kind==='curb';
 const punch=scrape?.32:1;
 // Damped panel modes. Small variations in where a panel is struck change
 // which modes carry, without transposing the whole contact into a note.
 function mode(start:number,hz:number,decay:number,gain:number,bend=0){
  const offset=Math.floor(start*sampleRate),step=2*Math.PI*hz/sampleRate;
  const fade=Math.exp(-1/(sampleRate*decay));
  let phase=0;
  for(let i=offset;i<out.length&&gain>.0001;i++){
   phase+=step*(1+bend);bend*=.993;
   out[i]+=Math.sin(phase)*gain;gain*=fade;
  }
 }
 mode(0,p.body,.044,punch*1.08,.72);
 mode(.006,p.body*1.83,.028,punch*.47,.44);
 for(const [i,hz] of p.ring.entries()){
  mode(.002+random()*.011,hz*(.98+.04*random()),p.decay/(1+i*.17),
   (.23+.23*random())*(metal?.94:punch)/Math.sqrt(i+1));
 }
 // Separate suspension knocks, crumpling panels, and loose trim.
 const beats=rubber?[0,.067]:kind==='heavy'?[0,.052,.141,.204]:kind==='car'?[0,.022,.059,.119]:[0];
 for(const [index,at] of beats.entries()){
  const when=at*(.95+random()*.1),size=punch/(1+index*.24);
  if(index)mode(when,p.body*(.92+.21*random()),.04,.87*size,.42);
  if(kind==='heavy')mode(when,162+random()*38,.065,.81*size,.15);
  if(kind==='car')mode(when,350+random()*170,.032,.62*size,.55);
  if(stone)mode(when,97,.074,.81*size,.24);
  if(kind==='light')for(let j=0;j<5;j++)mode(.03+j*.034,860+random()*1040,.009,.35*size);
  let low=0,high=0;
  for(let j=0;j<sampleRate*.094;j++){
   const n=random()*2-1;
   low+=.086*(n-low);high+=(rubber?.12:stone?.33:.72)*(n-high);
   out[Math.floor(when*sampleRate)+j]+=(low*2.54+high*.87)*size*Math.exp(-j/(sampleRate*.014));
  }
 }
 const grainCount=stone?58:rubber?5:metal?18:kind==='light'?27:35;
 for(let j=0;j<grainCount;j++){
  const at=Math.floor((.009+random()**1.6*p.length*.69)*sampleRate);
  const size=(.1+random()*.63)*(stone?1.3:kind==='car'?.96:.55)*(1-at/out.length);
  let last=0;
  for(let k=0;k<196;k++){
   const x=random()*2-1;
   out[at+k]+=(x-last*.69)*size*Math.exp(-k/49);last=x;
  }
 }
 let bass=0,top=0,rough=0,edge=0;
 for(let i=0;i<out.length;i++){
  const t=i/sampleRate,n=random()*2-1;
  if(i%103===0)edge=.16+random()**2;
  rough+=.035*(edge-rough);
  bass+=.05*(n-bass);top+=(metal?.72:stone?.26:.37)*(n-top);
  const drag=(top-bass)*rough*(rubber?.35:metal?1:1.45)*(scrape?2:.76)*Math.exp(-t*2/p.drag);
  out[i]=Math.tanh(out[i]+drag)*Math.min(1,i/16,(out.length-1-i)/820);
 }
 return out;
}
