export function drawRivalPlaque(canvas:HTMLCanvasElement,name?:string,rank?:number){
 const c=canvas.getContext('2d')!;
 c.clearRect(0,0,canvas.width,canvas.height);
 c.save();
 // A compact plaque above the horizon. Its thin leader reaches DOWN toward
 // the car roof, so the readable block no longer masks the upcoming roadway.
 c.shadowColor='rgba(0,8,17,.82)';c.shadowBlur=12;c.shadowOffsetY=5;
 c.beginPath();c.moveTo(27,21);c.lineTo(473,21);c.lineTo(500,48);
 c.lineTo(488,120);c.lineTo(24,120);c.lineTo(13,104);c.lineTo(18,41);
 c.closePath();
 const bg=c.createLinearGradient(0,22,0,132);
 bg.addColorStop(0,'#263945');bg.addColorStop(.53,'#122633');bg.addColorStop(1,'#0a1722');
 c.fillStyle=bg;c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
 c.strokeStyle='#ffbc66';c.lineWidth=5;c.stroke();
 if(name!==undefined&&rank!==undefined){
 // The numbering is one meaningful signal: the opponent's current race place.
 c.beginPath();c.moveTo(28,34);c.lineTo(138,34);c.lineTo(128,111);c.lineTo(22,111);
 c.closePath();
 const gold=c.createLinearGradient(24,33,133,113);
 gold.addColorStop(0,'#ffe1a0');gold.addColorStop(.55,'#ffbb57');gold.addColorStop(1,'#d87824');
 c.fillStyle=gold;c.fill();
 c.fillStyle='#121c25';c.textAlign='center';c.textBaseline='middle';
 c.font='italic 900 65px "Arial Black",Arial,sans-serif';
 c.fillText(String(rank).padStart(2,'0'),78,75,106);
 c.textAlign='left';c.fillStyle='#fff5e5';
 c.font='italic 900 67px "Arial Black",Arial,sans-serif';
 c.fillText('RIVAL',154,67,298);
 c.font='italic 800 32px Arial';c.fillStyle='#ffc671';c.fillText(name,158,102,304);
 // A clear outline makes the marker readable against both sunset and mountains.
 c.strokeStyle='rgba(255,215,151,.30)';c.lineWidth=2;
 c.beginPath();c.moveTo(148,108);c.lineTo(468,108);c.stroke();
 }else{
  c.fillStyle="#fff5e5";c.textAlign="center";c.textBaseline="middle";c.font='italic 900 70px "Arial Black",Arial,sans-serif';c.fillText("RIVAL",256,77,404);
 }
 // A slender 42px screen-space leader ends just above the target's roof.
 // It is part of this same canvas and adds zero GPU draw calls.
 c.shadowBlur=0;c.strokeStyle='rgba(11,20,27,.93)';c.lineWidth=11;
 c.beginPath();c.moveTo(256,120);c.lineTo(256,302);c.stroke();
 c.strokeStyle='#ffe2a3';c.lineWidth=5;
 c.beginPath();c.moveTo(256,120);c.lineTo(256,302);c.stroke();
 c.beginPath();c.moveTo(241,294);c.lineTo(256,323);c.lineTo(271,294);c.closePath();
 c.fillStyle='#ffbc66';c.fill();c.strokeStyle='#17252e';c.lineWidth=3;c.stroke();
 c.restore();
}
