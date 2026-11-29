/** Close-miked tire crunch: rolling low thuds with short, irregular stone chatter.
 * The second band survives small speakers without turning into a continuous hiss. */
export function tireStoneSample(rate:number){
 const n=Math.round(rate*7.2),out=new Float32Array(n);
 let seed=725501;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function impact(at:number,hz:number,amp:number,tail:number){
  const count=Math.ceil(tail*5*rate),phaseStep=2*Math.PI*hz/rate;
  for(let j=0;j<count;j++){
   const t=j/rate,phase=j*phaseStep;
   out[(at+j)%n]+=amp*(1-Math.exp(-t*2300))*Math.exp(-t/tail)
    *(Math.sin(phase)+.38*Math.sin(phase*1.67)+.19*Math.sin(phase*2.43));
  }
 }
 // Each tire compresses several stones at once. Leave gaps between the clusters.
 for(let at=Math.round(.014*rate);at<n;at+=Math.floor(rate*(.029+random()*.067))){
  const weight=.20+random()**1.6*.68;
  impact(at,77+random()*90,weight*.82,.020+random()*.013);
  const count=2+Math.floor(random()*4);
  for(let j=0;j<count;j++){
   const delay=Math.round((.003+j*.008+random()*.009)*rate);
   impact(at+delay,275+random()*390,weight*(.52+random()*.41),.0035+random()*.0055);
  }
 }
 // Spread a little texture between hits; no treble-only sandpaper layer.
 let quick=0,slow=0;
 const quickStep=1-Math.exp(-2*Math.PI*435/rate),slowStep=1-Math.exp(-2*Math.PI*123/rate);
 for(let i=-1024;i<n;i++){
  const noise=2*random()-1;
  quick+=(noise-quick)*quickStep;slow+=(noise-slow)*slowStep;
  if(i>=0)out[i]=Math.tanh(out[i]+(quick-slow)*.50);
 }
 return out;
}
