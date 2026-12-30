import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {shuttle,playerHalf} from '../player-footprint';
import {interval,seats,team,type practiceTrip} from './practice-trip';
import {streetAtlas} from './tiles';
import {calling,teamLines} from './team-cheers';
import {chestnut,ponytail,ponytailPlayer} from './practice-ponytail';
import {uniform} from './practice-kit';

const paint=0xe9222e,deep=0x801825,milk=0xffedd0,ink=0x1c2935,amber=0xffab28,chrome=0xd2dcda;
const {halfX,halfZ,axle,tyre,doorZ,driverX,driverZ}=shuttle;
const pi=Math.PI;
const enamel=new T.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.12});

// One draw per independently moving part, including all its different colours.
class Panel {
 private parts:T.BufferGeometry[]=[];
 add(color:number,shape:T.BufferGeometry,x:number,y:number,z:number){
  const g=shape.index?shape.toNonIndexed():shape;
  g.deleteAttribute('uv');g.translate(x,y,z);
  const c=new T.Color(color),a=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<a.length;i+=3)c.toArray(a,i);
  g.setAttribute('color',new T.BufferAttribute(a,3));
  this.parts.push(g);
 }
 box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,r=0,tilt=0,roll=0){
  const b=r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d);
  this.add(c,b.rotateX(tilt).rotateZ(roll),x,y,z);
 }
 oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0,roll=0){
  const shape=new T.SphereGeometry(.5,16,10).scale(w,h,d);
  if(roll)shape.rotateZ(roll);
  if(tilt)shape.rotateX(tilt);
  this.add(c,shape,x,y,z);
 }
 mesh(mat:T.Material=enamel){
  const geometry=mergeGeometries(this.parts);
  this.parts.length=0;
  return new T.Mesh(geometry,mat);
 }
}

// Original team badge. The same little tabby goes on the hatch and the sliding door.
function mascot(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const ctx=canvas.getContext('2d')!;
 ctx.lineJoin=ctx.lineCap='round';
 const path=(d:string,fill:string,edge='#19323b',width=8)=>{
  const p=new Path2D(d);ctx.fillStyle=fill;ctx.fill(p);
  ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke(p);
 };
 const oval=(x:number,y:number,rx:number,ry:number,c:string)=>{
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,pi*2);ctx.fillStyle=c;ctx.fill();
 };
 const face='M41 108 L38 42 Q43 29 98 69 Q126 61 163 69 Q216 25 219 44 L215 107 C271 265 -15 265 41 108Z';
 path(face,'#fff7dc','#fffae5',25);path(face,'#ff9d2d');
 oval(128,171,62,36,'#fff4d2');
 for(const x of [83,173]){
  oval(x,133,10,14,'#1d3234');oval(x-2,129,3,4,'white');oval(x,160,13,7,'#ff7251');
 }
 path('M108 170 Q119 182 128 164 Q140 183 149 170 M124 157 L132 157 L128 163 Z','transparent');
 path('M49 149 L13 141 M50 164 L16 175 M207 149 L243 141 M206 164 L240 175','transparent');
 path('M60 77 Q70 -3 150 25 Q183 36 182 78 Z','#'+uniform.cap.toString(16).padStart(6,'0'));
 path('M55 82 Q87 57 174 69 Q239 83 190 93 L81 94Z','#143866');
 oval(125,46,14,14,'#ffefbd');
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshBasicMaterial({map,alphaTest:.4});
 return (parent:T.Object3D,x:number,y:number,z:number,size:number,yaw:number)=>{
  const badge=new T.Mesh(new T.PlaneGeometry(size,size),mat);
  badge.position.set(x,y,z);badge.rotation.y=yaw;parent.add(badge);
 };
}

// A thumb-sized passenger on the dash, just below the driver's sight line.
function dashCat(){
 const toy=new Panel();
 toy.oval(amber,0,.096,0,.145,.119,.112);
 toy.oval(milk,0,.072,-.041,.086,.052,.038);
 toy.oval(ink,0,.082,-.061,.015,.011,.006);
 for(const s of [-1,1]){
  toy.add(amber,new T.ConeGeometry(.024,.062,5).rotateZ(-s*.3),s*.052,.144,0);
  toy.oval(ink,s*.031,.096,-.05,.012,.017,.009);
  toy.oval(0xff8055,s*.046,.082,-.039,.021,.011,.009);
 }
 toy.oval(uniform.cap,0,.141,0,.106,.056,.116);
 toy.oval(ink,0,.13,-.037,.117,.012,.101);
 toy.oval(milk,0,.168,0,.015,.013,.015);
 toy.oval(uniform.jersey,0,.024,0,.071,.062,.062);
 const mesh=toy.mesh();
 mesh.position.set(-.052,1.368,driverZ+.62);mesh.rotation.y=-.44;
 return mesh;
}

function runningGear(){
 const p=new Panel();
 p.add(0x1e2732,new T.CylinderGeometry(tyre,tyre,.215,28).rotateZ(pi/2),0,0,0);
 for(const [r,w,x,c] of [[.295,.061,.062,0x27333c],[.204,.028,.113,milk],[.128,.012,.124,deep]]){
  p.add(c,new T.TorusGeometry(r,w,8,24).rotateY(pi/2),x,0,0);
 }
 p.add(milk,new T.CylinderGeometry(.193,.193,.024,24).rotateZ(pi/2),.115,0,0);
 p.oval(chrome,.133,0,0,.081,.241,.241);p.oval(ink,.17,0,0,.014,.072,.072);
 for(let i=0;i<6;i++)p.oval(ink,.13,.159*Math.cos(i*pi/3),.159*Math.sin(i*pi/3),.01,.035,.035);
 const wheel=p.mesh(),pivots:T.Group[]=[];
 for(const z of [-axle,axle])for(const side of [-1,1]){
  const pivot=new T.Group(),tyreMesh=wheel.clone();
  if(side<0)tyreMesh.scale.x=-1;
  pivot.position.set(.854*side,tyre,z);
  pivot.add(tyreMesh);pivots.push(pivot);
 }
 let spin=0,steer=0;
 const motion={
  advance(ds:number,axis:number,dt:number,_a:number,_b:number,lock:number){
   spin=(spin+ds*(1-lock)/tyre)%(2*pi);
   steer+=(-.43*axis-steer)*(1-Math.exp(-12*dt));
  },
  render(){for(const p of pivots){p.rotation.y=p.position.z>0?steer:0;p.children[0].rotation.x=spin;}},
  reset(){spin=steer=0;},
 };
 return {wheelPivots:pivots,motion};
}

// Round off the short nose in plan, then stamp the two colours and chrome
// reveal on the same surface. The belt rises smoothly to meet the sides.
function nose(p:Panel){
 const n=64;
 function ribbon(color:number,bottom:(v:number)=>number,top:(v:number)=>number,lift=0){
  const sheet=new T.PlaneGeometry(1,1,n,1);
  const a=sheet.attributes.position;
  for(let i=0;i<=n;i++){
   const u=i*2/n-1,v=Math.abs(u);
   const theta=Math.max(0,(v-.68)/.32)*pi/2;
   const x=Math.sign(u)*(Math.min(.68,v)+.298*Math.sin(theta));
   const z=halfZ-.049*x*x-.235*(1-Math.cos(theta));
   const at=(k:number,y:number)=>a.setXYZ(k,x,y,z+lift-.029*(y-.845)**2);
   at(i,top(v));at(i+n+1,bottom(v));
  }
  sheet.computeVertexNormals();
  p.add(color,sheet,0,0,0);
 }
 const edge=(v:number)=>.432+.786*Math.sin(v*pi/2)**1.26;
 ribbon(paint,()=>.28,edge);
 ribbon(milk,edge,()=>1.345);
 ribbon(ink,u=>edge(u)-.025,u=>edge(u)+.022,.003);
 ribbon(chrome,u=>edge(u)-.012,u=>edge(u)+.019,.009);
 // Seabreeze roundel with two gull wings over a wave.
 p.oval(ink,0,1.024,2.584,.421,.421,.038);
 p.oval(0x245761,0,1.024,2.604,.362,.362,.041);
 p.add(chrome,new T.TorusGeometry(.19,.016,8,36),0,1.024,2.611);
 for(const s of [-1,1]){
  p.box(milk,s*.062,1.031,2.632,.157,.032,.021,.01,0,s*.716);
  p.box(milk,s*.113,1.076,2.632,.058,.032,.021,.01,0,-s*.035);
  p.box(chrome,s*.066,.948,2.63,.137,.019,.023,.009,0,s*.24);
  p.oval(ink,s*.636,.775,2.548,.383,.383,.071);
  p.add(chrome,new T.TorusGeometry(.163,.022,8,28),s*.636,.775,2.581);
  p.oval(ink,s*.693,1.058,2.552,.182,.149,.055);
  p.oval(chrome,s*.693,1.058,2.575,.165,.133,.05);
  p.oval(amber,s*.693,1.058,2.593,.132,.103,.049);
 }
}

// Trim only triangles intersecting the doorway. Split polygons along the
// aperture planes, preserving normals and paint across rounded panels.
function doorOpening(g:T.BufferGeometry){
 const planes=[[0,1,-.47],[2,1,doorZ+.48],[2,-1,-doorZ+.48],[1,1,1.87],[1,-1,-.337]];
 const names=['position','normal',...(g.hasAttribute('color')?['color']:[])];
 const values=names.map(()=>[] as number[]);
 const attrs=names.map(n=>g.getAttribute(n));
 function emit(v:number[]){
  for(let i=0;i<names.length;i++)values[i].push(v[i*3],v[i*3+1],v[i*3+2]);
 }
 for(let i=0;i<attrs[0].count;i+=3){
  let poly=[i,i+1,i+2].map(j=>attrs.flatMap(a=>[a.getX(j),a.getY(j),a.getZ(j)]));
  if(planes.some(([axis,k,b])=>poly.every(v=>v[axis]*k>=b))){poly.forEach(emit);continue;}
  for(const [axis,k,b] of planes){
   const keep:number[][]=[],inside:number[][]=[];
   for(let n=0;n<poly.length;n++){
    const a=poly[n],v=poly[(n+1)%poly.length],left=a[axis]*k-b,right=v[axis]*k-b;
    (left>=0?keep:inside).push(a);
    if((left>=0)!==(right>=0)){
     const edge=a.map((x,j)=>x+(v[j]-x)*left/(left-right));
     keep.push(edge);inside.push(edge);
    }
   }
   for(let n=2;n<keep.length;n++){emit(keep[0]);emit(keep[n-1]);emit(keep[n]);}
   poly=inside;if(poly.length<3)break;
  }
 }
 g.deleteAttribute('uv');
 names.forEach((n,i)=>g.setAttribute(n,new T.Float32BufferAttribute(values[i],3)));
}

function cabin(p:Panel){
 // A slim centre mullion, a shallow two-pane windscreen and a ring
 // of individual windows below the high, rounded clerestory roof.
 const window=new RoundedBoxGeometry(1.895,.654,4.985,3,.195);
 const a=window.attributes.position;
 for(let i=0;i<a.count;i++){
  const u=a.getY(i)/.654+.5,z=a.getZ(i);
  a.setXYZ(i,a.getX(i)*(1-.064*u),1.626+a.getY(i),z+u*(z>0?-.245:.101));
 }
 window.computeVertexNormals();doorOpening(window);
 const glass=new T.Mesh(window,new T.MeshStandardMaterial({color:0x28566c,roughness:.18,
  transparent:true,opacity:.48,depthWrite:false}));
 // The lower frame bridges the corner radii and ties into the front V.
 p.add(milk,new RoundedBoxGeometry(1.943,.496,5.018,3,.235).scale(1,.348,1),0,1.286,.014);
 p.add(ink,new RoundedBoxGeometry(1.905,.46,4.966,2,.218).scale(1,.113,1),0,1.368,0);
 p.add(ink,new RoundedBoxGeometry(1.819,.478,4.732,2,.228).scale(1,.112,1),0,1.89,-.075);
 p.add(milk,new RoundedBoxGeometry(1.89,.571,4.802,3,.27).scale(1,.56,1),0,2.048,-.077);
 p.add(chrome,new RoundedBoxGeometry(1.914,.52,4.852,3,.25).scale(1,.07,1),0,1.94,-.075);
 p.add(ink,new RoundedBoxGeometry(1.867,.483,4.811,3,.241).scale(1,.07,1),0,1.916,-.08);
 // Inset fabric sunroof with a rolled leading edge and transverse seams.
 p.add(ink,new RoundedBoxGeometry(1.198,.242,3.238,2,.118).scale(1,.19,1),0,2.204,-.23);
 p.box(0x4a5057,0,2.228,-.23,1.13,.014,3.158,.007);
 for(let i=-2;i<=2;i++)p.box(0x62666b,0,2.237,-.23+.59*i,1.12,.011,.018,.005);
 p.box(ink,0,2.257,1.422,1.224,.089,.096,.044);
 p.box(milk,0,1.629,2.382,.035,.625,.066,.017,-.36);
 p.box(ink,0,1.628,2.422,.023,.605,.025,.012,-.36);
 p.box(milk,0,1.369,-2.459,1.657,.085,.077,.028,.149);
 p.box(ink,0,1.406,-2.483,1.503,.041,.05,.019,.149);
 p.box(ink,0,1.868,-2.411,1.503,.039,.05,.018,.149);
 p.box(milk,0,1.901,-2.404,1.657,.061,.065,.029,.149);
 for(const s of [-1,1]){
  p.box(milk,s*.849,1.626,2.307,.111,.639,.132,.055,-.36,.091*s);
  p.box(ink,s*.797,1.634,2.344,.03,.555,.074,.015,-.36,.091*s);
  p.box(milk,s*.817,1.629,-2.384,.198,.615,.206,.09,.149,.092*s);
  p.box(ink,s*.725,1.636,-2.452,.047,.475,.047,.022,.149);
  // Twin wiper arms with black rubber blades.
  p.box(ink,s*.439,1.434,2.461,.403,.016,.022,.008,-.36,-s*.259);
  p.oval(chrome,s*.263,1.364,2.501,.046,.046,.041);
  for(const z of [-2.23,-1.507,-.872,-.287,.827,1.75]){
   const w=z===.827||z===-.287?.102:.068;
   p.box(ink,s*.916,1.626,z,.079,.539,w+.043,.024,0,s*.092);
   p.box(milk,s*.945,1.626,z,.053,.552,w,.023,0,s*.092);
  }
  for(let i=0;i<5;i++){
   const z=-1.74+i*.825;
   p.box(ink,s*.877,2.121,z,.059,.195,.665,.029,0,s*.889);
   p.box(0x3c5864,s*.886,2.134,z,.058,.154,.613,.028,0,s*.889);
  }
  p.box(chrome,1.023*s,1.522,1.94,.292,.028,.035,.013,0,.73*s);
  p.oval(ink,1.147*s,1.642,1.938,.219,.219,.085);
  p.oval(chrome,1.147*s,1.642,1.954,.214,.214,.103);
  p.oval(0x91b7bc,1.147*s,1.642,1.897,.185,.184,.015);
 }
 return glass;
}

function bodywork(p:Panel){
 const sill=new T.Shape();
 sill.moveTo(-2.351,.286);
 for(const z of [-axle,axle]){
  sill.lineTo(z-.431,.286);
  sill.absarc(z,tyre,.431,pi,0,true);
  sill.lineTo(z+.431,.286);
 }
 sill.lineTo(2.334,.286);sill.lineTo(2.334,.9);sill.lineTo(-2.351,.9);sill.closePath();
 const panel=new T.ExtrudeGeometry(sill,{depth:1.844,curveSegments:12,bevelSize:.031,bevelThickness:.05,bevelSegments:3});
 p.add(paint,panel.rotateY(-pi/2),.922,0,0);
 p.box(ink,0,.429,0,1.216,.43,4.725,.121);
 p.box(paint,0,.987,-.037,2*halfX,.505,4.922,.132);
 p.box(paint,0,.775,-2.289,1.955,.948,.573,.222);
 p.box(paint,0,.77,2.174,1.947,.948,.503,.185);
 nose(p);
 for(const s of [-1,1]){
  for(const z of [-axle,axle]){
   p.add(deep,new T.TorusGeometry(.412,.029,8,22,pi).rotateY(pi/2),s*.969,tyre,z);
   p.box(ink,s*.64,.507,z,.12,.59,.874,.055);
  }
  p.box(deep,s*.949,.267,0,.091,.083,2.298,.04);
  p.box(milk,s*.968,.297,0,.054,.032,2.214,.016);
  p.box(ink,s*.978,1.21,.012,.02,.054,4.59);
  p.box(chrome,s*.987,1.217,.012,.019,.027,4.59);
  p.box(chrome,s*.994,1.112,1.009,.045,.045,.196,.022);
  for(const z of [doorZ-.554,doorZ+.554,2.106])p.box(deep,s*.98,.78,z,.01,.862,.015);
  if(s>0)p.box(chrome,.993,1.112,doorZ-.38,.045,.045,.185,.022);
  for(let i=0;i<6;i++){
   p.box(deep,s*.983,1.117-.044*i,-2.005,.014,.024,.39,.007);
   p.box(0xff646a,s*.987,1.13-.044*i,-2.005,.016,.01,.392);
  }
  // Wraparound bumpers, rubber inserts and chrome overriders.
  p.add(milk,new RoundedBoxGeometry(2.015,.491,.65,3,.243).scale(1,.287,1),0,.383,s*2.334);
  p.box(ink,0,.374,s*2.652,1.516,.035,.023,.011);
  for(const d of [-1,1])p.box(chrome,d*.541,.384,s*2.647,.058,.223,.066,.028);
  p.oval(ink,s*.774,.749,-2.543,.201,.365,.099);
  p.oval(chrome,s*.774,.749,-2.562,.179,.345,.092);
  p.oval(amber,s*.774,.836,-2.603,.124,.109,.059);
  p.oval(0xfff5d9,s*.774,.635,-2.596,.099,.047,.054);
  p.oval(0xe52b16,s*.75,1.157,-2.556,.082,.082,.025);
 }
 p.box(chrome,0,1.21,-2.574,1.582,.026,.022,.01);
 p.box(deep,0,.673,-2.569,1.146,.33,.042,.02);
 p.box(paint,0,.672,-2.587,1.13,.302,.037,.018);
 p.box(ink,0,.666,-2.607,.613,.183,.036,.018);
 p.box(milk,0,.781,-2.626,.665,.046,.063,.021);
 p.box(chrome,0,1.312,-2.493,.24,.033,.063,.016);
}

function slidingDoor(){
 const door=new Panel();
 door.box(paint,-.979,.778,doorZ,.063,.901,1.073,.031);
 door.box(milk,-.972,1.281,doorZ,.065,.136,1.074,.025);
 for(const z of [doorZ-.506,doorZ+.506])door.box(milk,-.968,1.625,z,.055,.552,.063,.024,0,-.086);
 door.box(milk,-.938,1.893,doorZ,.06,.047,1.067,.015);
 door.box(ink,-1.011,1.207,doorZ,.015,.054,1.068);
 door.box(chrome,-1.018,1.216,doorZ,.017,.023,1.068);
 door.box(chrome,-1.023,1.112,doorZ-.38,.046,.045,.185,.022);
 return door.mesh();
}

function passenger(i:number){
 const head=new Panel(),{cap}=uniform;
 head.box(uniform.jersey,0,-.277,0,.317,.37,.231,.1);
 for(const s of [-1,1])head.oval(cap,s*.154,-.251,0,.125,.224,.22);
 head.oval(0xffb97d,0,0,0,.322,.354,.33);
 head.oval(i===ponytailPlayer?chestnut:0x493127,0,-.007,-.049,.33,.322,.272);
 head.oval(cap,0,.117,0,.384,.24,.393);
 head.oval(cap,0,.055,.147,.355,.05,.285);
 head.oval(milk,0,.232,0,.058,.039,.061);
 head.box(milk,0,.081,-.194,.113,.045,.019,.009);
 if(i===ponytailPlayer)ponytail(head.oval.bind(head),.054,0,true);
 for(const s of [-1,1])head.oval(ink,s*.065,.002,.153,.022,.035,.021);
 return head.mesh();
}

export function teamCoach(){
 const coach=new T.Group(),body=new T.Group(),gear=runningGear();
 coach.name='海風少棒・海風號';
 coach.add(body,...gear.wheelPivots);
 const shell=new Panel(),door=slidingDoor();
 bodywork(shell);
 body.add(cabin(shell),door);
 const panels=shell.mesh();doorOpening(panels.geometry);body.add(panels);
 const well=new Panel();
 well.box(ink,-.46,.814,doorZ,.05,.987,.973);
 well.box(0x42575a,-.737,.354,doorZ,.574,.07,1.031);
 well.box(chrome,-1.005,.39,doorZ,.092,.047,.97);
 well.box(0xdda249,-.97,.413,doorZ,.038,.015,.896);
 for(const s of [-1,1]){
  well.box(ink,-.72,.813,doorZ+s*.485,.531,.932,.045);
  well.box(chrome,-.888,.978,doorZ+s*.439,.042,.65,.042,.021);
 }
 body.add(well.mesh());
 shell.box(ink,.206,1.196,.01,1.329,.084,4.695,.042);
 for(const [x,z] of seats){
  shell.box(0x295761,x,1.217,z-.176,.498,.328,.134,.065);
  shell.box(0x254552,x,1.383,z-.188,.303,.169,.135,.065);
 }
 const riders=seats.map(([x,z],i)=>{
  const head=passenger(i);
  head.position.set(x,1.502+.029*(i%3),z);
  head.rotation.y=(i%3-1)*-.23;
  body.add(head);return head;
 });
 // The other front spot is a low equipment well, not a tenth seat.
 shell.box(0x294e52,driverX,1.319,driverZ-.24,.567,.49,.167,.08);
 shell.box(0xf19335,-.461,1.262,1.379,.54,.287,.736,.11);
 for(const z of [1.18,1.578])shell.box(milk,-.461,1.269,z,.561,.29,.049,.022);
 shell.box(ink,0,1.278,driverZ+.664,1.74,.169,.524,.072);
 shell.box(0x20697a,driverX,1.296,driverZ,.451,.332,.3,.108);
 shell.box(milk,driverX,1.39,driverZ+.102,.226,.118,.115,.055);
 shell.oval(ink,driverX,1.364,driverZ+.541,.5,.199,.255);
 for(const s of [-1,1]){
  shell.oval(0x20697a,driverX+s*.214,1.364,driverZ+.067,.164,.186,.222);
  shell.box(0xf1a473,driverX+s*.193,1.325,driverZ+.206,.102,.105,.29,.05,.225);
  shell.oval(0xffba80,driverX+s*.177,1.361,driverZ+.336,.109,.119,.139);
 }
 const rim=new Panel();
 rim.add(ink,new T.TorusGeometry(.183,.019,8,32),0,0,0);
 rim.box(ink,0,0,0,.361,.043,.027,.013);
 rim.oval(deep,0,0,-.011,.127,.127,.059);
 rim.oval(milk,0,0,-.043,.057,.057,.017);
 const wheel=rim.mesh();wheel.rotation.x=-.44;wheel.position.set(driverX,1.365,driverZ+.347);
 const cat=dashCat();body.add(wheel,cat);
 const pilot=new Panel();
 pilot.oval(0xffba80,0,0,0,.346,.416,.357);
 pilot.oval(0x422b20,0,.034,-.052,.384,.405,.3);
 pilot.oval(ink,0,.151,0,.404,.23,.409);
 pilot.oval(ink,0,.094,.155,.413,.054,.317);
 for(const s of [-1,1])pilot.oval(ink,.077*s,.005,.156,.03,.047,.023);
 const driver=pilot.mesh();driver.name='driver-head';driver.position.set(driverX,1.563,driverZ);
 body.add(shell.mesh(),driver);
 const badge=mascot();
 badge(body,0,1.021,-2.602,.406,pi);
 badge(door,-1.016,.803,doorZ,.48,-pi/2);
 badge(body,.998,.803,doorZ,.48,pi/2);
 const plate={text:'SEA 009',color:0x183c4a,x:0,y:.667,z:-2.628,w:.569,h:.15,angle:pi};
 const signs=[plate,{...plate,y:.379,z:2.674,angle:0}];
 body.add(streetAtlas(signs,false)(signs));

 const rear=new T.MeshStandardMaterial({color:0xe51316,emissive:0xff1e09,emissiveIntensity:.04});
 const front=new T.MeshStandardMaterial({color:milk,emissive:0xffedc6,emissiveIntensity:.38});
 const tail=new Panel(),lights=new Panel();
 for(const s of [-1,1]){
  tail.oval(0xffffff,s*.774,.722,-2.61,.148,.148,.072);
  lights.oval(0xffffff,s*.636,.775,2.585,.287,.287,.102);
 }
 tail.box(0xffffff,0,1.894,-2.445,.514,.043,.034,.016);
 body.add(tail.mesh(rear),lights.mesh(front));
 Object.assign(coach.userData,{...gear,collisionHalf:playerHalf,optionBLights:{front,rear},
  viewAnchors:{1:{z:-9.4,y:4.93},2:{z:2.562,y:1.651},4:{z:driverZ+.042,y:1.672}},
  brakeLights:{set(on:boolean){rear.emissiveIntensity=on?2.45:.04;}},
  applyChassisMotion(y:number,pitch:number){
   body.position.y=y;body.rotation.x=pitch;
   wheel.rotation.z=gear.wheelPivots[2].rotation.y*1.4;
   cat.rotation.z=-wheel.rotation.z*.34;cat.rotation.x=6*pitch;
  },
 });
 document.documentElement.dataset.playerCar='Seabreeze-Classic-09';
 return {coach,show(trip:ReturnType<typeof practiceTrip>,slide:number,nod:number,clock:number,chase=0){
  const {phase,seconds}=trip.read();
  const boarding=phase==='boarding',leaving=phase==='unloading',seated=phase==='aboard'||phase==='missed-park';
  riders.forEach((r,i)=>{
   const age=boarding?seconds-trip.cues.first-i*interval:trip.cues.stepOff+(team-1-i)*interval-seconds;
   r.visible=seated||(boarding||leaving)&&age>=0;
   const moving=boarding||leaving?1-T.MathUtils.smoothstep(age,0,.63):0;
   const [x,z]=seats[i];
   r.position.set(T.MathUtils.lerp(x,-.69,moving),1.502+.029*(i%3)+.013*Math.sin(clock*3+i)-.071*moving,
                  T.MathUtils.lerp(z,doorZ,moving));
   r.rotation.y=(i%3-1)*-.23+Math.sin(clock*1.85+i*3)*.16-moving*1.34;
   const call=seated?calling('thanks',i,chase):0;
   r.rotation.x=.045*Math.sin(clock*3.2+i*5)+moving*.31-.17*call;
   r.position.y+=.048*call;
  });
  const yes=Math.max(0,Math.min(1,(chase-teamLines.invite.at)/.56));
  driver.rotation.y=-.92*nod;driver.rotation.x=.21*nod+.16*Math.sin(yes*pi);
  door.position.set(-.062*Math.min(1,slide*6),0,-1.11*slide);
 }};
}
