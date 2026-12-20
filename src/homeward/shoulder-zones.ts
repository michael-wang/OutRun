import {MathUtils} from 'three';

export const materialNames={
 asphalt:'柏油',soil:'黃土',grass:'青草',hay:'乾草',gravel:'碎石',mud:'濕泥',sand:'淺沙',leaf:'落葉'
};
export type Ground=keyof typeof materialNames;
export type Loose=Exclude<Ground,'asphalt'|'leaf'>;
type Strip={from:number;to:number;side:number;width:number;kind:Loose;name:string};
export const strips:Strip[]=[
 {from:6000,to:6352,side:-1,width:5.5,kind:'grass',name:'雙溪田埂'},
 {from:9136,to:9312,side:1,width:4.25,kind:'gravel',name:'茶山便道'},
 {from:10136,to:10360,side:1,width:3.7,kind:'grass',name:'雲頂牧場'},
 {from:13580,to:13896,side:1,width:3.6,kind:'mud',name:'茶村雨徑'},
 {from:18160,to:18520,side:-1,width:7,kind:'hay',name:'離島風口'},
 {from:20272,to:20496,side:1,width:4.5,kind:'sand',name:'飛鳶沙岸'}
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
