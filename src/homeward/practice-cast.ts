import * as T from 'three';
import {elbowAt,playerScale,type FieldPose} from './practice-catch';
import {chestnut,ponytail,ponytailPlayer} from './practice-ponytail';
import {bats,uniform} from './practice-kit';

const {sin,cos,max,sqrt,PI}=Math;
const ink=0x192b38,navy=0x163b50,cream=0xfff6d6,orange=0xff7b25,teal=0x087e7a;
const skins=[0xffb97d,0xe59d6a,0xffc48c,0xd58b62,0xffb07a,0xf3a668,0xe89b65,0xffbf87];
const hair=[0x312331,0x452929,0x5d3423,0x262333];
const up=new T.Vector3(0,1,0);
type Batch=T.InstancedMesh<T.BufferGeometry,T.Material>;
type Action={
 scale?:number; stride?:number; gait?:number; crouch?:number; lean?:number; turn?:number;
 salute?:number; call?:number; wave?:number; reach?:number; pack?:boolean; field?:FieldPose; glove?:boolean;
 shirt?:number; pants?:number; bag?:boolean; sweep?:number; apron?:boolean;
};

// All figures share two solid batches and one soft contact pass. Each frame
// writes just the occupied prefix. No skeletons or render objects per resident.
export function cast(scene:T.Scene){
 const cloth=new T.MeshLambertMaterial();
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
 const ctx=canvas.getContext('2d')!,g=ctx.createRadialGradient(32,32,0,32,32,32);
 g.addColorStop(0,'#1e1012a8');g.addColorStop(.5,'#23192868');g.addColorStop(1,'#21192700');
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 const boxes=new T.InstancedMesh(new T.BoxGeometry(),cloth,480);
 const rounds=new T.InstancedMesh(new T.SphereGeometry(.5,10,7),cloth,960);
 const distantRounds=new T.InstancedMesh(new T.IcosahedronGeometry(.557,0),cloth,768);
 const shades=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),128);
 const batches=[boxes,rounds,distantRounds,shades];
 let far=false;
 for(const mesh of batches){
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;
  mesh.count=0;scene.add(mesh);
 }
 function begin(){far=false;for(const m of batches)m.count=0;}
 function end(){
  for(const m of batches){
   m.visible=!!m.count;if(!m.visible)continue;
   for(const a of [m.instanceMatrix,m.instanceColor])if(a){
    a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;
   }
  }
 }
 const q=new T.Quaternion(),euler=new T.Euler(),p=new T.Vector3(),size=new T.Vector3(),axis=new T.Vector3();
 const local=new T.Matrix4(),root=new T.Matrix4(),out=new T.Matrix4(),base=new T.Matrix4(),body=new T.Matrix4(),face=new T.Matrix4();
 const color=new T.Color(),colors=new Map<number,T.Color>();
 let parent=base;
 function place(at:T.Vector3,h:number){root.makeRotationY(-h).setPosition(at);}
 function pose(x:number,y:number,z:number,yaw:number,scale=1){
  local.makeRotationY(yaw).scale(size.setScalar(scale)).setPosition(x,y,z);
  parent=base.multiplyMatrices(root,local);
 }
 function put(m:Batch,c:number,x:number,y:number,z:number,w:number,h:number,d:number){
  if(far&&m===rounds)m=distantRounds;
  const i=m.count++;
  if(i>=m.instanceMatrix.count)throw Error('R1 figure batch overflow');
  local.compose(p.set(x,y,z),q,size.set(w,h,d));
  m.setMatrixAt(i,out.multiplyMatrices(parent,local));
  if(m===shades)return;
  let tint=colors.get(c);
  if(!tint){tint=color.set(c).clone();colors.set(c,tint);}
  m.setColorAt(i,tint);
 }
 function box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt=0,roll=0){
  q.setFromEuler(euler.set(tilt,0,roll));put(boxes,c,x,y,z,w,h,d);
 }
 function oval(c:number,x:number,y:number,z:number,w:number,h:number,d=w,tilt=0,roll=0){
  q.setFromEuler(euler.set(tilt,0,roll));put(rounds,c,x,y,z,w,h,d);
 }
 function limb(c:number,x:number,y:number,z:number,u:number,v:number,w:number,diam:number){
  axis.set(u-x,v-y,w-z);const length=axis.length();
  q.setFromUnitVectors(up,axis.normalize());
  put(rounds,c,(u+x)/2,(v+y)/2,(w+z)/2,diam,length+diam*.62,diam);
 }
 function shade(x:number,z:number,w:number,d:number,y=.016){
  q.identity();put(shades,0,x,y,z,w,1,d);
 }
 function backpack(id:number){
  const color=[0xc46832,0x27557b,0x9b3f27,0xcf9232][id%4];
  oval(color,0,.226,-.181,.399,.47,.247);
  box(color,0,.186,-.263,.281,.236,.105);
  box(cream,0,.257,-.321,.18,.055,.014);
  // Barrel down in a side sleeve, taped handle above the shoulder.
  // Mirror the entire pocket, including the rim and grip tape.
  const [slope,top]=bats[id],side=Math.sign(slope),roll=-Math.atan(slope);
  // Sit just behind the elbow at full backswing.
  const z=-.268,x=(y:number)=>side*.184+(y-.116)*slope;
  const tape=[navy,orange,teal,0x9f3035][id%4];
  limb(0xe5a355,x(.116),.116,z,x(.485),.485,z,.091);
  limb(0xffda8b,x(.409),.409,z,x(top-.16),top-.16,z,.066);
  limb(tape,x(top-.218),top-.218,z,x(top-.006),top-.006,z,.05);
  for(const y of [top-.168,top-.056])oval(cream,x(y),y,z,.055,.022,.055,0,roll);
  oval(0xffca73,x(top),top,z,.086,.044,.086,0,roll);
  oval(color,x(.159),.159,z,.151,.242,.152,0,roll);
  oval(ink,x(.321),.321,z,.14,.058,.132,0,roll);
  return color;
 }
 // Local +Z is the direction of travel. A stance foot stays flat while
 // the opposite heel lifts. The knee follows the ankle by two-link IK.
 function person(id:number,x:number,y:number,z:number,yaw:number,clock:number,a:Action={}){
  const child=a.shirt===undefined,shirt=a.shirt??uniform.jersey,cap=child?uniform.cap:shirt;
  const girl=child&&id===ponytailPlayer;
  const skin=skins[id%8],pants=a.pants??(child?uniform.trim:navy),locks=girl?chestnut:hair[id%4];
  const stride=a.stride??0,gait=a.gait??0,low=a.crouch??0,lean=a.lean??0;
  const height=a.scale??(child?playerScale(id):1.19);
  const dip=.012*sin(clock*3+id)+.041*stride*cos(gait*2)-.196*low;
  const field=a.field,shift=field?.shift??0,hips=field?.hips??.607+dip;
  pose(x,y,z,yaw,height);
  shade(-.16,.023,1.49,1.041,.027);
  for(const side of [-1,1]){
   const step=gait+(side===1?0:PI),rise=max(0,sin(step));
   const ankleX=side*(.103+.042*low);
   const ankleZ=field?(side>0?field.left:field.right):-cos(step)*stride*.259+side*low*.096;
   const ankleY=.09+(field?(side>0?field.lift:field.heel):rise*stride*(.132-.062*cos(step)));
   const toe=field?(side<0?field.heel*4:0):rise*.37;
   const h=hips-ankleY,reach=ankleZ-shift,r=sqrt(h*h+reach*reach);
   const flex=sqrt(max(.002,.29*.29-.25*r*r));
   const kneeZ=(shift+ankleZ)/2+flex*h/r,kneeY=(hips+ankleY)/2+flex*reach/r;
   if(child)shade(ankleX,ankleZ,.32,.4);
   limb(pants,side*.098,hips,shift+.003,ankleX,kneeY,kneeZ,.169);
   limb(child?uniform.jersey:pants,ankleX,kneeY,kneeZ,ankleX,ankleY,ankleZ,.121);
   if(child)limb(uniform.trim,ankleX,kneeY*.76+ankleY*.24,kneeZ*.76+ankleZ*.24,ankleX,kneeY*.72+ankleY*.28,kneeZ*.72+ankleZ*.28,.126);
   oval(child?uniform.cap:ink,ankleX,ankleY-.006,ankleZ+.046,.169,.137,.265,toe);
   if(child)oval(cream,ankleX,ankleY-.042,ankleZ+.057,.174,.071,.277,toe);
  }
  if(field)local.makeRotationFromEuler(euler.set(field.lean,field.turn,0,'XYZ')).setPosition(0,hips,shift);
  else local.makeRotationX(lean+stride*.141+low*.285).setPosition(0,hips,0);
  parent=body.multiplyMatrices(base,local);
  oval(shirt,0,.208,0,.417,.537,.313);
  oval(shirt,0,.331,0,.449,.278,.294);
  oval(skin,0,.451,0,.135,.173,.135);
  if(child){
   oval(navy,0,.05,0,.397,.093,.314);
   box(orange,0,.051,.165,.083,.043,.022);
   box(uniform.trim,0,.268,.154,.019,.307,.012);
   oval(orange,.086,.296,.151,.102,.104,.024);
   oval(cream,.086,.296,.165,.068,.071,.017);
   for(const s of [-1,1])limb(uniform.trim,0,.327,.135,s*.097,.43,.09,.027);
   if(a.pack!==false){
    const pack=backpack(id);
    for(const s of [-1,1])limb(pack,s*.15,.404,.061,s*.143,.166,.11,.04);
   }
  }else if(a.apron){
   box(cream,0,.126,.153,.324,.524,.042);
   box(orange,0,.092,.181,.207,.123,.024);
  }
  local.makeRotationFromEuler(euler.set(-lean*.55-.065+low*.12,a.turn??0,.034*sin(id+clock*2),'YXZ')).setPosition(0,.598,.029);
  if(field){
   // Keep eyes on the partner as the throwing shoulder rotates through.
   p.set(0,.598,.029).applyMatrix4(body);
   local.makeRotationX(-.071);
   parent=face.multiplyMatrices(base,local).setPosition(p);
  }else parent=face.multiplyMatrices(body,local);
  oval(skin,0,0,0,.351,.365,.354);
  oval(locks,0,.008,-.062,.372,.36,.302);
  if(!far)for(const s of [-1,1]){
   oval(skin,.167*s,-.014,0,.064,.098,.075);
   oval(ink,.068*s,-.005,.162,.029,(clock+id*.47)%3.7<.11?.008:.053,.019);
   if(child)oval(0xf18a60,s*.104,-.047,.143,.068,.034,.021);
  }
  if(!far){
   const open=a.call??0;
   oval(0x842f2a,0,-.077,.16,.066+.025*open,child?.03+.055*open:.016,.019);
  }
  if(child||id%3===0){
   oval(cap,0,.133,0,.411,.261,.417);
   oval(cap,0,.075,.178,.38,.051,.284,-.071);
   oval(cream,0,.158,.188,.084,.089,.034);
   oval(orange,0,.158,.208,.048,.052,.018);
   oval(cream,0,.261,0,.055,.036);
   if(girl){
    // As she plants her feet, let the tail settle clear of the throwing arm.
    const settle=a.pack===false?1-stride:0;
    const sway=.014*sin(clock*3)+.075*stride*sin(gait-.84)+.205*settle-.088*(field?.turn??0);
    const lift=field ? field.lean*.24 : .069*low+stride*(.082+.058*sin(2*gait-.72));
    ponytail(oval,sway,lift);
   }else if(id%4===1)oval(locks,0,-.075,-.184,.122,.22,.137,.4);
  }else if(id%2)oval(locks,0,.104,-.153,.239,.241,.234);
  else oval(locks,0,.123,.014,.379,.192,.374);
  parent=body;
  for(const s of [-1,1]){
   const swing=s*stride*cos(gait),salute=s<0?a.salute??0:0,wave=s<0?a.wave??0:0;
   let sx=s*.171,sy=.367,sz=0;
   let ex=s*.25,ey=.148+.086*Math.abs(swing),ez=.01+.155*swing;
   let hx=s*.264,hy=-.029+.176*stride+.138*swing,hz=.081+.197*swing+.133*stride;
   const raise=salute+wave;
   if(raise){
    ex-=.185*raise;ey+=.259*raise;ez+=.071*raise;
    hx+=(.102*salute+(-.177+.103*sin(clock*14+id))*wave);
    hy+=.722*salute+.74*wave;hz+=.168*salute+.055*wave;
   }
   if(s>0&&a.reach){
    ey+=.146*a.reach;ez+=.213*a.reach;hy+=.46*a.reach;hz+=.419*a.reach;hx-=.18*a.reach;
   }
   if(field){
    // Render both arms in the same pelvis frame as the glove and ball.
    parent=base;
    const shoulder=p.set(sx,sy,sz).applyEuler(euler.set(field.lean,field.turn,0,'XYZ'));
    const hand=s<0?field.arm:field.glove;
    const elbow=elbowAt(shoulder,hand,s,s<0?field.elbow:0);
    sx=shoulder.x;sy=hips+shoulder.y;sz=shift+shoulder.z;
    ex=elbow.x;ey=hips+elbow.y;ez=shift+elbow.z;
    hx=hand.x;hy=hips+hand.y;hz=shift+hand.z;
   }
   if(a.sweep!==undefined){
    const dx=.38*sin(a.sweep);
    ex=s*.237;ey=.18;ez=.193;hx=.42*dx;hy=.218+.14*s;hz=.32;
    if(s===1){
     limb(0xa27246,-.07*dx,.57,.32,dx,-.54,.52,.035);
     box(0xe2b568,dx,-.544,.515,.33,.173,.116);
    }
   }
   limb(cap,sx,sy,sz,ex,ey,ez,.151);
   limb(skin,ex,ey,ez,hx,hy,hz,.099);
   if(child)oval(uniform.trim,ex,ey+.021,ez,.132,.056,.137);
   oval(skin,hx,hy,hz,.117,.136,.115);
   if(a.glove&&s===1){
    oval(0x87442b,hx,hy+.039,hz+.041,.235,.287,.167,0,-.38);
    oval(0xc97a37,hx,hy+.084,hz+.102,.181,.211,.105);
    for(let j=-1;j<=1;j++)oval(0x894023,hx+j*.07,hy+.151,hz+.079,.084,.145,.112,0,-.35);
   }
   if(a.bag&&s>0){
    limb(cream,hx,hy,hz,hx,hy-.192,hz-.068,.026);
    oval(0xf2753f,hx+.058,hy-.27,hz,.303,.365,.267);
   }
  }
  parent=base;
 }
 return {begin,end,distant(on:boolean){far=on;},place,pose,person,backpack,box,oval,limb,shade};
}
export type Cast=ReturnType<typeof cast>;
