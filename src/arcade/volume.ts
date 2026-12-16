/** Five selectable stops, including silence. Round legacy saves only on read. */
export const volumeStep=25;
export function arcadeVolume(value:number){
 return Math.round(Math.max(0,Math.min(1,value))*100/volumeStep)*volumeStep/100;
}

export function volumeRow(id:string,label:string){
 return `<label class="tp-music">${label}
  <span class="tp-level">
   <input id="${id}" type="range" min="0" max="100" step="${volumeStep}" aria-label="${label}">
   <span aria-hidden="true"><i>×</i><i></i><i></i><i></i><i></i></span>
  </span>
  <b aria-hidden="true"></b>
 </label>`;
}

export function mountVolume(slider:HTMLInputElement,setting:{level:number;change(value:number):void}){
 const label=slider.closest('label')!,meter=label.querySelector('b')!;
 const cells=label.querySelectorAll('i');
 function paint(){
  const value=slider.valueAsNumber;
  slider.setAttribute('aria-valuetext',value?value+'%':'靜音');
  meter.textContent=value?value+'%':'OFF';
  cells.forEach((cell,i)=>cell.classList.toggle('lit',i===0?value===0:i*volumeStep<=value));
 }
 slider.value=String(arcadeVolume(setting.level)*100);
 slider.oninput=()=>{paint();setting.change(slider.valueAsNumber/100);};
 paint();
}
