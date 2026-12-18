import type {RacingStage} from './racing-stages';
import road from '../content/stages/coast/road.json';
import {COAST_SCENIC_ACTS,coastSegmentNameAt} from './coast-journey-layout';
import {districts} from './city/route.mjs';
import {beats,stationAtZ} from './mountain/canyon-road';
import {homewardPoints} from './homeward/practice-points';
import './practice-menu.css';
import type {TripPauseActions,TripPauseDock} from './trip-pause-dock';
import jumpStyle from './practice-jump.css?inline';

type Route=RacingStage['id'];
type Point={at:number;name:string};
// Use each simulation's station coordinates. Coast alone has a run-in before zero.
export const starts:Record<Route,Point[]>={
 coast:COAST_SCENIC_ACTS.map(({start,label})=>{
  const at=road.startDistance+start;
  return {at,name:start?coastSegmentNameAt(at,road.startDistance):label};
 }),
 city:districts.map(([at,name])=>({at,name})),
 canyon:beats.map(({z,name},i)=>({at:i?stationAtZ(z):0,name})),
 homeward:homewardPoints,
};
export function stationLabel(route:Route,point:Point){
 const km=Math.round((point.at-starts[route][0].at)/10)/100;
 return (km===0?'全程　':'')+point.name+'　'+km.toFixed(2)+' km';
}

// Retain each route's choice on a trip back to the menu, never between page loads.
const choices=new Map<Route,number>();

export function mountJump(dock:TripPauseDock,practice:NonNullable<TripPauseActions['practice']>,open:()=>void){
 const trigger=document.createElement('button');
 trigger.id='tp-jump';trigger.type='button';trigger.textContent='切換起跑點';
 dock.element.querySelector('#tp-restart')!.after(trigger);

 // City renders inside a shadow root, so keep the list styles with the dock.
 const panel=document.createElement('div');
 panel.id='tp-stations';panel.hidden=true;
 panel.innerHTML='<style>'+jumpStyle+'</style><div class="tp-list"></div><button type="button">返回</button>';
 dock.element.append(panel);
 panel.querySelector('button')!.onclick=()=>dock.back();
 const list=panel.querySelector('.tp-list')!;
 const points=starts[practice.route];
 const rows=points.map((point,i)=>{
  const row=document.createElement('button'),name=stationLabel(practice.route,point);
  row.type='button';row.dataset.at=String(point.at);row.textContent=name;
  row.onclick=()=>dock.requestRestart(()=>practice.jump(point.at,i===0),row,
   '結束目前這趟，從「'+name+'」重新出發？');
  list.append(row);
  return row;
 });
 trigger.onclick=()=>{
  open();
  const index=points.findIndex(p=>p.at===practice.current());
  rows[Math.max(0,index)].focus();
 };
}

export function mountPractice(menu:HTMLElement,onChange:()=>void){
 const label=document.createElement('label');
 label.className='practice-picker';
 label.innerHTML='<span>起跑位置</span><select aria-label="起跑位置"></select>';
 const pick=label.querySelector('select')!;
 pick.title='切換起跑位置　[ / ]　或手把 Y / △';
 menu.querySelector('.stage-heading')!.append(label);
 let route:Route;
 function change(){
  choices.set(route,pick.selectedIndex);
  label.classList.toggle('partial',pick.selectedIndex>0);
  onChange();
 }
 pick.onchange=change;
 return {
  route(id:Route){
   if(route===id)return;
   route=id;
   pick.replaceChildren(...starts[id].map(p=>new Option(stationLabel(id,p),String(p.at))));
   pick.selectedIndex=choices.get(id)??0;
   label.classList.toggle('partial',pick.selectedIndex>0);
  },
  station(){return pick.selectedIndex>0?starts[route][pick.selectedIndex].at:undefined;},
  cycle(delta:number){
   pick.selectedIndex=(pick.selectedIndex+delta+pick.length)%pick.length;
   change();
  },
 };
}
