import {sightStarts,localSightTools} from './sight-trial';
import {gates} from './route';

// Keep the menu and the in-drive trial settings on the same authored approaches.
const names=['潮汐街口','漁港與電車','梯田三折','水塔大迴轉','茶山回望','山村與明隧道','山海車站','回帆大橋','離島風口','浪切髮夾','燈塔衝線'];
export const homewardPoints=[
 ...(localSightTools?sightStarts:[]),
 ...gates.map((at,i)=>({at,name:names[i]})),
 {at:2220,name:'橋下潮口'},{at:4370,name:'樟樹林蔭道'},{at:5420,name:'雙溪稻田'},
 {at:9870,name:'山谷牧場'},{at:14100,name:'茶街往車站'},
].sort((a,b)=>a.at-b.at);
