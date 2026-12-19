import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// 海青 1200 · dimensions in metres. Nose -Z, tail +Z, axle height 32 cm.
// Keep the stamped steel, glazing, baked shading and badges in the same draw.
export type XYZ=[number,number,number];
const pi=Math.PI;
export const blue=0x1268ce,deep=0x073379,lip=0x398be1,ink=0x121b29,black=0x222931,
 silver=0xbdcbd2,steel=0x788699,ivory=0xfff4d7,amber=0xff9324,red=0xe43223,glass=0x133451;
const cube=new T.BoxGeometry();
const plane=new T.PlaneGeometry();
export class Press {
 private p:number[]=[];
 private n:number[]=[];
 private rgb:number[]=[];
 private uv:number[]=[];
 private f:number[]=[];
 private ids:number[]=[];
 // Finish 0 enamel/rubber, 1 lacquer, 2 glass, 3 lamps.
 add(g:T.BufferGeometry,c:number,f=0,at:XYZ=[0,0,0],size:XYZ=[1,1,1],angle:XYZ=[0,0,0],print?:[number,number,number,number]){
  const q=new T.Quaternion().setFromEuler(new T.Euler(...angle,'YXZ'));
  const color=new T.Color(c),v=new T.Vector3();
  const {position,normal,uv}=g.attributes,base=this.p.length/3;
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i);
   v.set(v.x*size[0],v.y*size[1],v.z*size[2]).applyQuaternion(q);
   this.p.push(v.x+at[0],v.y+at[1],v.z+at[2]);
   v.fromBufferAttribute(normal,i).applyQuaternion(q);
   this.n.push(v.x,v.y,v.z);
   this.rgb.push(color.r,color.g,color.b);
   this.f.push(f);
   if(print)this.uv.push((print[0]+uv.getX(i)*print[2])/1024,1-(print[1]+(1-uv.getY(i))*print[3])/256);
   else this.uv.push(1-5/1024,5/256);
  }
  if(g.index)for(const i of g.index.array)this.ids.push(base+i);
  else for(let i=0;i<position.count;i++)this.ids.push(base+i);
 }
 box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,f=0,r=0,angle:XYZ=[0,0,0]){
  if(r)this.add(new RoundedBoxGeometry(w,h,d,1,r),c,f,[x,y,z],[1,1,1],angle);
  else this.add(cube,c,f,[x,y,z],[w,h,d],angle);
 }
 mark(tile:[number,number,number,number],at:XYZ,w:number,h:number,yaw=0,f=0){
  this.add(plane,0xffffff,f,at,[w,h,1],[0,yaw,0],tile);
 }
 bar(c:number,a:XYZ,b:XYZ,w:number,f=0,d=w){
  const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  const h=v.length(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  const e=new T.Euler().setFromQuaternion(q,'YXZ');
  this.box(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,h,d,f,0,[e.x,e.y,e.z]);
 }
 // A planar inset or strip; orient it to the exposed face even on the off side.
 face(c:number,points:XYZ[],out:XYZ,f=0){
  const [a,b,d]=points.map(p=>new T.Vector3(...p));
  const n=b.sub(a).cross(d.sub(a)).normalize();
  if(n.dot(new T.Vector3(...out))<0){points.reverse();n.negate();}
  const base=this.p.length/3,color=new T.Color(c);
  for(const p of points){
   this.p.push(...p);this.n.push(n.x,n.y,n.z);this.rgb.push(color.r,color.g,color.b);
   this.uv.push(1-5/1024,5/256);
   this.f.push(f);
  }
  for(let j=2;j<points.length;j++)this.ids.push(base,base+j-1,base+j);
 }
 finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
  g.setAttribute('normal',new T.Int8BufferAttribute(this.n.map(x=>Math.round(x*127)),3,true));
  g.setAttribute('color',new T.Uint8BufferAttribute(this.rgb.map(x=>Math.round(x*255)),3,true));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
  g.setAttribute('finish',new T.Uint8BufferAttribute(this.f,1));
  g.setIndex(this.ids);
  return g;
 }
}

export const front=-1.415,rear=1.438,radius=.32;
const sides=[-1,1];
export function wheel(){
 const p=new Press();
 // Rolled tyre shoulder and dished steel rim, with the outside facing +X.
 const lathe=(c:number,profile:[number,number][],f:number)=>{
  const shape=new T.LatheGeometry(profile.map(([r,x])=>new T.Vector2(r,x)),28);
  p.add(shape.rotateZ(-pi/2),c,f);
 };
 lathe(0x21242b,[[.16,-.105],[.283,-.105],[.314,-.076],[radius,-.055],[radius,.055],[.312,.083],[.279,.11],[.231,.116],[.19,.107],[.17,.099]],0);
 lathe(0x353942,[[.26,.112],[.256,.116],[.25,.115]],0);
 lathe(silver,[[.19,.11],[.185,.119],[.173,.118],[.155,.084],[.107,.099],[.08,.126],[.001,.127]],1);
 p.add(new T.CylinderGeometry(.059,.062,.045,16).rotateZ(pi/2),steel,1,[.129,0,0]);
 for(let i=0;i<6;i++){
  const a=i*pi/3;
  p.add(new T.CircleGeometry(.024,8).rotateY(pi/2),ink,0,[.097,.132*Math.cos(a),.132*Math.sin(a)]);
  p.add(new T.CylinderGeometry(.012,.013,.022,6).rotateZ(pi/2),0xe0e0cf,1,[.134,.078*Math.cos(a+.52),.078*Math.sin(a+.52)]);
 }
 return p.finish();
}

// Horizontal sections describe the nose pressing, screen rake and turned roof edge.
function cab(p:Press,panes:Press){
 const sections=[
  [.705,.839,-2.222,-.606,.115],[.75,.865,-2.245,-.60,.132],
  [1.04,.865,-2.245,-.60,.132],[1.115,.873,-2.243,-.60,.135],
  [1.15,.874,-2.23,-.605,.139],[1.21,.858,-2.21,-.61,.145],
  [1.93,.808,-1.933,-.63,.122],[2.026,.803,-1.895,-.642,.127],
  [2.08,.77,-1.854,-.667,.13],[2.11,.69,-1.787,-.731,.139]
 ];
 const rings=sections.map(([y,w,a,b,r])=>{
  const ring:XYZ[]=[];
  for(const [sx,sz,k] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]]){
   for(let i=0;i<=4;i++){
    const theta=(k+i/4)*pi/2;
    ring.push([sx*(w-r)+r*Math.cos(theta),y,(sz<0?a:b)-sz*r+r*Math.sin(theta)]);
   }
  }
  return ring;
 });
 const tones=[deep,blue,0x0959b8,lip,blue,blue,blue,0x267cda,0x3c87db];
 for(let j=1;j<rings.length;j++)for(let i=0;i<20;i++){
  if(j===6&&(i===9||i===14||i===19))continue;
  const a=rings[j-1],b=rings[j],k=(i+1)%20,v=a[i],u=a[k];
  p.face(tones[j-1],[v,u,b[k],b[i]],[u[2]-v[2],0,v[0]-u[0]],1);
 }
 p.face(blue,rings.at(-1)!,[0,1,0],1);
 p.face(ink,rings[0],[0,-1,0]);
 for(let i=-2;i<=2;i++)p.box(0x2978cc,i*.25,2.114,-1.249,.114,.018,.91,1,.009);

 // Glass, rubber seals, sun strip and twin wipers.
 panes.face(glass,[[-.73,1.194,-2.217],[.73,1.194,-2.217],[.701,1.947,-1.925],[-.701,1.947,-1.925]],[0,0,-1],2);
 for(const t of sides)p.bar(ink,[t*.704,1.196,-2.211],[t*.678,1.94,-1.931],.041);
 p.box(ink,0,1.92,-1.945,1.421,.068,.054,0,0,[.367,0,0]);
 p.box(ink,0,1.177,-2.233,1.46,.071,.044);
 for(const x of [-.36,.36]){
  p.bar(ink,[x+.15,1.167,-2.258],[x-.089,1.266,-2.238],.023);
  p.bar(black,[x-.31,1.253,-2.248],[x+.229,1.305,-2.223],.024);
 }
 p.box(ink,0,1.617,-.621,1.379,.627,.047,0,.023);
 p.box(glass,0,1.62,-.598,1.311,.547,.019,2);
 p.box(blue,0,1.641,-.574,.044,.585,.032,1);
 for(const t of sides){
  const panel=(c:number,d:number,f:number,points:number[][])=>{
   (f===2?panes:p).face(c,points.map(([z,y])=>[t*(.858-(y-1.21)*.06944+d),y,z]),[t,0,0],f);
  };
  panel(glass,.004,2,[[-2.08,1.202],[-.738,1.202],[-.738,1.942],[-1.828,1.942]]);
  panel(ink,.009,0,[[-2.093,1.204],[-2.031,1.204],[-1.773,1.935],[-1.835,1.935]]);
  panel(ink,.009,0,[[-.817,1.2],[-.732,1.2],[-.732,1.935],[-.817,1.935]]);
  panel(ink,.011,0,[[-2.07,1.189],[-.725,1.189],[-.725,1.24],[-2.059,1.24]]);
  panel(0x101d30,.014,0,[[-1.772,1.212],[-1.733,1.212],[-1.658,1.921],[-1.693,1.921]]);
  panel(ink,.02,0,[[-1.85,1.832],[-.73,1.832],[-.73,1.948],[-1.796,1.948]]);
  p.bar(steel,[t*.852,1.846,-1.852],[t*.852,1.846,-.744],.011,1);
  p.box(blue,t*.823,2.022,-1.251,.049,.034,1.238,1);
  p.box(ink,t*.869,.946,-.774,.013,.455,.014);
  p.box(ink,t*.869,.946,-2.056,.013,.455,.014);
  p.box(ink,t*.879,1.059,-.956,.039,.067,.19,0,.017);
  p.box(steel,t*.903,1.075,-.957,.015,.014,.141,1);
  p.box(amber,t*.872,.839,-1.982,.02,.058,.105,3);
  // Folded mirror stalk, warm convex backing and a silver lower spot.
  p.bar(black,[t*.84,1.274,-1.985],[t*1.027,1.374,-2.081],.041);
  p.box(black,t*1.023,1.496,-2.054,.178,.273,.114,0,.044,[0,t*-.21,0]);
  p.box(0x527789,t*1.012,1.5,-1.995,.144,.219,.012,2,0,[0,t*-.21,0]);
  p.box(blue,t*.751,.562,-1.91,.215,.347,.252,1);
  p.box(blue,t*.751,.569,-.887,.218,.33,.379,1);
  p.box(ink,t*.749,.683,-1.42,.209,.132,.651);
  p.box(ink,t*.767,.396,-.879,.214,.083,.381);
  p.box(steel,t*.804,.407,-.881,.177,.032,.328,1);
 }
 // Twin rectangular lamps, separate indicator pods and inset dark grille.
 p.box(blue,0,.624,-2.041,1.71,.319,.385,1,.066);
 p.box(ink,0,.455,-2.118,1.799,.241,.346,0,.071);
 p.box(0x404951,0,.534,-2.247,1.719,.043,.117);
 p.box(black,0,.756,-2.235,.861,.329,.041,0,.02);
 for(let j=0;j<4;j++)p.box(steel,0,.643+j*.065,-2.263,.79,.017,.027,1);
 p.box(silver,0,.92,-2.259,.842,.03,.036,1);
 p.box(ink,0,.766,-2.279,.177,.147,.036,1,.018);
 for(const t of sides){
  p.bar(ivory,[0,.808,-2.3],[t*.058,.755,-2.3],.022,1);
  p.box(ink,t*.606,.78,-2.219,.374,.243,.092,0,.035);
  p.box(silver,t*.602,.787,-2.264,.306,.19,.037,1,.018);
  p.box(0xffedc8,t*.604,.79,-2.286,.269,.135,.016,3);
  p.box(0xb65514,t*.789,.782,-2.179,.118,.196,.162,0,.022);
  p.box(amber,t*.789,.784,-2.243,.101,.172,.043,3,.015);
  for(const h of [.736,.809])p.box(0xffc44a,t*.789,h,-2.267,.087,.011,.005,3);
  for(const h of [-1,1])p.box(0xf2ca88,t*.604,.79+h*.042,-2.296,.264,.007,.004);
  p.box(silver,t*.601,.948,-2.24,.334,.019,.038,1);
  p.box(0xffbc4d,t*.795,.472,-2.285,.123,.046,.014,3);
  p.box(0x080f19,t*.44,.44,-2.289,.318,.095,.011);
 }
}

function bed(p:Press){
 // Twin rails and a separate fuel tank behind the cab.
 p.box(ink,0,.513,.35,1.23,.334,3.68);
 p.box(0x374054,.733,.51,.094,.237,.346,.82,0,.061);
 p.box(0x313847,-.714,.516,.023,.253,.292,.581);
 for(const z of [-.199,.357])p.box(ink,.746,.518,z,.245,.364,.045);
 p.box(0x202731,0,.35,1.87,1.19,.133,.551);
 p.box(deep,0,.76,.86,1.784,.187,2.78,1);
 p.box(0x395670,0,.844,.854,1.724,.038,2.68);
 // Window guard with clipped top corners and projecting ears for the lashings.
 p.box(blue,0,1.09,-.501,1.773,.528,.071,1);
 for(const t of sides){
  p.box(blue,t*.854,1.491,-.5,.071,1.325,.079,1);
  p.bar(lip,[t*.847,1.92,-.5],[t*.668,2.157,-.5],.056,1);
  for(const x of [.251,.541])p.box(blue,t*x,1.704,-.5,.036,.746,.052,1);
  p.box(ink,t*.817,2.157,-.5,.106,.063,.092);
 }
 p.box(blue,0,2.113,-.5,1.711,.071,.073,1);
 p.box(lip,0,1.41,-.5,1.679,.059,.072,1);
 for(const t of sides){
  // Three stamped recesses on each hinged side.
  p.box(0x0a4fac,t*.847,1.092,.866,.082,.523,2.677,1);
  for(const y of [.867,1.311])p.box(blue,t*.883,y,.88,.068,.09,2.679,1);
  for(let j=0;j<3;j++){
   const z=-.012+j*.89;
   p.box(blue,t*.888,1.084,z,.038,.268,.773,1);
   p.box(lip,t*.91,1.172,z,.009,.016,.716,1);
   p.box(deep,t*.909,1.136,z,.013,.041,.71,1);
   p.box(0xf5b732,t*.91,1.036,z,.009,.021,.773);
   p.box(ivory,t*.91,.999,z,.009,.029,.773);
   p.box(steel,t*.912,.83,z,.033,.049,.153,1);
   p.box(black,t*.898,.748,z,.056,.122,.085);
   p.box(silver,t*.923,.737,z,.026,.033,.112,1);
  }
  for(let j=0;j<4;j++)p.box(blue,t*.891,1.083,-.444+j*.882,.063,.52,.061,1);
  p.box(lip,t*.876,1.355,.87,.11,.027,2.757,1);
  for(const z of [-.36,2.12]){
   p.box(deep,t*.917,1.18,z,.023,.272,.071);
   p.box(silver,t*.934,1.19,z,.023,.195,.049,1);
   p.box(steel,t*.937,1.253,z,.034,.051,.094,1);
   p.box(amber,t*.902,.764,z,.045,.061,.151,3);
  }
  p.box(black,t*.761,.48,2.048,.291,.407,.059);
  p.box(0xb42721,t*.756,.28,2.066,.342,.335,.043);
  p.box(0xe8decc,t*.756,.183,2.091,.235,.019,.012);
  p.box(0xe8decc,t*.756,.221,2.091,.235,.009,.012);
 }
 p.box(deep,0,1.082,2.214,1.836,.531,.099,1);
 p.box(blue,0,1.09,2.263,1.776,.481,.049,1);
 p.box(lip,0,1.35,2.219,1.847,.042,.127,1);
 p.box(0x3683d2,0,.905,2.285,1.698,.037,.019,1);
 p.box(ink,0,.659,2.168,1.807,.244,.154);
 p.box(black,0,.481,2.167,1.749,.109,.196,0,.029);
 p.box(steel,0,.507,2.264,1.62,.027,.02,1);
 p.box(0x0b101c,0,.654,2.242,.558,.206,.077);
 for(const t of sides){
  for(const x of [.419,.755]){
   p.box(steel,t*x,.869,2.285,.11,.131,.034,1);
   p.box(silver,t*x,.83,2.301,.175,.044,.031,1);
   p.box(ink,t*x,.903,2.306,.031,.02,.009);
  }
  p.box(steel,t*.825,1.211,2.283,.063,.17,.059,1);
  p.box(silver,t*.821,1.247,2.316,.139,.048,.025,1);
  p.box(0xffedc6,t*.724,1.063,2.293,.125,.139,.011);
  for(let j=-1;j<=1;j++)p.box(red,t*.724+j*.035,1.064,2.302,.019,.128,.01,0,0,[0,0,-t*.28]);
  p.box(ink,t*.632,.668,2.24,.477,.218,.096,0,.029);
  p.box(0x850d15,t*.623,.667,2.286,.423,.165,.029);
  p.box(red,t*.602,.667,2.303,.191,.139,.013,3);
  p.box(0xff8870,t*.602,.704,2.312,.169,.011,.007,3);
  p.box(amber,t*.773,.667,2.303,.123,.139,.014,3);
  p.box(0xf1ebdf,t*.454,.668,2.303,.067,.129,.013,1);
 }
}

export function shell(){
 const p=new Press(),panes=new Press();
 cab(p,panes);interior(p);bed(p);
 for(const z of [front,rear]){
  p.box(ink,0,.352,z,1.492,.104,.125);
  for(const t of sides){
   for(let j=0;j<12;j++){
    const at=(i:number,r:number):XYZ=>[t*.768,.32+r*Math.sin(i*pi/12),z+r*Math.cos(i*pi/12)];
    const a=at(j,.382),b=at(j+1,.382);
    p.bar(black,a,b,.315,0,.046);
    const band=(i:number,r:number):XYZ=>[t*.922,at(i,r)[1],at(i,r)[2]];
    p.face(z===front?blue:0x414c5b,[band(j,.356),band(j+1,.356),band(j+1,.431),band(j,.431)],[t,0,0],1);
   }
  }
 }
 return {body:p.finish(),windows:panes.finish()};
}

function interior(p:Press){
 const sphere=new T.SphereGeometry(1,10,7);
 const oval=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>
  p.add(sphere,c,0,[x,y,z],[w,h,d]);
 const denim=0x346793,skin=0xc38a62;
 p.box(ink,0,1.076,-1.385,1.628,.186,1.407);
 p.box(black,0,1.227,-1.982,1.523,.147,.385);
 p.box(ink,0,1.935,-1.324,1.596,.043,1.203);
 p.box(0x3c5461,0,1.542,-.697,1.539,.775,.089);
 p.box(glass,0,1.636,-.756,1.297,.527,.042,2);
 for(const t of sides){
  p.box(0x2e3949,t*.429,1.298,-.989,.57,.508,.151,0,.069);
  p.box(black,t*.429,1.616,-.958,.304,.238,.172,0,.072);
  p.box(black,t*.768,1.17,-1.414,.116,.157,1.258);
 }
 const x=-.412;
 oval(denim,x,1.308,-1.202,.263,.24,.185);
 oval(skin,x,1.505,-1.248,.083,.119,.085);
 oval(skin,x,1.648,-1.262,.128,.164,.14);
 oval(ink,x,1.693,-1.23,.135,.131,.131);
 oval(skin,x,1.62,-1.399,.025,.028,.031);
 p.bar(0x653d39,[x-.033,1.563,-1.386],[x+.033,1.564,-1.386],.009);
 oval(0x153859,x,1.754,-1.267,.149,.092,.152);
 oval(0x2f5775,x,1.723,-1.391,.144,.016,.116);
 p.box(ink,x,1.664,-1.396,.204,.02,.012);
 p.add(new T.TorusGeometry(.172,.017,6,18),black,0,[x,1.292,-1.719],[1,1,1],[-.695,0,0]);
 for(const t of sides){
  oval(skin,x+t*.125,1.632,-1.255,.027,.042,.022);
  oval(ink,x+t*.061,1.659,-1.388,.056,.038,.021);
  p.box(ink,x+t*.115,1.672,-1.322,.015,.018,.132);
  oval(denim,x+t*.214,1.367,-1.315,.099,.095,.174);
  const hand:XYZ=[x+t*.158,1.347,-1.754];
  p.bar(skin,[x+t*.216,1.312,-1.404],hand,.074);
  oval(skin,...hand,.052,.05,.053);
 }
 p.bar(black,[x-.217,1.469,-1.366],[x+.124,1.158,-1.413],.042);
 p.box(ink,0,1.841,-1.878,.255,.067,.046,0,.02);
 p.box(black,0,1.911,-1.875,.023,.097,.021);
 // Red cord and a small diamond-shaped charm below the rear view mirror.
 p.box(red,0,1.748,-1.877,.008,.161,.008);
 p.box(amber,0,1.678,-1.878,.041,.041,.011,0,0,[0,0,pi/4]);
 p.box(red,0,1.621,-1.876,.016,.059,.018);
}
