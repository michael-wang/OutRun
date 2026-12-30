import * as T from 'three';
import {Press,ink,ivory,type XYZ} from './haiching-body';

// Sections follow the spine from the saddle toward the bars. Each colour
// applies to the cloth below that section. A shallow back keeps the jacket
// clear of the pillion seat, even viewed almost directly from behind.
type Section=[y:number,z:number,width:number,depth:number,colour:number];
function panels(p:Press,rows:Section[],sides=12,finish=0){
 const around=(i:number,[y,z,w,d]:Section):XYZ=>{
  const a=i*Math.PI*2/sides;
  return [Math.sin(a)*w,y,z+Math.cos(a)*d];
 };
 for(let n=1;n<rows.length;n++)for(let i=0;i<sides;i++){
  const a=rows[n-1],b=rows[n],theta=(i+.5)*Math.PI*2/sides;
  p.face(b[4],[around(i,a),around(i+1,a),around(i+1,b),around(i,b)],
   [Math.sin(theta),0,Math.cos(theta)],finish);
 }
}

const round=new T.SphereGeometry(1,8,6);
const navy=0x233951,denim=0x304963,skin=0xc68961,trim=0xfff0c7;
const shirts=[0xffb524,0x579db3,0xcf5645,0x269583,0xf3d29a];
function riderShape(shirt:number,torsoOnly:boolean|'jacket'){
 const p=new Press();
 const ball=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>
  p.add(round,c,0,[x,y,z],[w,h,d]);
 ball(denim,0,.937,.118,.196,.095,.162);
 panels(p,[
  [.97,.105,.186,.153,navy],[1.016,.097,.187,.152,navy],
  [1.029,.092,.194,.161,shirt],[1.053,.087,.176,.132,shirt],
  [1.09,.067,.165,.126,shirt],[1.246,.006,.198,.126,shirt],
  [1.302,-.011,.218,.132,shirt],[1.324,-.016,.222,.133,trim],
  [1.38,-.032,.221,.128,navy],[1.419,-.047,.164,.104,navy],
  [1.445,-.059,.101,.088,navy],[1.476,-.062,.105,.09,shirt],
  [1.484,-.065,.078,.078,navy]
 ]);
 if(torsoOnly==='jacket')return p.finish();
 // Neck, ear pads, open-face helmet with a contrasting lower gasket and peak.
 ball(skin,0,1.496,-.079,.079,.096,.076);
 ball(0x30252a,0,1.577,-.102,.132,.145,.134);
 ball(skin,0,1.569,-.17,.115,.124,.111);
 panels(p,[
  [1.534,-.112,.134,.146,ink],[1.553,-.115,.154,.16,ink],
  [1.581,-.118,.165,.17,ivory],[1.602,-.119,.167,.174,shirt],
  [1.622,-.121,.168,.176,navy],[1.673,-.126,.162,.17,ivory],
  [1.738,-.13,.133,.144,ivory],[1.786,-.131,.079,.091,ivory],
  [1.803,-.132,.001,.001,ivory]
 ],16,1);
 ball(0x263747,0,1.611,-.241,.145,.069,.068);
 ball(ink,0,1.681,-.258,.15,.019,.102);
 p.box(ink,0,1.647,.053,.065,.028,.006);
 p.box(ivory,0,1.646,.057,.044,.01,.004);
 for(const side of [-1,1]){
  ball(ink,side*.131,1.558,-.129,.028,.065,.06);
  if(torsoOnly)continue;
  const shoulder:XYZ=[side*.193,1.333,-.036],elbow:XYZ=[side*.273,1.099,-.166];
  const grip:XYZ=[side*.287,.966,-.479];
  function tube(c:number,a:XYZ,b:XYZ,r:number,end:number){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a));
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
   const e=new T.Euler().setFromQuaternion(q,'YXZ');
   p.add(new T.CylinderGeometry(end,r,v.length(),9),c,0,
    [a[0]+v.x/2,a[1]+v.y/2,a[2]+v.z/2],[1,1,1],[e.x,e.y,e.z]);
  }
  // Bent elbows, short riding gloves curled around the grips.
  ball(navy,...shoulder,.083,.079,.087);
  tube(navy,shoulder,elbow,.083,.057);
  ball(navy,...elbow,.057,.06,.062);
  tube(skin,elbow,grip,.05,.034);
  ball(ink,...grip,.05,.052,.063);
  const hip:XYZ=[side*.122,.943,.112],knee:XYZ=[side*.202,.766,-.249];
  const ankle:XYZ=[side*.151,.477,-.104];
  tube(denim,hip,knee,.097,.078);
  ball(denim,...knee,.079,.079,.084);
  tube(denim,knee,ankle,.078,.054);
  ball(ink,side*.151,.438,-.164,.072,.061,.137);
  p.box(0xc7c5b6,side*.151,.397,-.164,.126,.022,.222);
 }
 return p.finish();
}

export const riderShirt=(paint:number)=>shirts[paint%shirts.length];
export function riderJacket(paint:number){
 const shirt=riderShirt(paint);
 return {shirt,geometry:riderShape(shirt,'jacket')};
}

function rainJacket(colour:number){
 const p=new Press();
 panels(p,[
  [.87,.094,.317,.277,colour],[.915,.092,.306,.259,colour],
  [.941,.092,.301,.249,ivory],[1.21,.013,.26,.18,colour],
  [1.297,-.009,.28,.164,colour],[1.337,-.018,.284,.159,ivory],
  [1.389,-.034,.269,.154,colour],[1.472,-.065,.113,.103,colour]
 ]);
 return p.finish();
}

// Reuse all cuts of the same fabric within this scene. The flight rig
// supplies its own animated limbs, but retains the same jacket and helmet.
export function scooterWardrobe(mesh:(g:T.BufferGeometry)=>T.Mesh){
 const shapes=new Map<string,T.BufferGeometry>();
 function wear(key:string,build:()=>T.BufferGeometry){
  if(!shapes.has(key))shapes.set(key,build());
  return mesh(shapes.get(key)!);
 }
 function rider(paint:number,torsoOnly=false){
  const colour=riderShirt(paint);
  return wear(colour+'-'+torsoOnly,()=>riderShape(colour,torsoOnly));
 }
 function cape(at:number){
  const colour=at%2?0x78c5bd:0xffc32f;
  return wear('rain-'+colour,()=>rainJacket(colour));
 }
 return {rider,cape};
}
