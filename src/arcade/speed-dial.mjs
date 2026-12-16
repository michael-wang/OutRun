// Cache the scales at double resolution. Only the pointer and bright arc move.
export function arcadeSpeedDial(canvas){
 const size=384,plate=document.createElement('canvas')
 canvas.width=canvas.height=plate.width=plate.height=size
 const ctx=plate.getContext('2d'),out=canvas.getContext('2d')
 for(const c of [ctx,out]){c.translate(size/2,208);c.scale(1.5,1.5)}
 const angle=v=>Math.PI*(.98+1.04*Math.min(1,Math.max(0,v/100)))
 const arc=(c,r,a,b,color,width)=>{
  c.beginPath();c.arc(0,0,r,angle(a),angle(b));c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 const shade=ctx.createRadialGradient(0,0,10,0,0,122)
 shade.addColorStop(0,'rgba(4,22,36,.18)');shade.addColorStop(1,'rgba(5,22,36,.8)')
 arc(ctx,69,0,100,shade,100)
 arc(ctx,115,0,100,'#0b1d30',14)
 const color=v=>v>=85?'#ff6047':v>=70?'#ffcc4b':'#80fbe4'
 for(let v=0;v<100;v+=5)arc(ctx,115,v,v+4.35,color(v)+'62',9)
 for(let v=0;v<=100;v+=5){
  const a=angle(v),c=Math.cos(a),s=Math.sin(a),major=v%20===0
  ctx.beginPath();ctx.moveTo(c*106,s*106);ctx.lineTo(c*(major?91:100),s*(major?91:100))
  ctx.strokeStyle=v>=85?'#ff9d76':'#fff8dc';ctx.lineWidth=major?3:1.6;ctx.stroke()
  if(major){
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='italic 900 17px Arial'
   ctx.fillStyle='#fff8e8';ctx.fillText(String(v),c*76,s*76)
  }
 }
 // Cache lit segments as well. Each update needs just one sector clip.
 const lit=document.createElement('canvas')
 lit.width=lit.height=size
 const glow=lit.getContext('2d')
 glow.setTransform(ctx.getTransform())
 for(let tick=0;tick<100;tick+=5)arc(glow,115,tick,tick+4.35,color(tick),10)
 let last=-1
 return v=>{
  if(v===last)return;last=v
  out.save();out.resetTransform();out.clearRect(0,0,size,size);out.drawImage(plate,0,0);out.restore()
  if(v>0){
   out.save();out.beginPath();out.moveTo(0,0);out.arc(0,0,124,angle(0),angle(v));out.clip()
   out.resetTransform();out.drawImage(lit,0,0);out.restore()
  }
  out.save();out.rotate(angle(v))
  out.beginPath();out.moveTo(-9,-4);out.lineTo(111,0);out.lineTo(-9,5);out.closePath()
  out.lineWidth=2;out.strokeStyle='#301d20';out.stroke();out.fillStyle='#ff733d';out.fill()
  out.beginPath();out.arc(0,0,8,0,Math.PI*2);out.fillStyle='#ffe8a2';out.fill();out.restore()
 }
}
