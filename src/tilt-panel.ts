import {GAME_VERSION} from './build-info';
import {CURVE_VERSION,tiltMessages,tiltUnavailable,tiltPercent,staleMs,viewSmoothingMs,projectionLimit,type TiltSteering} from './tilt-steering';
import style from './tilt-panel.css?inline';

const degrees=(n:number)=>n.toFixed(1)+'°';
const signed=(n:number)=>(n<=-.05?'左 ':n>=.05?'右 ':'')+degrees(Math.abs(n));
const levels=['0%','25%','50%','75%','100%','平滑'];
const rows=levels.map((label,i)=>{
 const name=i===5?'感測器平滑時間':i===0?'直行死區':label+' 轉向角度';
 return `<div class="tilt-row">
  <label for="tilt-point-${i}">${label}${i===0?'<small>死區</small>':''}</label>
  <button type="button" aria-label="減少${name}">−</button>
  <input type="range" id="tilt-point-${i}" min="0" max="${i===5?100:45}" step="${i===5?5:.5}" aria-label="${name}">
  <button type="button" aria-label="增加${name}">＋</button><output></output>
 </div>`;
}).join('');

function graph(){
 return `<div class="tilt-graph">
  <div class="tilt-y"><span>100%</span><span>50%</span><span>0%</span></div>
  <div class="tilt-plot">
   <svg viewBox="0 0 450 100" preserveAspectRatio="none" aria-hidden="true">
    <polygon fill="#47ecce24"/><polyline fill="none" stroke="#78efd1" stroke-width="3" vector-effect="non-scaling-stroke"/>
   </svg>
   ${levels.slice(0,5).map((level,i)=>`<i style="bottom:${i*25}%"></i>`).join('')}
   <b hidden></b>
   <div class="tilt-x">${[0,15,30,45].map(x=>'<span>'+x+'°</span>').join('')}</div>
  </div>
 </div>`;
}

export function mountTiltPanel(dock:HTMLElement,tilt:TiltSteering,back:()=>void,overview:()=>void,resume:()=>void,requestTilt:(source:HTMLButtonElement)=>void){
 const panel=document.createElement('section');
 panel.id='tp-tilt-panel';panel.hidden=true;
 panel.innerHTML=`<style>${style}</style>
 <div class="tilt-heading">
  <button type="button" id="tilt-back">‹ 返回</button>
  <strong>傾斜調校</strong>
  <div class="tilt-modes"><button id="tilt-touch" type="button">觸控轉向</button><button id="tilt-enable" type="button">傾斜轉向</button></div>
  <button type="button" id="tilt-overview">截圖總覽</button>
  <span class="tilt-version">極速漫遊　v${GAME_VERSION}　/　曲線 ${CURVE_VERSION}</span>
 </div>
 <div class="tilt-body">
  <div class="tilt-monitor">
   <div class="tilt-live">
    <div>手機傾角<strong id="tilt-angle"></strong></div><div>轉向要求<strong id="tilt-demand"></strong></div>
   </div>
   <div class="tilt-legend">左右對稱　／　分段線性插值</div>
   ${graph()}
   <div role="status" id="tilt-status"></div>
  </div>
  <div class="tilt-rows">${rows}</div>
 </div>
 <div class="tilt-level">
  <label for="tilt-leveling">畫面水平補償</label>
  <input type="range" id="tilt-leveling" min="0" max="100" step="1">
  <output for="tilt-leveling" id="tilt-strength"></output>
  <div class="tilt-presets">${[0,25,50,75,100].map(v=>`<button type="button" data-level="${v}">${v}%</button>`).join('')}</div>
  <span>以正中為基準反向旋轉　·　微震平滑 ${viewSmoothingMs} ms</span>
 </div>
 <div class="tilt-footer">
  <button type="button" id="tilt-center">設為正中</button>
  <button type="button" id="tilt-reset">還原預設值</button>
  <button type="button" id="tilt-resume">繼續試駕　›</button>
 </div>
 <div class="tilt-spec"></div>`;
 dock.append(panel);
 const node=(id:string)=>panel.querySelector<HTMLElement>('#tilt-'+id)!;
 const button=(id:string)=>node(id) as HTMLButtonElement;
 const touch=button('touch'),enable=button('enable'),center=button('center'),angle=node('angle'),demand=node('demand'),status=node('status');
 const plot=panel.querySelector<HTMLElement>('.tilt-plot')!,marker=plot.querySelector('b')!;
 const spec=panel.querySelector<HTMLElement>('.tilt-spec')!;
 const {settings}=tilt;
 const inputs=Array.from(panel.querySelectorAll<HTMLInputElement>('.tilt-row input'));
 const leveling=node('leveling') as HTMLInputElement,strength=node('strength');
 const presets=panel.querySelectorAll<HTMLButtonElement>('[data-level]');
 function updateLeveling(){
  const v=settings.leveling+'%';
  leveling.value=String(settings.leveling);leveling.setAttribute('aria-valuetext',v);
  leveling.style.setProperty('--fill',v);
  strength.textContent=v;
  presets.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.level)===settings.leveling)));
 }
 leveling.oninput=()=>{tilt.setLeveling(leveling.valueAsNumber);updateLeveling();};
 presets.forEach(b=>b.onclick=()=>{tilt.setLeveling(Number(b.dataset.level));updateLeveling();});
 let frame=0;
 function updateValues(){
  updateLeveling();
  const points=['0,100'];
  inputs.forEach((input,i)=>{
   const v=i===5?settings.smoothing:settings.angles[i];
   const value=i===5?v+' ms':degrees(v);
   input.value=String(v);input.setAttribute('aria-valuetext',value);
   input.style.setProperty('--fill',v/Number(input.max)*100+'%');
   input.parentElement!.querySelector('output')!.textContent=value;
   const lo=i===0||i===5?0:settings.angles[i-1]+.5;
   const hi=i===5?100:i===4?45:settings.angles[i+1]-.5;
   (input.previousElementSibling as HTMLButtonElement).disabled=v<=lo;
   (input.nextElementSibling as HTMLButtonElement).disabled=v>=hi;
   if(i===5)return;
   plot.querySelectorAll('i')[i].style.left=v/45*100+'%';
   points.push(v*10+','+(100-i*25));
  });
  points.push('450,0');
  plot.querySelector('polyline')!.setAttribute('points',points.join(' '));
  plot.querySelector('polygon')!.setAttribute('points',points.join(' ')+' 450,100');
 }
 function summary(){
  if(!panel.isConnected||panel.hidden||dock.hidden)return;
  const origin=signed(settings.center);
  const text=`${tilt.active?'傾斜':'觸控'}轉向　·　正中 ${origin}　·　上限 100%　·　斷訊 ${staleMs} ms　·　最小投影 ${projectionLimit} g`;
  if(spec.textContent!==text)spec.textContent=text;
  frame=requestAnimationFrame(summary);
 }
 function preview(){
  if(!panel.isConnected||panel.hidden||dock.hidden)return;
  tilt.refresh();
  const active=tilt.status==='ready',amount=tilt.demand;
  const setText=(el:HTMLElement,text:string)=>{if(el.textContent!==text)el.textContent=text;};
  setText(angle,tilt.angle===null?'—':signed(tilt.angle));
  setText(demand,active?tiltPercent(amount):'—');
  setText(status,(tilt.saved?'':'僅本局有效 · ')+tiltMessages[tiltUnavailable()??tilt.status]);
  center.disabled=!tilt.canCenter;
  marker.hidden=!active;
  if(active){
   const actual=tilt.angle??0;
   const position=Math.abs(actual)<=settings.angles[0]?actual:tilt.filtered;
   marker.style.left=Math.min(100,Math.abs(position)/45*100)+'%';
   marker.style.bottom=Math.abs(amount)*100+'%';
  }
  if(enable.getAttribute('aria-pressed')!==String(tilt.active)){
   touch.setAttribute('aria-pressed',String(!tilt.active));
   enable.setAttribute('aria-pressed',String(tilt.active));
  }
  setText(enable,tilt.active&&!active&&tilt.status!=='waiting'?'重試感測器':'傾斜轉向');
  frame=requestAnimationFrame(preview);
 }
 inputs.forEach((input,i)=>{
  input.oninput=()=>{tilt.adjust(i,input.valueAsNumber);updateValues();};
  const step=(delta:number)=>{tilt.adjust(i,input.valueAsNumber+delta*Number(input.step));updateValues();};
  (input.previousElementSibling as HTMLButtonElement).onclick=()=>step(-1);
  (input.nextElementSibling as HTMLButtonElement).onclick=()=>step(1);
 });
 touch.onclick=()=>void tilt.select(false);
 enable.onclick=()=>requestTilt(enable);
 center.onclick=()=>{tilt.refresh();tilt.center();};
 button('reset').onclick=()=>{tilt.reset();updateValues();};
 button('back').onclick=back;
 button('overview').onclick=overview;
 button('resume').onclick=resume;
 return (page:string)=>{
  cancelAnimationFrame(frame);
  panel.hidden=page!=='tilt'&&page!=='overview';
  document.getElementById('race-photo')?.toggleAttribute('data-tilt',!panel.hidden);
  if(panel.hidden)return;
  updateValues();
  panel.querySelector('strong')!.textContent=page==='overview'?'截圖總覽':'傾斜調校';
  if(page==='overview'){
   summary();
   button('back').focus();
  }else{
   preview();
   (tilt.active?button('back'):enable).focus();
  }
 };
}
