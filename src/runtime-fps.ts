/** Keep the warning aligned with the rounded number the player actually sees. */
export function setRuntimeFps(node:HTMLElement,sample:number|null){
 const fps=sample!==null&&Number.isFinite(sample)&&sample>=0?Math.round(sample):null;
 const level=fps===null||fps>=30?undefined:fps>=20?'low':fps>=10?'warning':'critical';
 const value=node.firstElementChild!,text=String(fps??'\u2014');
 if(value.textContent!==text)value.textContent=text;
 if(node.dataset.level!==level){
  if(level)node.dataset.level=level;
  else delete node.dataset.level;
 }
}
