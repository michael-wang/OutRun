/** Road-space litter dragged into irregular longitudinal strands by passing tyres. */
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(x:number)=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};

export function draggedLeafRibbon(s:number,v:number,lo:number,hi:number,root:number,tip:number){
 const length=hi-lo,z=s-lo,t=z/length;
 if(t<=0||t>=1||v<tip-1.3||v>root+8)return 0;
 const end=ease(z/13)*ease((length-z)/22);
 const bankAxis=root+.85*Math.sin(t*8.8)+.46*Math.sin(t*22.7+1);
 const bank=.72*ease(1-Math.abs(v-bankAxis)/5.4);
 const lip=tip+.35+.56*Math.sin(t*9.2+1)+.34*Math.sin(t*24.6+v*.35);
 const laneAxis=lip+1.5+.52*Math.sin(t*12.7+.4);
 const shoulderAxis=mix(laneAxis,bankAxis,.49);
 const scarf=(axis:number,width:number)=>ease(1-Math.abs(v-axis)/width);
 // Broad shoulder feed, then two long road-side strands. None share a period or
 // terminate together, and even sparse links still leave some visible material.
 const road=scarf(laneAxis,2.55)*(.54+.26*Math.sin(t*13.4+.6)+.11*Math.sin(t*37.2));
 const drag=scarf(lip+.40,1.05)*(.18+.14*Math.sin(t*16.3+4))*ease((z-8)/23);
 const shoulder=scarf(shoulderAxis,3.1)*(.35+.15*Math.sin(t*17.1+v*.47));
 const breaks=.82+.14*Math.sin(t*53.7+v*1.71)+.04*Math.sin(t*166.3+v*4.2);
 return end*Math.min(1,(bank+shoulder+road+drag)*breaks);
}
