// Shared artwork for the rival sprite and the projected school pickup sign.
// Coordinates are relative to the top centre of a 224 × 152 tile.
export const chevronWidth=224,chevronHeight=152;

export function drawTargetChevrons(c:CanvasRenderingContext2D,x:number,y:number,inside=false){
 c.save();
 c.translate(x,y+9);
 c.strokeStyle='#151a2b';c.lineWidth=11;c.lineJoin='round';
 // Each V has two faces and a bright bevel along the leading edge.
 function chevron(top:number,wing:number,inset:number,tip:number,left:string,right:string){
  const face=new Path2D();
  face.moveTo(-wing,top);face.lineTo(0,top+32);face.lineTo(wing,top);
  face.lineTo(inset,top+39);face.lineTo(0,tip);face.lineTo(-inset,top+39);
  face.closePath();
  c.fillStyle=left;c.fill(face);
  c.save();c.clip(face);
  c.fillStyle=right;c.fillRect(0,top,wing,tip-top);
  c.fillStyle='rgba(255,255,236,.78)';
  c.beginPath();c.moveTo(-wing,top);c.lineTo(wing,top);c.lineTo(0,top+43);c.fill();
  c.restore();
  c.stroke(face);
 }
 chevron(0,103,87,73,inside?'#caffec':'#fff48b',inside?'#64ffd2':'#ffcd2c');
 chevron(64,78,63,134,inside?'#55fbb8':'#ffc12e',inside?'#00d5a6':'#ff8215');
 c.restore();
}
