import * as T from 'three';
import {checkpoints,point,sample} from './route';
import {gateFoot,lanes} from './network';

const navy='#09263f',wave='#05ced2',foam='#fffce4',gold='#ffcf41',coral='#fc4934';
function canvas(width:number,height:number,readback=false){
 const el=document.createElement('canvas');el.width=width;el.height=height;
 const ink=el.getContext('2d',{willReadFrequently:readback})!,map=new T.CanvasTexture(el);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return {ink,map};
}
type Ink=CanvasRenderingContext2D;
function polygon(ctx:Ink,fill:string,...points:number[]){
 ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(points[0],points[1]);
 for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
 ctx.closePath();ctx.fill();
}
function checks(ctx:Ink,x:number,y:number,w:number,n:number){
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){
  ctx.fillStyle=(i+j)%2?navy:foam;ctx.fillRect(x+i*w,y+j*w,w+.5,w+.5);
 }
}
function letters(ctx:Ink,msg:string,x:number,y:number,h:number,width:number){
 ctx.save();ctx.translate(x,y);ctx.transform(1,0,-.2,1,0,0);
 ctx.font='1000 '+h+'px "Arial Black",Arial,sans-serif';
 ctx.textAlign='center';ctx.lineJoin='round';
 ctx.lineWidth=h*.18;ctx.strokeStyle=navy;ctx.strokeText(msg,0,h*.063,width);ctx.strokeText(msg,0,0,width);
 const g=ctx.createLinearGradient(0,-h*.64,0,0);
 g.addColorStop(0,'#fffefa');g.addColorStop(.46,'#fff5bc');g.addColorStop(.5,gold);g.addColorStop(1,'#ff862e');
 ctx.fillStyle=g;ctx.fillText(msg,0,0,width);ctx.restore();
}
// A floating race pennant. The two waves taper into the sky, leaving the
// sightline under the word open. One atlas is repainted only at a new gate.
function crest(c:Ink,index:number){
 c.clearRect(0,0,1536,256);
 for(const side of [-1,1]){
  c.save();c.translate(768,0);c.scale(side,1);
  polygon(c,navy,416,91,740,38,614,182,430,207);
  polygon(c,coral,425,127,747,39,649,114,462,178);
  polygon(c,gold,472,99,744,44,498,121);
  polygon(c,wave,389,192,701,127,599,182,389,219);
  c.translate(462,112);c.transform(1,-.2,-.36,1,0,0);checks(c,0,0,22,9);
  c.restore();
 }
 polygon(c,wave,260,175,1250,177,1227,193,344,218);
 polygon(c,coral,287,171,1250,164,1243,185,304,202);
 letters(c,'CHECKPOINT',684,168,154,802);
 polygon(c,navy,1144,40,1283,40,1246,187,1102,187);
 polygon(c,coral,1152,51,1269,51,1236,176,1116,176);
 c.fillStyle=foam;c.font='italic 1000 93px "Arial Black",Arial';c.fillText('0'+index,1140,148,100);
}

export function chequeredFinish(){
 const {ink:c,map}=canvas(1536,256);
 for(const side of [-1,1]){
  c.save();c.translate(768,0);c.scale(side,1);
  polygon(c,navy,177,30,740,62,767,131,705,214,156,188);
  polygon(c,coral,268,46,746,71,702,155,186,153);
  polygon(c,wave,204,174,693,162,712,206,147,187);
  polygon(c,gold,213,32,739,53,742,68,223,59);
  c.transform(1,.029,-.238,1,378,57);checks(c,0,0,32,10);
  c.restore();
 }
 polygon(c,navy,367,43,1188,43,1116,207,333,207);
 polygon(c,coral,388,163,1155,160,1116,200,374,195);
 letters(c,'FINISH',756,169,166,606);
 polygon(c,navy,570,179,973,179,931,249,542,249);
 c.font='900 46px "Microsoft JhengHei",sans-serif';c.fillStyle=foam;c.textAlign='center';
 c.fillText('白　燈　港',756,231);
 return map;
}

function pennant(){
 const {map,ink:c}=canvas(128,512);
 polygon(c,navy,5,508,5,0,128,63,104,410,20,508);
 polygon(c,wave,12,490,12,10,122,69,103,289,28,458);
 polygon(c,coral,12,440,12,10,122,69,115,122,37,219);
 c.save();c.translate(10,257);c.rotate(-Math.PI/2);checks(c,0,0,34,4);c.restore();
 for(const y of [264,313,362])polygon(c,foam,23,y,98,y+7,60,y+44);
 polygon(c,gold,10,22,10,7,125,65,122,86);return map;
}

export function checkpointView(s:number){
 const index=checkpoints.findIndex(cp=>s<cp+6&&s>cp-410);
 return index<0?null:{index,at:checkpoints[index],lead:checkpoints[index]-s};
}
export function arcadeGates(scene:T.Scene){
 // Repainted canvases go straight to WebGL. Avoid synchronizing a second
 // GPU drawing surface each time the banner number or split changes.
 const art=canvas(1536,256,true),sideMap=pennant(),feedback=canvas(768,144,true);
 const group=new T.Group();group.name='回帆 · 計時旗';scene.add(group);
 const flat=(map:T.Texture)=>new T.MeshBasicMaterial({map,fog:false,transparent:true,depthWrite:false});
 const banner=new T.Mesh(new T.PlaneGeometry(1,1),flat(art.map));
 group.add(banner);
 const flags=[-1,1].map(side=>{
  const p=new T.Mesh(new T.PlaneGeometry(1,1,4,10),flat(sideMap));
  p.material.side=T.DoubleSide;p.material.forceSinglePass=true;
  group.add(p);return {side,p};
 });
 const flash=new T.Sprite(new T.SpriteMaterial({map:feedback.map,fog:false,depthTest:false,depthWrite:false,transparent:true}));
 flash.renderOrder=200;scene.add(flash);
 let current=-1,stamp=-1,stampAt=-1;
 function select(index:number){
  if(current===index)return;
  const at=checkpoints[index];
  current=index;crest(art.ink,index+1);art.map.needsUpdate=true;
  group.position.copy(point(at));group.rotation.y=-sample(at).h;
  for(const {side,p} of flags){
   const edge=side*gateFoot(at,side),ground=point(at,edge);
   p.position.set(edge+side*.78,ground.y-group.position.y+3.9,0);
   p.scale.set(-side*1.98,7.8,1);
  }
 }
 function warm(renderer:T.WebGLRenderer,start:number){
  const first=checkpoints.findIndex(cp=>start<cp+6);
  if(first<0)return;
  select(first);
  renderer.initTexture(art.map);renderer.initTexture(sideMap);
 }
 function update(camera:T.PerspectiveCamera,s:number,clock:number,passed:number,split:number,time:string){
  const near=checkpointView(s);
  group.visible=near!==null;
  if(near){
   const {at,index,lead}=near;
   select(index);
   const fade=1-T.MathUtils.smoothstep(lead,263,406);
   const span=lanes(at).edge*1.91;
   banner.position.y=9.05+.18*Math.sin(clock*2.6);
   banner.scale.set(span,span/6,1);
   banner.material.opacity=fade;
   for(const {p,side} of flags){
    p.material.opacity=fade;
    const a=p.geometry.attributes.position;
    for(let i=0;i<a.count;i++)a.setZ(i,(.5+a.getX(i))*.33*Math.sin(7*a.getY(i)-clock*4+side));
    a.needsUpdate=true;
   }
  }
  const t=clock-split;
  flash.visible=split>0&&t>=0&&t<1.65;
  if(!flash.visible)return;
  if(stamp!==split||stampAt!==passed){
   stamp=split;stampAt=passed;
   const c=feedback.ink;c.clearRect(0,0,768,144);
   polygon(c,wave,8,96,727,46,694,103,118,126);
   polygon(c,navy,85,42,761,42,664,110,54,110);
   polygon(c,coral,66,37,396,37,365,105,28,105);
   checks(c,60,48,17,4);letters(c,'CP  0'+(checkpoints.indexOf(passed)+1),242,96,81,182);
   c.fillStyle=foam;c.font='italic 900 66px Arial';c.fillText(time,395,97,277);
   feedback.map.needsUpdate=true;
  }
  const pop=T.MathUtils.smoothstep(t,0,.14),out=T.MathUtils.smoothstep(t,1.22,1.65);
  const h=2*Math.tan(camera.fov*Math.PI/360),width=h*Math.min(.65,camera.aspect*.49)*(.84+.16*pop+.15*out);
  flash.position.set(0,h*(camera.aspect<1?.23:.314)+h*(.1*(1-pop)+.08*out),-1)
   .applyQuaternion(camera.quaternion).add(camera.position);
  flash.material.opacity=pop*(1-out);flash.scale.set(width,width*144/768,1);
 }
 return {group,update,warm};
}
