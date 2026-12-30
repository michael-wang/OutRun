import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {shuttle,playerHalf} from '../player-footprint';
import {handoffX,interval,seats,team,type practiceTrip} from './practice-trip';
import {streetAtlas} from './tiles';
import {calling,teamLines} from './team-cheers';
import {chestnut,ponytail,ponytailPlayer} from './practice-ponytail';
import {uniform} from './practice-kit';
import {coachDriver} from './d12/coach.js';

const paint=0xe9222e,deep=0x801825,milk=0xffedd0,ink=0x1c2935,amber=0xffab28,chrome=0xd2dcda;
const {halfX,halfZ,axle,tyre,doorZ,driverX,driverZ}=shuttle;
const pi=Math.PI;
// Keep the entire open door on the straight sill, clear of the arch trim.
const arch=.464,opening=.43,doorHalf=opening+.04,travel=opening+doorHalf+.018;
const jamb=opening+.056;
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
 hollow(){for(const g of this.parts)cut(g,interior);}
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
 mesh.position.set(-.052,1.368,2.274);mesh.rotation.y=-.44;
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

// Split only triangles crossing a cut, preserving normals and paint on
// the curved outer skin. Both the waist and the windows must be rings.
const doorway=[[0,1,-.82],[2,1,doorZ+opening],[2,-1,-doorZ+opening],[1,1,1.87],[1,-1,-.337]];
const interior=[[0,1,.873],[0,-1,.873],[2,1,2.348],[2,-1,2.348]];
function cut(g:T.BufferGeometry,planes:number[][]){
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
 cut(window,interior);
 const a=window.attributes.position;
 for(let i=0;i<a.count;i++){
  const u=a.getY(i)/.654+.5,z=a.getZ(i);
  a.setXYZ(i,a.getX(i)*(1-.064*u),1.626+a.getY(i),z+u*(z>0?-.245:.101));
 }
 window.computeVertexNormals();cut(window,doorway);
 const glass=new T.Mesh(window,new T.MeshStandardMaterial({color:0x28566c,roughness:.18,
  transparent:true,opacity:.235,depthWrite:false}));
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
  for(const z of [-2.23,-1.507,-.872,doorZ-jamb,doorZ+jamb,1.75]){
   const w=Math.abs(z-doorZ)<.5?.102:.068;
   p.box(ink,s*.916,1.626,z,.079,.539,w+.043,.024,0,s*.092);
   p.box(milk,s*.945,1.626,z,.053,.552,w,.023,0,s*.092);
  }
  for(let i=0;i<5;i++){
   const z=-1.74+i*.825;
   p.box(ink,s*.877,2.121,z,.059,.195,.665,.029,0,s*.889);
   p.box(0x3c5864,s*.886,2.134,z,.058,.154,.613,.028,0,s*.889);
  }
  p.box(ink,.951*s,1.348,1.94,.079,.054,.108,.018);
  p.box(chrome,1.04*s,1.458,1.94,.316,.028,.035,.013,0,.856*s);
  p.add(ink,new T.CylinderGeometry(.101,.101,.027,24).rotateX(pi/2),1.147*s,1.642,1.91);
  p.oval(ink,1.147*s,1.642,1.938,.219,.219,.085);
  p.oval(chrome,1.147*s,1.642,1.954,.214,.214,.103);
  p.oval(0x91b7bc,1.147*s,1.642,1.898,.185,.184,.015);
 }
 return glass;
}

function bodywork(p:Panel){
 // Hollow only the floor-to-window skin. The windscreen posts need their
 // full section where they meet the dash, including their inboard feet.
 p.box(paint,0,1.035,-.037,2*halfX,.412,4.922,.095);
 p.box(paint,0,.775,-2.314,1.955,.948,.523,.207);
 p.box(paint,0,.77,2.261,1.947,.948,.402,.177);
 p.add(milk,new RoundedBoxGeometry(1.943,.496,5.018,3,.235).scale(1,.348,1),0,1.286,.014);
 p.add(ink,new RoundedBoxGeometry(1.905,.46,4.966,2,.218).scale(1,.113,1),0,1.368,0);
 p.hollow();
 const sill=new T.Shape();
 sill.moveTo(-2.351,.286);
 for(const z of [-axle,axle]){
  sill.lineTo(z-arch,.286);
  sill.absarc(z,tyre,arch,pi,0,true);
  sill.lineTo(z+arch,.286);
 }
 sill.lineTo(2.334,.286);sill.lineTo(2.334,.9);sill.lineTo(-2.351,.9);sill.closePath();
 const panel=new T.ExtrudeGeometry(sill,{depth:.054,curveSegments:12,bevelSize:.015,bevelThickness:.016,bevelSegments:2});
 panel.rotateY(-pi/2);
 p.add(paint,panel.clone(),.96,0,0);
 p.add(paint,panel,-.906,0,0);
 nose(p);
 for(const s of [-1,1]){
  for(const z of [-axle,axle]){
   p.add(deep,new T.TorusGeometry(arch,.023,8,28,pi).rotateY(pi/2),s*.969,tyre,z);
   p.box(ink,s*.554,.525,z,.09,.663,.966,.044);
   // Return the lip into the wheel well. An inset semicircle keeps the
   // tread free at full steering lock, including the inboard side.
   const well=new T.CylinderGeometry(arch-.009,arch-.009,.309,28,1,true,0,pi);
   well.scale(-1,1,1).rotateZ(-pi/2).computeVertexNormals();
   p.add(0x101621,well,s*.746,tyre,z);
  }
  p.box(deep,s*.949,.267,0,.091,.083,2.16,.04);
  p.box(milk,s*.968,.297,0,.054,.032,2.11,.016);
  p.box(ink,s*.978,1.21,.012,.02,.054,4.59);
  p.box(chrome,s*.987,1.217,.012,.019,.027,4.59);
  p.box(chrome,s*.994,1.112,1.009,.045,.045,.196,.022);
  for(const z of [doorZ-jamb,doorZ+jamb,2.106])p.box(deep,s*.98,.814,z,.01,.76,.015);
  if(s>0)p.box(chrome,.993,1.112,doorZ-.32,.045,.045,.185,.022);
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

function slidingDoor(glass:T.Material){
 const door=new Panel();
 const width=doorHalf*2;
 door.box(paint,-.979,.778,doorZ,.063,.901,width,.031);
 door.box(milk,-.972,1.281,doorZ,.065,.136,width,.025);
 for(const s of [-1,1])door.box(milk,-.968,1.625,doorZ+s*(doorHalf-.032),.055,.552,.063,.024,0,-.086);
 door.box(milk,-.938,1.893,doorZ,.06,.047,width,.015);
 door.box(ink,-1.011,1.207,doorZ,.015,.054,width);
 door.box(chrome,-1.018,1.216,doorZ,.017,.023,width);
 door.box(chrome,-1.023,1.112,doorZ-.32,.046,.045,.185,.022);
 const panel=door.mesh(),pane=new T.Mesh(new T.PlaneGeometry(width-.09,.544).rotateY(-pi/2),glass);
 pane.position.set(-.955,1.622,doorZ);pane.rotation.z=-.086;
 panel.add(pane);panel.name='Sliding door';
 return panel;
}

// The wheel tubs are outboard. Leave the centre floor and the space
// between the door and the pair of individual seats open to the eye.
function interiorTrim(p:Panel){
 const cloth=0x36717a,edge=0x244956,leather=0xc8844b,liner=0xcbad86;
 p.box(ink,0,.325,0,1.13,.218,4.75,.065);
 p.box(0x5e5550,0,.456,0,1.786,.093,2.151);
 p.box(0x403e39,0,.509,0,.48,.014,2.15);
 for(const s of [-1,1]){
  p.box(ink,0,.53,s*1.72,1.157,.23,1.3);
  p.box(0x635349,0,.635,s*1.72,1.186,.06,1.3);
  p.box(edge,0,.947,s*2.338,1.796,.811,.061);
  for(const side of [-1,1]){
   p.box(ink,side*.742,.829,s*axle,.315,.024,.996,.011);
   p.box(ink,side*.742,.604,s*2.209,.316,.441,.334);
  }
  for(const [from,to] of s<0?[[-2.35,doorZ-opening],[doorZ+opening,2.35]]:[[-2.35,2.35]]){
   const z=(from+to)/2,d=to-from;
   p.box(edge,s*.895,1.091,z,.058,.518,d);
   const a=Math.max(-1.075,from),b=Math.min(1.075,to);
   if(b>a)p.box(edge,s*.895,.591,(a+b)/2,.058,.486,b-a);
   p.box(liner,s*.861,1.073,z,.023,.381,d);
   p.box(ink,s*.864,1.327,z,.067,.111,d,.027);
   p.box(leather,s*.851,1.26,z,.029,.033,d);
  }
  p.box(ink,-.916,.855,doorZ+s*opening,.118,1,.027);
  p.box(chrome,-.829,1.02,doorZ+s*(opening-.005),.034,.573,.034,.016);
  for(const y of [.75,1.29])p.box(amber,-.85,y,doorZ+s*(opening-.005),.078,.042,.047,.019);
 }
 p.box(ink,-.919,.36,doorZ,.147,.083,opening*2);
 p.box(chrome,-.971,.389,doorZ,.055,.048,opening*2);
 p.box(amber,-.953,.414,doorZ,.043,.01,opening*1.92);
 p.box(0x978978,-.887,.455,doorZ,.041,.121,opening*2);
 for(let i=0;i<5;i++)p.box(0xa29481,-.827+.108*i,.507,doorZ,.037,.012,opening*1.96);

 function seat(x:number,z:number,front=false){
  const raised=z<-1.4;
  const width=front?.537:.493,y=front?.701:raised?.91:.869;
  const back=z-(front?.181:.238),top=front?1.405:1.319;
  for(const s of [-1,1]){
   if(!raised||Math.abs(x+s*.163)<.55)p.box(edge,x+s*.163,front?.588:.678,z,.043,front?.152:.36,.309);
   p.box(chrome,x+s*.091,top+.044,back,.024,.142,.024);
  }
  const pad=front?.439:width;
  p.box(edge,x,y-.042,z+.034,pad,.059,.461,.029);
  p.box(leather,x,y+.014,z+.047,pad-.027,.094,.449,.043);
  p.box(edge,x,(top+y)/2,back+.022,width,top-y,.132,.06,-.093);
  p.box(cloth,x,(top+y)/2,back+.062,width-.052,top-y-.039,.126,.059,-.093);
  p.box(leather,x,top-.048,back-.062,width-.107,.026,.016,.007);
  p.box(edge,x,top+.09,back,.302,.061,.13,.03);
  p.box(0xe5b575,x,top+.157,back,.325,.123,.155,.056);
 }
 for(const [x,z] of seats)seat(x,z);
 seat(driverX,1.24,true);
 // The low equipment bag stays in front of the step, below the window.
 p.box(0xf19335,-.461,1.015,1.464,.54,.357,.712,.11);
 for(const z of [1.265,1.663])p.box(milk,-.461,1.022,z,.561,.369,.049,.022);
 p.box(ink,-.461,1.215,1.464,.065,.052,.24,.023);
 p.box(ink,0,1.278,2.326,1.74,.169,.32,.072);
 p.oval(ink,driverX,1.364,2.258,.5,.199,.191);
 p.box(ink,driverX,1.282,2.093,.083,.088,.345,.04,.34);
}

function steeringWheel(){
 const rim=new T.Mesh(new T.TorusGeometry(.231,.018,8,32),new T.MeshStandardMaterial({color:ink}));
 const spoke=new Panel();
 spoke.box(ink,0,0,0,.453,.043,.027,.013);
 spoke.oval(deep,0,0,-.011,.127,.127,.059);
 spoke.oval(milk,0,0,-.043,.057,.057,.017);
 rim.add(spoke.mesh());rim.rotation.x=.34;rim.position.set(driverX,1.375,driverZ+.45);
 return rim;
}

function passenger(i:number){
 const head=new Panel(),{cap}=uniform;
 head.box(uniform.jersey,0,-.277,0,.317,.37,.231,.1);
 for(const s of [-1,1]){
  head.oval(cap,s*.154,-.251,0,.125,.224,.22);
  // Bend the knees over the rear wheel tubs. Shoes on that bench rest
  // on the raised deck, while the other two rows have a deeper footwell.
  const raised=seats[i][1]<-1.4;
  head.box(uniform.trim,s*.089,raised?-.475:-.512,.097,.159,.17,.413,.078,raised?-.145:0);
  if(raised){
   head.box(cap,s*.095,-.518,.316,.132,.221,.13,.054,-.88);
   head.box(uniform.trim,s*.095,-.563,.398,.143,.098,.173,.046,.13);
  }else{
   head.box(uniform.trim,s*.095,-.62,.26,.14,.213,.14,.062,.12);
   head.box(cap,s*.095,-.768,.279,.14,.187,.14,.056,-.14);
   head.box(uniform.trim,s*.095,-.845,.332,.153,.096,.228,.044);
  }
  head.oval(0xf8b27c,s*.157,-.389,.084,.093,.13,.242,.48);
  head.oval(0xffbe86,s*.144,-.419,.182,.094,.093,.128);
 }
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
 const shell=new Panel();
 bodywork(shell);
 const glass=cabin(shell),door=slidingDoor(glass.material);
 const panels=shell.mesh();
 cut(panels.geometry,doorway);
 body.add(glass,door,panels);
 interiorTrim(shell);
 body.add(shell.mesh());
 const riders=seats.map(([x,z],i)=>{
  const head=passenger(i);
  head.position.set(x,1.502+.029*(i%3),z);
  head.rotation.y=(i%3-1)*-.23;
  body.add(head);return head;
 });
 const wheel=steeringWheel(),cat=dashCat();body.add(wheel,cat);
 let driver:Awaited<ReturnType<typeof coachDriver>>|undefined;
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
   const axis=-gear.wheelPivots[2].rotation.y/.43;
   driver?.steer(axis);
   cat.rotation.z=axis*.205;cat.rotation.x=6*pitch;
  },
 });
 document.documentElement.dataset.playerCar='Seabreeze-Classic-09';
 return {coach,
  async prepareDriver(signal:AbortSignal){driver=await coachDriver(body,wheel,signal);driver.steer(0);},
  light(sun:T.Vector3,look:unknown,sky:unknown){driver?.light(sun,look,sky);},
  show(trip:ReturnType<typeof practiceTrip>,slide:number,nod:number,clock:number,chase=0){
   const {phase,seconds}=trip.read();
   const boarding=phase==='boarding',leaving=phase==='unloading',seated=phase==='aboard'||phase==='missed-park';
   riders.forEach((r,i)=>{
    const age=boarding?seconds-trip.cues.first-i*interval:trip.cues.stepOff+(team-1-i)*interval-seconds;
    r.visible=seated||(boarding||leaving)&&age>=0;
    const moving=boarding||leaving?1-T.MathUtils.smoothstep(age,0,.63):0;
    // Clear the step sideways first, then turn through the space between
    // the front seats. Reverse the path, facing out, when getting off.
    const [x,z]=seats[i],step=T.MathUtils.smoothstep(moving,.65,1);
    const aisle=T.MathUtils.smoothstep(moving,0,.55);
    r.position.set(x*(1-aisle)-handoffX*step,1.502+.029*(i%3)+.013*Math.sin(clock*3+i)-.029*step,
                   T.MathUtils.lerp(z,doorZ,T.MathUtils.smoothstep(moving,0,.72)));
    const idle=(i%3-1)*-.23+Math.sin(clock*1.85+i*3)*.16;
    r.rotation.y=T.MathUtils.lerp(idle,boarding?pi/2:-pi/2,step);
    const call=seated?calling('thanks',i,chase):0;
    r.rotation.x=.045*Math.sin(clock*3.2+i*5)+step*.21-.17*call;
    r.position.y+=.048*call;
   });
   const yes=Math.max(0,Math.min(1,(chase-teamLines.invite.at)/.56));
   driver?.pose(clock,nod,Math.sin(yes*pi));
   // Pop out before sliding parallel to the body, then seat the door last.
   door.position.set(-.077*Math.min(1,slide/.14),0,-travel*Math.max(0,(slide-.14)/.86));
  },
 };
}
