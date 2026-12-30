import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {mint,playerHalf} from '../player-footprint';
import {seats} from './practice-trip';
import {streetAtlas} from './tiles';

const paint=0x44dbb6,deep=0x16867f,milk=0xfff1c8,ink=0x19323b,amber=0xffac34;
const {halfX,halfZ,axle,tyre,doorZ,driverX,driverZ}=mint;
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
 oval(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  this.add(c,new T.SphereGeometry(.5,16,10).scale(w,h,d),x,y,z);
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
 path('M60 77 Q70 -3 150 25 Q183 36 182 78 Z','#057c7c');
 path('M55 82 Q87 57 174 69 Q239 83 190 93 L81 94Z','#194652');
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
 toy.oval(deep,0,.141,0,.106,.056,.116);
 toy.oval(ink,0,.13,-.037,.117,.012,.101);
 toy.oval(milk,0,.168,0,.015,.013,.015);
 toy.oval(deep,0,.024,0,.071,.062,.062);
 const mesh=toy.mesh();
 mesh.position.set(-.06,1.216,1.593);mesh.rotation.y=-.44;
 return mesh;
}

function runningGear(){
 const p=new Panel();
 p.add(0x1e2732,new T.CylinderGeometry(tyre,tyre,.215,28).rotateZ(pi/2),0,0,0);
 for(const [r,w,x,c] of [[.295,.061,.062,0x27333c],[.204,.028,.113,milk],[.128,.012,.124,deep]]){
  p.add(c,new T.TorusGeometry(r,w,8,24).rotateY(pi/2),x,0,0);
 }
 p.add(milk,new T.CylinderGeometry(.193,.193,.024,24).rotateZ(pi/2),.115,0,0);
 p.oval(paint,.135,0,0,.055,.197,.197);p.oval(amber,.16,0,0,.018,.08,.08);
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

function cabin(shell:Panel){
 // Raked screen, upright hatch and a little tumblehome at the roof.
 const window=new RoundedBoxGeometry(1.89,.79,4.31,3,.16);
 const a=window.attributes.position;
 for(let i=0;i<a.count;i++){
  const u=a.getY(i)/.79+.5,z=a.getZ(i);
  a.setXYZ(i,a.getX(i)*(1-.095*u),1.461+a.getY(i),z-.32+u*(z>0?-.66:.215));
 }
 window.computeVertexNormals();
 const glass=new T.Mesh(window,new T.MeshStandardMaterial({color:0x28768b,roughness:.23,
  transparent:true,opacity:.42,depthWrite:false}));
 shell.add(milk,new RoundedBoxGeometry(1.853,.52,3.845,3,.258).scale(1,.408,1),0,1.91,-.515);
 shell.box(ink,0,1.813,-.521,1.766,.058,3.7,.029);
 shell.box(milk,0,1.872,-2.367,1.715,.079,.21,.039);
 shell.box(ink,0,1.106,-2.46,1.62,.055,.069,.025);
 shell.box(ink,0,1.191,-2.484,.93,.03,.028);
 shell.oval(ink,.39,1.174,-2.493,.15,.078,.042);
 for(const s of [-1,1]){
  shell.box(milk,s*.82,1.47,-2.321,.156,.85,.176,.07,.268,.09*s);
  shell.box(milk,s*.823,1.46,1.435,.118,1.08,.119,.052,-.703,.09*s);
  for(const z of [-1.284,-.624,.526])shell.box(ink,s*.897,1.46,z,.081,.757,.092,.023,0,s*.11);
  shell.box(ink,s*.76,2.067,-.504,.062,.066,2.944,.032);
  for(const z of [-1.772,.78])shell.box(ink,s*.76,2.032,z,.086,.105,.216,.042);
  shell.box(ink,1.005*s,1.235,1.415,.293,.051,.07,.024,0,.24*s);
  shell.box(ink,1.136*s,1.312,1.4,.23,.19,.127,.061);
  shell.box(milk,1.136*s,1.32,1.45,.237,.183,.109,.054);
  shell.box(0x7da3aa,1.136*s,1.312,1.335,.193,.142,.035,.017);
 }
 // Sunroof with a warm painted rim and stamped roof ribs behind it.
 shell.box(0x233e49,0,2.009,.305,1.295,.022,1.136,.011);
 shell.box(0x427581,0,2.02,.3,1.224,.012,1.062);
 for(let i=-2;i<=2;i++)shell.box(0xffe2a7,i*.265,2.011,-1.239,.047,.032,1.41,.016);
 return glass;
}

function bodywork(p:Panel){
 // Cut both wheel wells through the sill. The upper shoulder bridges the openings.
 const sill=new T.Shape();
 sill.moveTo(-2.45,.29);
 for(const z of [-axle,axle]){
  sill.lineTo(z-.431,.29);
  sill.absarc(z,.36,.431,pi,0,true);
  sill.lineTo(z+.431,.29);
 }
 sill.lineTo(2.45,.29);sill.lineTo(2.45,.893);sill.lineTo(-2.45,.893);
 sill.closePath();
 const panel=new T.ExtrudeGeometry(sill,{depth:1.82,curveSegments:12,bevelSize:.032,bevelThickness:.042,bevelSegments:3});
 p.add(paint,panel.rotateY(-pi/2),.91,0,0);
 p.box(ink,0,.429,0,1.216,.43,4.725,.121);
 p.box(paint,0,.933,0,2*halfX,.393,2*halfZ,.145);
 for(const s of [-1,1]){
  for(const z of [-axle,axle]){
   p.add(deep,new T.TorusGeometry(.418,.039,8,22,pi).rotateY(pi/2),s*.953,tyre,z);
   p.box(deep,s*.64,.507,z,.12,.59,.874,.055);
  }
  p.box(deep,s*.929,.277,0,.093,.095,2.304,.041);
  p.box(milk,s*.968,.329,0,.064,.044,2.21,.019);
  p.box(milk,s*.973,1.019,-.308,.022,.08,4.199);
  p.box(amber,s*.975,.945,-.307,.021,.04,4.205);
  p.box(ink,s*.969,.89,.738,.059,.058,.229,.026);
  p.box(deep,s*.959,.671,.515,.019,.602,.015);
  p.box(deep,s*.959,.671,-.602,.019,.602,.015);
  if(s>0)p.box(ink,.969,.89,-.398,.059,.058,.229,.026);
  p.box(amber,s*.965,.766,2.074,.024,.072,.151,.012);
 }
 for(const sign of [-1,1]){
  p.box(paint,0,.653,sign*2.292,1.931,.722,.534,.157);
  p.box(deep,0,.33,sign*2.396,1.935,.157,.369,.078);
  p.box(milk,0,.432,sign*2.397,1.969,.143,.416,.068);
 }
 // Tailgate, recessed number plate and round lamp clusters.
 p.box(milk,0,1.02,-2.564,1.722,.078,.034,.016);
 p.box(amber,0,.952,-2.576,1.708,.037,.02);
 p.box(deep,0,.628,-2.56,.659,.219,.053,.026);
 p.box(milk,0,.753,-2.57,.584,.038,.065,.017);
 p.box(ink,0,.292,-2.553,1.073,.053,.038,.019);
 for(const s of [-1,1]){
  p.box(ink,s*.753,.787,-2.545,.285,.538,.099,.049);
  p.box(milk,s*.753,.787,-2.572,.251,.502,.097,.048);
  p.oval(amber,s*.753,.963,-2.627,.174,.114,.048);
  p.oval(0xfffcf1,s*.753,.64,-2.626,.164,.083,.044);
  p.box(0xdc3019,s*.735,.318,-2.573,.182,.05,.038,.018);
  // Two round headlamps with a small amber indicator on the outer cheek.
  p.oval(deep,s*.64,.839,2.552,.46,.463,.103);
  p.oval(milk,s*.64,.842,2.582,.403,.411,.104);
  p.oval(ink,s*.64,.843,2.609,.346,.347,.098);
  p.oval(amber,s*.809,.592,2.551,.12,.07,.047);
  p.oval(0xff9674,s*.633,.589,2.564,.154,.051,.024);
 }
 p.box(paint,0,1.072,1.912,1.882,.207,1.207,.103,.055);
 p.box(ink,0,1.121,1.742,1.69,.104,.205,.049);
 p.oval(milk,0,.933,2.593,.199,.185,.03);
 p.oval(amber,0,.935,2.608,.135,.129,.026);
 p.add(ink,new T.TorusGeometry(.446,.038,8,22,1.48).rotateZ(1.5*pi-.74),0,1.104,2.59);
 for(const s of [-1,1])p.oval(ink,s*.3,.775,2.59,.076,.076,.076);
}

function slidingDoor(){
 const door=new Panel();
 door.box(paint,-.973,.712,doorZ,.069,.702,1.092,.034);
 for(const z of [doorZ-.509,doorZ+.509])door.box(ink,-.945,1.43,z,.033,.748,.05,.014,0,-.116);
 door.box(ink,-.908,1.796,doorZ,.04,.045,1.064,.015);
 door.box(milk,-1.012,1.017,doorZ,.014,.08,1.067);
 door.box(amber,-1.012,.948,doorZ,.014,.044,1.067);
 door.box(ink,-1.023,.89,-.398,.051,.058,.229,.025);
 return door.mesh();
}

function passenger(i:number){
 const head=new Panel(),cap=i===2?0xf88229:0x087e7a;
 head.box(milk,0,-.277,0,.317,.37,.231,.1);
 for(const s of [-1,1])head.oval(cap,s*.154,-.251,0,.125,.224,.22);
 head.oval(0xffb97d,0,0,0,.322,.354,.33);
 head.oval(0x493127,0,-.007,-.049,.33,.322,.272);
 head.oval(cap,0,.117,0,.384,.24,.393);
 head.oval(cap,0,.055,.147,.355,.05,.285);
 head.oval(milk,0,.232,0,.058,.039,.061);
 head.box(milk,0,.081,-.194,.113,.045,.019,.009);
 for(const s of [-1,1])head.oval(ink,s*.065,.002,.153,.022,.035,.021);
 return head.mesh();
}

export function teamCoach(){
 const coach=new T.Group(),body=new T.Group(),gear=runningGear();
 coach.name='海風少棒・薄荷號';
 coach.add(body,...gear.wheelPivots);
 const shell=new Panel(),door=slidingDoor();
 bodywork(shell);
 body.add(cabin(shell),door);
 shell.box(ink,-.985,.713,doorZ,.016,.672,1.055);
 shell.box(0x88a89d,-.995,.391,doorZ,.022,.054,.988);
 shell.box(ink,0,1.067,.01,1.757,.09,4.672,.045);
 for(const [x,z] of seats){
  shell.box(0x295761,x,1.156,z-.176,.498,.328,.134,.065);
  shell.box(0x254552,x,1.311,z-.188,.303,.169,.135,.065);
 }
 const riders=seats.map(([x,z],i)=>{
  const head=passenger(i);
  head.position.set(x,1.404+.039*(i%3),z);
  head.rotation.y=(i%3-1)*-.23;
  body.add(head);return head;
 });
 // The other front spot is a low equipment well, not a tenth seat.
 shell.box(0x294e52,driverX,1.22,driverZ-.24,.567,.49,.167,.08);
 shell.box(0xf19335,-.461,1.194,.915,.54,.287,.736,.11);
 for(const z of [.706,1.117])shell.box(milk,-.461,1.198,z,.561,.29,.049,.022);
 shell.box(ink,0,1.131,1.579,1.684,.141,.374,.064);
 shell.box(0x20697a,driverX,1.187,driverZ,.451,.332,.3,.108);
 shell.box(milk,driverX,1.288,driverZ+.102,.226,.118,.115,.055);
 shell.oval(ink,driverX,1.219,1.561,.5,.199,.255);
 for(const s of [-1,1]){
  shell.oval(0x20697a,driverX+s*.214,1.256,driverZ+.067,.164,.186,.222);
  shell.box(0xf1a473,driverX+s*.193,1.225,1.226,.102,.105,.29,.05,.225);
  shell.oval(0xffba80,driverX+s*.177,1.261,1.356,.109,.119,.139);
 }
 const rim=new Panel();
 rim.add(ink,new T.TorusGeometry(.183,.019,8,32),0,0,0);
 rim.box(ink,0,0,0,.361,.043,.027,.013);
 rim.oval(deep,0,0,-.011,.127,.127,.059);
 rim.oval(milk,0,0,-.043,.057,.057,.017);
 const wheel=rim.mesh();wheel.rotation.x=-.44;wheel.position.set(driverX,1.265,1.367);
 const cat=dashCat();body.add(wheel,cat);
 const pilot=new Panel();
 pilot.oval(0xffba80,0,0,0,.346,.416,.357);
 pilot.oval(0x422b20,0,.034,-.052,.384,.405,.3);
 pilot.oval(ink,0,.151,0,.404,.23,.409);
 pilot.oval(ink,0,.094,.155,.413,.054,.317);
 for(const s of [-1,1])pilot.oval(ink,.077*s,.005,.156,.03,.047,.023);
 const driver=pilot.mesh();driver.name='driver-head';driver.position.set(driverX,1.463,driverZ);
 body.add(shell.mesh(),driver);
 const badge=mascot();
 badge(body,0,.958,-2.603,.412,pi);
 badge(door,-1.016,.703,doorZ,.48,-pi/2);
 badge(body,.998,.703,doorZ,.48,pi/2);
 const signs=[{text:'MNT 009',color:0x164c54,x:0,y:.63,z:-2.591,w:.568,h:.169,angle:pi}];
 body.add(streetAtlas(signs,false)(signs));

 const rear=new T.MeshStandardMaterial({color:0xe51316,emissive:0xff1e09,emissiveIntensity:.04});
 const front=new T.MeshStandardMaterial({color:milk,emissive:0xffedc6,emissiveIntensity:.38});
 const tail=new Panel(),lights=new Panel();
 for(const s of [-1,1]){
  tail.oval(0xffffff,s*.753,.802,-2.621,.209,.208,.111);
  lights.oval(0xffffff,s*.64,.843,2.628,.312,.312,.105);
 }
 tail.box(0xffffff,0,1.846,-2.466,.626,.049,.034,.016);
 body.add(tail.mesh(rear),lights.mesh(front));
 Object.assign(coach.userData,{...gear,collisionHalf:playerHalf,optionBLights:{front,rear},
  viewAnchors:{1:{z:-9.4,y:4.93},2:{z:1.72,y:1.575},4:{z:driverZ-.045,y:1.575}},
  brakeLights:{set(on:boolean){rear.emissiveIntensity=on?2.45:.04;}},
  applyChassisMotion(y:number,pitch:number){
   body.position.y=y;body.rotation.x=pitch;
   wheel.rotation.z=gear.wheelPivots[2].rotation.y*1.4;
   cat.rotation.z=-wheel.rotation.z*.34;cat.rotation.x=6*pitch;
  },
 });
 document.documentElement.dataset.playerCar='Seabreeze-Mint-09';
 return {coach,show(count:number,leaving:number,slide:number){
  riders.forEach((r,i)=>r.visible=i>=leaving&&i<count);
  door.position.set(-.062*Math.min(1,slide*6),0,-1.11*slide);
 }};
}
