import {MathUtils} from 'three';

export const materialNames={
 asphalt:'柏油',soil:'黃土',grass:'青草',hay:'乾草',gravel:'碎石',mud:'濕泥',sand:'淺沙',leaf:'落葉'
};
export type Ground=keyof typeof materialNames;
export type Loose=Exclude<Ground,'asphalt'|'leaf'>;
type Strip={from:number;to:number;side:-1|1;width:number;kind:Loose;name:string;
 start:number;target:number;use:'explore'|'runoff'};
export const strips:Strip[]=[
 {from:6000,to:6352,side:-1,width:5.5,kind:'grass',name:'雙溪田埂',use:'explore',start:5700,target:6140},
 {from:7448,to:7720,side:-1,width:4.25,kind:'gravel',name:'梯田石彎',use:'runoff',start:7170,target:7560},
 {from:10136,to:10360,side:1,width:3.7,kind:'grass',name:'雲頂牧場',use:'explore',start:9760,target:10220},
 {from:13580,to:13932,side:1,width:3.6,kind:'mud',name:'茶村雨徑',use:'runoff',start:13220,target:13850},
 {from:18160,to:18520,side:1,width:7,kind:'hay',name:'離島風口',use:'runoff',start:17800,target:18380},
 {from:20108,to:20332,side:-1,width:4.5,kind:'sand',name:'飛鳶沙岸',use:'runoff',start:19830,target:20220}
];
export function stripAt(s:number,side:number){
 return strips.find(z=>z.side===side&&s>z.from&&s<z.to);
}
export function extraWidth(s:number,side:number){
 const z=stripAt(s,side);
 if(!z)return 0;
 const blend=MathUtils.smoothstep,t=Math.min(80,(z.to-z.from)*.31);
 const width=z.width*blend(s,z.from,z.from+t)*blend(z.to-s,0,t);
 // Leave the established hedge at the pasture gate in place.
 return z.from===10136?width-1.6*(1-blend(Math.abs(s-10272),4,32)):width;
}
