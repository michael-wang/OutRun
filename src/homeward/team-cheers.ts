// One clock for the caption, each player's movement and that player's voice.
// The first three offsets are from contact. The last follows the actual stop.
export const teamLines={
 notice:{at:13.76,span:3.18,who:'小球員',words:'教練，那個阿北好像在幫我們加油耶！'},
 invite:{at:17.07,span:2.43,who:'教練',words:'沒錯！大家一起謝謝阿北！'},
 thanks:{at:19.60,span:3.76,who:'小球員們',words:'謝謝阿北！'},
 salute:{at:.26,span:1.67,who:'小球員們',words:'謝謝教練！'},
} as const;
export type TeamLine=keyof typeof teamLines;
export const chaseLines=['notice','invite','thanks'] as const;
export const teamKeys=[...chaseLines,'salute'] as const;

// Indexed by seat, from the back bench to the two front seats. Let a
// late voice finish alone in the van. At the gate, everyone sees the cue.
const calls=[2.39,1.45,.85,.17,1.83,.986,.296,0];
const salutes=[.078,.13,.034,.172,0,.096,.053,.115];
const rates=[.946,1.046,.983,1.078,.968,1.014,1.092,.928];
const seats=[-.57,.04,.57,-.47,-.06,.48,-.35,.32];
export const phraseLength=(key:TeamLine)=>key==='salute'?1.04:key==='thanks'?.94:teamLines[key].span-.05;
export function parts(key:TeamLine){
 if(key==='notice'||key==='invite')return [{delay:0,rate:1,pan:key==='notice'?.18:-.12,level:1}];
 const gate=key==='salute';
 return (gate?salutes:calls).map((delay,i)=>({
  delay,rate:rates[i],pan:gate?(i-3.5)*.16:seats[i],level:.87+((i*5)%7)*.034,
 }));
}
export function calling(key:'salute'|'thanks',id:number,seconds:number){
 const gate=key==='salute';
 const t=(seconds-teamLines[key].at-(gate?salutes:calls)[id])*rates[id]/phraseLength(key);
 if(t<=0||t>=1)return 0;
 // Two quick syllables and a longer, emphatic name.
 return Math.min(1,t*14,(1-t)*7)*(.72-.28*Math.cos(2*Math.PI*(t<.46?t/.23:2+(t-.46)/.27)));
}
