import * as T from 'three';
import type {teamCoach} from './family-wagon';
import {fileGap,team} from './practice-trip';
import type {schoolDrive} from './town-drive';
import type {Drive} from './drive';
import {practicePoint,drop,plan} from './practice-road';
import {point,sample} from './route';
import {origin,stop} from './town-road';
import {cast} from './practice-cast';
import {boardPlayer,parkPlayer} from './practice-players';
import {fieldPose,toss} from './practice-catch';
import {streetLife} from './practice-life';
import {calling} from './team-cheers';

type Branch=ReturnType<typeof schoolDrive>;
const {smoothstep:s,lerp}=T.MathUtils;
const school=point(stop,0),park=practicePoint(drop,0);
const schoolH=sample(stop).h,parkH=origin.h+plan(drop).angle;
function frame(d:Drive,branch:Branch){
 const q=branch.streetCar;
 return q?{x:q.x,z:drop-q.t,angle:q.yaw-q.angle+d.m.rotation}:
  {x:d.m.lateral,z:stop-d.s,angle:sample(d.s).h-schoolH+d.m.heading+d.m.rotation};
}
export function ballTeam(scene:T.Scene,branch:Branch,bus:ReturnType<typeof teamCoach>){
 const figures=cast(scene),trip=branch.trip!;
 return (d:Drive)=>{
  const {phase,seconds:t}=trip.read(),c=trip.cues;
  const atSchool=phase==='pickup'||phase==='boarding';
  const atPark=phase==='unloading'||phase==='arrived';
  const slide=phase==='boarding'?s(t,.05,.67)*(1-s(t,c.board-.8,c.board-.17)):
   atPark?s(t,0,.6)*(1-s(t,c.lastStep+.76,c.lastStep+1.4)):0;
  const nod=atPark?s(t,c.line,c.salute+.62)-s(t,c.leave-.47,c.leave+.58):0;
  const chase=branch.residents?.chase;
  bus.show(trip,slide,nod,d.elapsed,!atPark&&chase?.mirror?chase.age:0);
  figures.begin();
  if(atSchool&&d.s>stop-200||atPark){
   const car=frame(d,branch);
   figures.place(atSchool?school:park,atSchool?schoolH:parkH);
   for(let i=0;i<team;i++){
    const a=atSchool?boardPlayer(i,t,c,car):parkPlayer(i,t,c,car);
    if(!a)continue;
    const id=atSchool?i:team-1-i;
    const handoff=t-c.gate-i*fileGap-1.31;
    const pack=!atPark||handoff<0;
    const call=a.salute?calling('salute',id,t-c.salute):0;
    figures.person(id,a.x,a.y,a.z,a.yaw,d.elapsed,{...a,glove:atPark,pack,call,
     field:atPark?fieldPose(i,t-c.practice):undefined});
    if(!pack){
     const place=s(handoff,0,.46);
     // Stagger adjacent pockets so opposing bat handles clear each other.
     const x=lerp(21.04,20.845+(id%4)*.47,place);
     const z=lerp(1.43,.28-(id>>2)*.42+(id%2 ? -.084 : .084),place);
     figures.pose(x,.78+1.05*place*(1-place)-.19*place,z,lerp(1.29,Math.PI,place));
     figures.backpack(id);
    }
    if(i<4&&atPark&&t>=c.practice){
     const ball=toss(i,t-c.practice);
     figures.pose(ball.x,0,ball.z,0);
     if(ball.air)figures.shade(0,0,.29,.24,.194);
     const d=ball.air?.153:.12;
     figures.oval(0xfffdf1,0,ball.y,0,d,d);
     figures.oval(0xd84929,0,ball.y+.003,.001,d+.002,.02,d+.002,ball.air?t*16:0);
    }
   }
  }
  if(branch.streetCar&&!atPark)streetLife(figures,branch.streetCar.t,d.elapsed);
  figures.end();
 };
}

// The driver retains the normal chase camera until the wheels stop.
// Frame the door, then take the driver's view of the line, follow the file
// under the gate, and pick up the catch from inside the backstop.
export function stopView(d:Drive,branch:Branch,eye:T.Vector3,aim:T.Vector3,aspect:number){
 const trip=branch.trip!;
 if(!trip.dwelling()&&!trip.finished)return;
 const {phase,seconds:t}=trip.read(),c=trip.cues,car=frame(d,branch);
 const narrow=1-s(aspect,.68,1.65);
 const boarding=phase==='boarding';
 if(!boarding&&phase!=='unloading'&&phase!=='arrived')return;
 const h=boarding?schoolH:parkH,base=boarding?school:park;
 function shot(x:number,y:number,z:number,u:number,v:number,w:number,f=1){
  const local=(a:number,b:number,k:number)=>new T.Vector3(base.x+a*Math.cos(h)-k*Math.sin(h),base.y+b,base.z+a*Math.sin(h)+k*Math.cos(h));
  eye.lerp(local(x,y,z),f);aim.lerp(local(u,v,w),f);
 }
 const {x,z}=car,near=s(t,0,1.18);
 if(boarding){
  const roll=s(t,.8,c.board-.65);
  shot(x+7.23+.82*roll+2*narrow,2.41-.95*roll,z+5.3-3.51*roll+narrow,
       x+1.6,1.05,z-.25,near*(1-s(t,c.board-1.31,c.board)));
 }else if(t<c.line+.12){
  const roll=s(t,.5,c.line);
  shot(x+6.7+2*narrow-.42*roll,2.06+roll*.86,z+3.83+2*roll+narrow,
   x+1.2+(8.2-x-1.2)*roll,1,z,near);
 }else if(t<c.leave+.12){
  const dolly=s(t,c.line+.12,c.leave);
  shot(Math.min(x+1.51,4.94)-2.65*narrow+.21*dolly,1.59,z-1.39,10.1,1.31,z);
 }else if(t<c.field+.24){
  // Track the two middle runners. Stay on the plaza side of either
  // gatepost until the lens is aligned with the opening.
  const a=parkPlayer(3,t,c,car)!,b=parkPlayer(4,t,c,car)!;
  const u=(a.x+b.x)/2,w=(a.z+b.z)/2;
  const follow=s(u,10.1,21),side=z< -4?-1:1;
  const height=s(Math.abs(z),3,9)*1.18*(1-follow);
  shot(u-3.4-follow*1.1-2*narrow,1.93+height+.42*follow,w+side*(3.72-2.6*follow),
   u+1.28,1.35,w);
 }else if(t<c.field+2.61){
  const pan=s(t,c.field,c.field+2.61);
  shot(32.4+1.53*pan,1.61+.44*pan,7.79+.4*pan,27.82+2*pan,1.04,3.45+1.25*pan);
 }else if(t<c.practice+.03){
  const pan=s(t,c.field+2.61,c.practice);
  shot(30.4-.9*pan,4.2+1.31*pan,25.4+3*narrow,35.81+4.1*pan,1,10.4+4*pan);
 }else if(t<c.practice+1.65){
  const pan=s(t,c.practice,c.practice+1.65);
  shot(32.38+.32*pan,1.49,23.08+.67*pan,36.58,1.25,19.21-2.57*pan);
 }else if(t<c.practice+3.14){
  // Cut on the flight to the near pair's receiver. Stay on the same
  // side of the baseline through the catch, transfer and return throw.
  const pan=s(t,c.practice+1.65,c.practice+3.14);
  shot(32.89-.48*pan-narrow,1.38,13.83-.72*pan,35.53,1.074,11.81+.29*pan);
 }else{
  const pan=s(t,c.practice+3.14,c.end);
  shot(28.28+.68*pan-4*narrow,2.2+2.72*pan,15.93-2.12*pan,39.8,1.13,16.38);
 }
}
