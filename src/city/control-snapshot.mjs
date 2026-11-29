// Repaint the live SVG faces into the exported game frame using their actual layout.
export function drawControlFaces(g,controls){
 for(const el of controls.querySelectorAll('#steering-strip,button')){
  const rect=el.getBoundingClientRect(),css=getComputedStyle(el);
  g.save();g.beginPath();g.roundRect(rect.x,rect.y,rect.width,rect.height,parseFloat(css.borderRadius));
  g.fillStyle=css.backgroundColor;g.fill();g.strokeStyle=css.borderColor;g.lineWidth=1;g.stroke();
  for(const path of el.querySelectorAll('svg path')){
   const m=path.getScreenCTM();if(!m)continue;
   const style=getComputedStyle(path),shape=new Path2D(path.getAttribute('d'));
   g.save();g.transform(m.a,m.b,m.c,m.d,m.e,m.f);g.globalAlpha=Number(style.opacity);
   g.strokeStyle=style.stroke;g.lineWidth=parseFloat(style.strokeWidth);g.stroke(shape);
   g.fillStyle=style.fill;g.fill(shape);g.restore();
  }
  const cursor=el.querySelector('.steer-cursor');
  if(cursor&&getComputedStyle(cursor).visibility==='visible'){
   const r=cursor.getBoundingClientRect();g.fillStyle='#ffc76f';g.beginPath();
   g.moveTo(r.left,r.bottom);g.lineTo(r.right,r.bottom);g.lineTo(r.left+r.width/2,r.top);g.fill();
  }
  const hint=controls.dataset.mode==='keyboard'?el.dataset.keyHint:controls.dataset.mode==='gamepad'?el.dataset.padHint:null;
  if(hint){g.font='650 9px system-ui';g.textAlign='right';g.fillStyle='#fff6e8';g.fillText(hint,rect.right-5,rect.bottom-4);}
  g.restore();
 }
}
