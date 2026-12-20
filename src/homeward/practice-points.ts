import {sightStarts,localSightTools} from './sight-trial';
import {gates} from './route';
import {shoulderLab} from './shoulder-settings';
import {materialNames,strips} from './shoulder-zones';
import {runoffs} from './network';

export const shoulderPoints=[
 {at:4460,name:'樟林',target:4920,side:0,kind:'leaf' as const},
 ...strips.map((z,i)=>({at:[5700,8760,9760,13220,17800,19980][i],name:z.name,
  target:[6140,9220,10220,13700,18280,20380][i],side:z.side,kind:z.kind})),
 ...runoffs.map(({s,side,width},i)=>({at:s-390,target:s,side,kind:'soil' as const,
  name:['梯田','水塔','大迴轉','茶山','石門灣','浪切','大髮夾','港灣'][i]+' '+width+'m'}))
].sort((a,b)=>a.at-b.at).map(p=>({...p,
 name:p.name+' · '+(p.side<0?'左':p.side>0?'右':'雙側')+materialNames[p.kind]}));

// Keep the menu and the in-drive trial settings on the same authored approaches.
const names=['潮汐街口','漁港與電車','梯田三折','水塔大迴轉','茶山回望','山村與明隧道','山海車站','回帆大橋','離島風口','浪切髮夾','燈塔衝線'];
export const homewardPoints=[
 ...(shoulderLab?shoulderPoints:[]),
 ...(localSightTools?sightStarts:[]),
 ...gates.map((at,i)=>({at,name:names[i]})),
 {at:2220,name:'橋下潮口'},{at:4370,name:'樟樹林蔭道'},{at:5420,name:'雙溪稻田'},
 {at:9870,name:'山谷牧場'},{at:14100,name:'茶街往車站'},
].sort((a,b)=>a.at-b.at);
