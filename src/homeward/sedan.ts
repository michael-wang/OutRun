import * as T from 'three';
import {Press,ink,black,silver,amber,ivory,glass,type XYZ} from './haiching-body';
import {tyreContact} from './haiching';
import {reflectionLayer} from './shower';

// 晴川 1600. Local axes in metres, +Z is the trunk. Only the lacquer and
// registration vary. Window surrounds, shut lines and lights stay neutral.
const enamel=0xffffff,chrome=0xd2dee3;
function coach(){
 const p=new Press();
 const box=p.box.bind(p);
 box(black,0,.245,0,1.68,.19,4.3,0,.08);
 box(enamel,0,.51,0,1.796,.64,4.48,1,.115);
 box(enamel,0,.803,.02,1.82,.25,4.41,1,.074);
 box(enamel,0,.39,0,1.827,.305,4.57,1,.08);
 box(ink,0,.496,0,1.835,.045,4.58,0,.02);
 box(enamel,0,.92,1.86,1.75,.107,.753,1,.05);
 box(enamel,0,1.43,.07,1.345,.11,1.56,1,.055);
 const tire=new T.CylinderGeometry(.32,.32,.19,20).rotateZ(Math.PI/2);
 const disc=new T.CylinderGeometry(.215,.215,.03,20).rotateZ(Math.PI/2);
 for(const t of [-1,1]){
  const side:XYZ=[t,0,0];
  const strip=(c:number,x:number,y:number,z:number,h:number,d:number,f=0)=>
   box(c,t*x,y,z,.014,h,d,f);
  // Slight tumblehome, separate quarterlight and a blacked-out B pillar.
  const panel=(c:number,coords:number[][],bias=0,f=0)=>
   p.face(c,coords.map(([z,y])=>[t*(.859-(y-.9)*.34+bias),y,z]),side,f);
  panel(enamel,[[-1.405,.9],[-.69,1.445],[.82,1.445],[1.66,.9]],0,1);
  panel(ink,[[-1.302,.925],[-.646,1.401],[.78,1.401],[1.409,.925]],.006);
  panel(glass,[[-1.22,.948],[-.63,1.367],[.004,1.367],[-.026,.948]],.013,2);
  panel(glass,[[.066,.948],[.09,1.367],[.727,1.367],[.833,.948]],.013,2);
  panel(glass,[[.857,.948],[.765,1.351],[1.322,.948]],.013,2);
  strip(silver,.862,.928,.05,.018,2.72,1);
  strip(ink,.908,.49,0,.047,1.955);
  strip(silver,.912,.51,0,.012,1.955);
  for(const z of [-1.022,.025,1.032]){
   strip(0x293442,.9,.585,z,.37,.011);
   strip(0x293442,.912,.796,z,.16,.011);
  }
  for(const z of [-.15,.864]){
   strip(ink,.917,.785,z,.059,.184);
   strip(chrome,.93,.792,z,.028,.16,1);
  }
  box(ink,t*.89,.99,-1,.185,.047,.09);
  box(enamel,t*.999,1.026,-.976,.191,.119,.137,1,.036);
  box(glass,t*1.003,1.03,-.91,.159,.081,.012,2);
  strip(amber,.916,.775,-1.179,.036,.099,3);
  for(const z of [-1.38,1.35]){
   p.add(tire,ink,0,[t*.821,.356,z],[1,1.135,1.135]);
   p.add(tire,black,0,[t*.843,.32,z]);
   p.add(disc,silver,1,[t*.932,.32,z]);
   p.add(disc,ink,0,[t*.941,.32,z],[1,.81,.81]);
   for(let k=0;k<4;k++)box(chrome,t*.959,.32,z,.012,.364,.053,1,0,[k*Math.PI/4,0,0]);
   p.add(disc,silver,1,[t*.964,.32,z],[1,.4,.4]);
   strip(black,.84,.21,z+.363,.205,.034);
  }
  // Long cherry lenses wrap around both rear corners.
  box(0x541322,t*.591,.756,2.22,.593,.213,.089,0,.034);
  box(0xb31022,t*.59,.778,2.263,.565,.117,.025,3);
  box(0xff4632,t*.6,.816,2.278,.522,.022,.01,3);
  box(amber,t*.787,.686,2.258,.166,.042,.026,3);
  box(ivory,t*.394,.686,2.258,.144,.042,.026);
  box(0xe81d26,t*.589,.686,2.258,.21,.042,.026,3);
  strip(0xbd1625,.906,.77,2.074,.128,.191,3);
  strip(amber,.903,.691,2.072,.038,.178,3);
  box(0xab1a27,t*.714,.374,2.286,.173,.04,.01,3);
  box(ink,t*.592,.745,-2.223,.566,.19,.055);
  box(ivory,t*.54,.756,-2.25,.439,.13,.021,3);
  box(amber,t*.807,.751,-2.25,.092,.128,.021,3);
  box(ivory,t*.651,.369,-2.285,.194,.057,.01);
 }
 for(const t of [-1,1]){
  const top=t===1?.805:-.676,bottom=t===1?1.62:-1.381;
  const wind=(c:number,a:number,b:number,w:number,bias:number,f=0)=>{
   const v=(s:number,u:number):XYZ=>[s*w*(.842-u*.187),.91+u*.53,bottom+(top-bottom)*u+t*bias];
   p.face(c,[v(-1,a),v(1,a),v(1,b),v(-1,b)],[0,1,t],f);
  };
  wind(ink,0,1,1,0);wind(glass,.047,.941,.944,.012,2);
  if(t>0){
   for(const side of [-1,1]){
    const pane=(x:number,u:number):XYZ=>[side*(.415+x),.91+u*.53,bottom+(top-bottom)*u+.016];
    p.face(0x101926,[pane(-.134,.064),pane(-.129,.317),pane(-.105,.35),pane(.105,.35),
     pane(.129,.317),pane(.134,.064)],[0,1,1],2);
    p.face(0x344556,[pane(-.098,.354),pane(.098,.354),pane(.104,.37),pane(-.104,.37)],[0,1,1],2);
   }
   for(let i=0;i<8;i++)wind(0x80544a,.162+i*.091,.166+i*.091,.927,.021);
  }
 }
 box(ink,0,.993,1.541,.384,.054,.102);
 box(0xeb2021,0,1.012,1.598,.331,.025,.021,3);
 box(ink,0,.745,2.247,.607,.218,.035);
 box(chrome,0,.866,2.263,1.31,.025,.019,1);
 for(const t of [-1,1])box(chrome,.024*t,.911,2.25,.056,.018,.017,1,0,[0,0,t*.45]);
 box(ink,0,.601,2.243,1.136,.012,.016);
 box(chrome,.651,.911,2.25,.153,.019,.011,1);
 box(chrome,.555,.911,2.25,.026,.019,.011,1);
 box(ink,0,.744,-2.241,.642,.175,.056);
 for(const y of [.682,.737,.792])box(chrome,0,y,-2.273,.621,.013,.01,1);
 box(ink,0,.358,-2.288,.92,.107,.01);
 box(silver,-.554,.192,2.24,.11,.079,.154);
 box(ink,-.554,.192,2.319,.085,.058,.009);
 p.mark([0,0,164,74],[0,.747,2.274],.448,.155);
 // Reflective school crossing sticker on the rear glass.
 p.add(new T.PlaneGeometry(.134,.134),0xffffff,0,[.502,1.202,1.211],[1,1,1],[-.992,0,.785],[863,17,62,62]);
 return p.finish();
}

function markings(){
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
 const c=canvas.getContext('2d')!;
 c.fillStyle='white';c.fillRect(0,0,1024,256);
 c.fillStyle='#132331';c.font='bold 60px monospace';c.textAlign='center';
 for(let i=0;i<15;i++)c.fillText('QC-'+(1621+i*67),82+166*(i%5),57+82*Math.floor(i/5),154);
 c.translate(894,48);
 c.fillStyle='#122130';c.fillRect(-30,-30,60,60);
 c.fillStyle='#ffd21a';c.fillRect(-27,-27,54,54);
 c.rotate(Math.PI/4);c.fillStyle='#122130';c.font='bold 32px sans-serif';c.fillText('幼',0,11);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 return map;
}

export function familySedans(material:T.MeshLambertMaterial){
 const base=coach(),shade=tyreContact();
 material.map=markings();
 let index=0;
 return (paint:number)=>{
  const g=new T.BufferGeometry(),color=base.getAttribute('color').clone(),uv=base.getAttribute('uv').clone();
  const body=new T.Color(paint);
  for(const [key,attr] of Object.entries(base.attributes))g.setAttribute(key,attr);
  g.setIndex(base.index);
  const plate=index++%15;
  for(let i=0;i<color.count;i++){
   if(base.attributes.finish.getX(i)===1&&color.getX(i)===1&&color.getZ(i)===1)
    color.setXYZ(i,body.r,body.g,body.b);
   if(uv.getX(i)<.21)uv.setXY(i,uv.getX(i)+166*(plate%5)/1024,uv.getY(i)-82*Math.floor(plate/5)/256);
  }
  g.setAttribute('color',color);g.setAttribute('uv',uv);
  const obj=new T.Group(),mesh=new T.Mesh(g,material);
  mesh.castShadow=mesh.receiveShadow=true;mesh.layers.enable(reflectionLayer);
  obj.name='晴川 1600';obj.add(mesh);
  const contact=shade.clone();contact.position.y=-.028;obj.add(contact);
  return {obj,roll:undefined};
 };
}
