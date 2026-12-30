import {CylinderGeometry,Group,MathUtils,Mesh,MeshLambertMaterial,Quaternion,type Scene} from 'three';
import {riderJacket,riderShirt} from './scooter-rider';
import {origin} from './town-road';
import {plan,practicePoint} from './practice-road';
import {model} from './world';
import {curtain,getUp,lookBack,runAt,winded,type UncleChase} from './uncle-chase';

const {sin,cos,PI,abs}=Math;
const {lerp,smoothstep:step}=MathUtils;
const tan=0xc68961,navy=0x223852,jeans=0x324863,black=0x292332,cream=0xfff2da,grey=0x8e8581;
function joint(parent:Group,x:number,y:number,z:number){
 const g=new Group();parent.add(g);g.position.set(x,y,z);return g;
}

// The folded torso on the scooter becomes the runner's jacket. Only one
// suit of articulated parts is needed, even after a dozen restarts.
export function uncleRig(scene:Scene,paint:number){
 const root=new Group(),hips=joint(root,0,0,0),chest=joint(hips,0,0,0);
 root.name='小滿騎士';root.visible=false;scene.add(root);
 const {geometry,shirt}=riderJacket(paint);
 const coat=new Mesh(geometry,new MeshLambertMaterial({vertexColors:true}));
 const trim=new MeshLambertMaterial({color:shirt});
 const band=new CylinderGeometry(.5,.5,1,12);
 function stripe(parent:Group,y:number,w:number,h:number){
  const part=new Mesh(band,trim);
  part.scale.set(w,h,w);part.position.y=y;parent.add(part);
 }
 let uniform=shirt;
 function dress(paint:number){
  if(uniform===riderShirt(paint))return;
  const next=riderJacket(paint);
  coat.geometry.dispose();coat.geometry=next.geometry;
  uniform=next.shirt;trim.color.setHex(uniform);
 }
 coat.rotation.x=.31;coat.position.set(0,-.858,-.391);
 chest.add(coat);
 const neck=joint(chest,0,.575,-.025),hat=joint(neck,0,.185,0),jaw=joint(neck,0,.031,-.165);
 neck.add(model(k=>{
  k.orb(tan,0,.07,0,.36,.374,.353);
  k.orb(tan,0,-.022,-.022,.32,.25,.311);
  k.orb(tan,0,-.091,0,.17,.25,.17);
  k.orb(0xd98860,0,.044,-.184,.092,.078,.08);
  k.orb(grey,0,.094,.066,.384,.32,.28);
  for(const d of [-1,1]){
   k.orb(tan,d*.173,.04,0,.071,.097,.061);
   k.orb(cream,d*.073,.078,-.153,.107,.072,.037);
   k.orb(black,d*.061,.077,-.175,.042,.057,.019);
   k.box(black,d*.078,.125,-.16,.134,.032,.039,0,0,d*.36);
   k.box(0x583937,d*.042,.014,-.197,.108,.028,.031,0,0,-d*.18);
   k.box(grey,d*.153,.105,-.075,.041,.127,.074);
   k.orb(0xd46242,d*.127,.022,-.127,.069,.036,.02);
  }
 }));
 jaw.add(model(k=>{
  k.orb(0x411f28,0,-.072,0,.156,.132,.039);
  k.box(cream,0,-.036,-.02,.119,.03,.014);
  k.orb(0xec6758,0,-.109,-.011,.093,.041,.029);
 }));
 stripe(hat,-.019,.469,.023);
 hat.add(model(k=>{
  k.orb(cream,0,.064,0,.467,.33,.461);
  k.pole(navy,0,.007,0,.471,.048,.47);
  k.orb(black,0,-.006,-.18,.398,.041,.295);
  for(const d of [-1,1]){
   k.orb(cream,d*.192,-.056,.04,.078,.17,.204);
   k.orb(navy,d*.221,-.061,.04,.029,.096,.128);
   k.beam(black,k.at(d*.21,-.078,.036),k.at(d*.147,-.261,-.058),.023);
  }
 }));
 const legs=[-1,1].map(d=>{
  const thigh=joint(hips,.105*d,0,0),shin=joint(thigh,0,-.425,0),shoe=joint(shin,0,-.401,0);
  thigh.add(model(k=>{
   k.orb(jeans,0,-.174,0,.202,.514,.214);
   k.pole(jeans,0,-.27,0,.169,.31,.178);
  }));
  shin.add(model(k=>{
   k.orb(jeans,0,-.122,0,.163,.427,.178);
   k.pole(jeans,0,-.31,.002,.139,.173,.146);
   k.pole(navy,0,-.375,0,.147,.046,.159);
  }));
  shoe.add(model(k=>{
   k.orb(black,0,-.03,-.056,.173,.164,.302);
   k.box(cream,0,-.088,-.054,.167,.044,.293);
  }));
  return {thigh,shin,shoe,d};
 });
 const arms=[-1,1].map(d=>{
  const upper=joint(chest,d*.196,.406,0),elbow=joint(upper,0,-.315,0);
  stripe(upper,-.206,.16,.115);
  upper.add(model(k=>{
   k.orb(navy,0,-.089,0,.178,.337,.183);
   k.pole(cream,0,-.262,0,.163,.023,.164);
   k.orb(tan,0,-.293,0,.132,.151,.133);
  }));
  elbow.add(model(k=>{
   k.orb(tan,0,-.135,0,.123,.39,.134);
   k.orb(tan,0,-.334,-.005,.148,.191,.159);
   k.orb(tan,-d*.045,-.299,-.064,.082,.1,.085);
  }));
  const finger=joint(elbow,0,-.36,-.043);
  finger.add(model(k=>k.orb(tan,0,-.103,0,.054,.231,.055)));
  return {upper,elbow,finger,d};
 });
 const shade=model(k=>k.orb(0x3d4144,0,0,0,.7,.014,.47));
 scene.add(shade);shade.visible=false;
 const prone=new Quaternion();
 function pose(c:UncleChase){
  root.visible=shade.visible=c.walk;
  if(!c.walk)return;
  dress(c.rider!.paint);
  const t=c.age,pace=c.stride*PI*2,up=step(t,getUp,getUp+.48),launch=step(t,runAt-.28,runAt+.15);
  const tired=step(t,winded-.57,winded+.24),back=step(t,lookBack,lookBack+.71);
  const leave=step(t,curtain,curtain+.62),rest=tired*(1-leave);
  const atWindow=step(t,runAt,runAt+.55)*(1-tired)*(1-step(c.gap,-1,1));
  const sprint=step(abs(c.speed),.65,6)*launch*(1-.5*leave);
  const pulse=(at:number,d=.46)=>sin(PI*MathUtils.clamp((t-at)/d,0,1));
  const stomp=pulse(5.33)+pulse(8.07)+pulse(11.79)+pulse(18.44);
  const pump=pulse(5.12,.82)+pulse(8.03,.74)+pulse(11.77,.64)+pulse(18.31,1.14);
  const hop=stomp*.17,beat=sin(pace),pant=sin(t*8.3);
  const jab=sin(t*9.6)*atWindow;
  const check=pulse(2.21,.49),bow=rest*(1.0+.067*pant-.22*back);
  const road=-origin.h-plan(c.s).angle;
  practicePoint(c.s,c.x,root.position);
  shade.position.copy(root.position);shade.position.y+=.065;
  root.position.y+=.05;
  root.rotation.y=road;
  // Blend from the final flyingRider attitude, through a crouch, then
  // spring up and take stock before the first stomping stride.
  const sign=c.fall!.side;
  hips.position.y=lerp(.33,.918,up)-.19*pulse(getUp+.12,.37)+.026*check
   +hop+sprint*(.107*abs(beat)-.054)-.067*rest;
  hips.rotation.set(0,-c.turn*(1-.6*sprint)-back*(1-leave)*.67,0,'YXZ');
  if(up<1){
   prone.setFromAxisAngle(root.up,0);
   hips.rotation.set(-1.85,-sign*1.07,-1.45*sign,'YXZ');
   hips.quaternion.slerp(prone,up);
  }
  chest.rotation.set(-.08-.29*sprint-.51*check-bow-.08*jab,-.15*beat*sprint-.33*back*(1-leave),beat*.095*sprint+.079*stomp);
  neck.rotation.set(.18*sprint-.36*check+.17*bow+.075*stomp,
   .77*check-.73*back*(1-leave)-c.turn*.57*sprint,-.08+.09*beat*sprint,'YXZ');
  hat.rotation.set(.08+.077*cos(2*pace)*sprint,.15,-.27+.11*beat*sprint+.22*check+.17*stomp);
  jaw.scale.y=(t>2.61&&t<13.42||t>18.2&&t<20.7)?.64+.54*abs(sin(21*t)):rest?.63+.21*pant:.19;
  for(const {thigh,shin,shoe,d} of legs){
   const kick=d*beat*sprint,knee=Math.max(0,-d*cos(pace))*sprint;
   const fold=.17+rest*.27+.69*pulse(getUp+.07,.51);
   thigh.rotation.set(fold+.87*kick+.44*knee,0,d*(.135+.16*rest));
   shin.rotation.x=-2*fold-1.23*knee;
   shoe.rotation.x=fold-.4*kick+.44*knee;
  }
  for(const {upper,elbow,finger,d} of arms){
   const point=d===1,gesture=launch*(1-tired);
   const swing=-d*beat*sprint;
   const lift=point?1.51+.22*stomp-.21*pump+.18*jab:.22+.98*swing+1.36*pump-.26*jab;
   const bend=point?.42+.92*pump:1.18+.21*swing+.53*pump;
   upper.rotation.set(lerp(.32+.69*check,lift,gesture)+.19*rest,
    point?-c.turn*.47*sprint:0,d*(.21+.22*pump+.19*check+.42*(1-up)),'YXZ');
   elbow.rotation.x=lerp(.58+1.36*check,bend,gesture)+.07*rest;
   finger.visible=point&&gesture>.55&&pump<.59;
  }
 }
 return {pose,hide(){root.visible=shade.visible=false;}};
}
