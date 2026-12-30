import {MathUtils,Vector3} from 'three';
import type {Cast} from './practice-cast';
import {arcLength,exitU,origin} from './town-road';
import {halfRoad,plan,practicePoint} from './practice-road';

const {sin,cos,PI,abs}=Math;
const street=(u:number)=>arcLength+u-exitU;
type Routine='market'|'family'|'walk'|'chat'|'jog'|'dog'|'sweep'|'wave';
// t, curb, business. Keep walkers on short stretches of clear sidewalk.
// The first four shops predate the extension and use the boulevard grid.
const neighbours:[number,number,Routine,number?,number?][]=[
 [street(48),1,'wave'],[street(67),-1,'walk'],[street(88),1,'chat'],[street(108),-1,'family',1.18,2.3],
 [186,-1,'dog'],[209,1,'market'],[231,1,'walk'],[255,-1,'market'],
 [271,1,'wave'],[305,-1,'sweep'],[322,1,'jog',1.75],[355,-1,'market'],
 [372,1,'family'],[407,-1,'chat'],[418,1,'sweep'],[439,-1,'walk'],
 [459,1,'market'],[482,-1,'dog'],[508,1,'wave'],[534,-1,'jog',1.75],
 [559,1,'market'],[579,-1,'walk'],[603,1,'family',.67],[636,-1,'sweep'],
 [659,1,'market'],[681,-1,'dog'],[707,1,'wave'],[729,-1,'walk',1.75],[752,1,'jog'],
 [862,-1,'jog'],[1064,1,'walk'],[1474,-1,'jog',1.23],[1744,1,'family'],[1975,-1,'dog'],[2026,1,'jog'],
];
const coats=[0xd54430,0x328fc1,0xf29924,0x678c69,0x22516a,0xdf6853,0x764565,0xf3cf62];
const anchor=new Vector3();
export function streetLife(a:Cast,station:number,time:number){
 if(station>2170)return;
 for(let n=0;n<neighbours.length;n++){
  const [at,side,job,offset,range=4.7]=neighbours[n];
  const distance=abs(at-station);
  if(distance>113)continue;
  a.distant(distance>31);
  const t=time+n*5.61,active=job==='walk'||job==='jog'||job==='family'||job==='dog';
  const loop=(t*(job==='jog'?.49:.319))%(PI*2),travel=active?range*sin(loop):0;
  const where=at+travel,h=origin.h+plan(where).angle;
  const curb=offset??(where>800&&where<1760?1.91:1.18);
  practicePoint(where,side*(halfRoad(where)+curb),anchor);
  anchor.y+=where<175?.178:.156;
  a.place(anchor,h);
  const road=-side*PI/2,turn=MathUtils.smoothstep(cos(loop),-.17,.17);
  const yaw=active?road+side*PI*(.5-turn):road;
  const gait=travel*5.6*(cos(loop)>0?1:-1),stride=(job==='jog'?.95:.71)*Math.min(1,3*abs(cos(loop)));
  const shirt=coats[n%8],wave=.5+.5*sin(t*2.69);
  const opts={shirt,stride:active?stride:0,gait,scale:1.09+n%4*.045};
  if(job==='market'){
   a.person(n,side*.79,0,.81,road+.45*side,t,{...opts,apron:true,lean:.145*wave,
    turn:side*.45,wave:1-wave*.82,catchBall:wave});
   a.person(n+1,-side*.54,0,-.04,-road+.21,t,{shirt:coats[(n+3)%8],bag:true,turn:wave*.22,lean:.16-.12*wave});
  }else if(job==='chat'){
   a.person(n,0,0,.44,PI-.23*side,t,{...opts,bag:true,turn:.43*wave});
   a.person(n+3,.135*side,0,-.54,side*.38,t,{shirt:coats[(n+1)%8],catchBall:.49+wave*.5,lean:wave*.13});
  }else if(job==='sweep'){
   a.person(n,.31*side,0,0,road,t,{...opts,lean:.168+.074*wave,sweep:t*2,apron:true});
  }else{
   a.person(n,0,0,0,yaw,t,{...opts,bag:job==='walk',turn:.24*sin(t*1.12),wave:job==='wave'?MathUtils.smoothstep(sin(t*1.64),-.64,.29):0});
   if(job==='family'){
    a.person(n+2,.522*side,0,.437,yaw,t,{shirt:0xe05130,pants:0x287586,scale:.74,stride,gait:gait*1.41,wave:.63*wave});
    a.pose(0,0,0,yaw);
    a.limb(0x363643,.23,.79,.14,.23,2.16,.14,.035);
    for(let j=0;j<8;j++){
     const angle=j*.7854;
     a.oval(j%2?0xff963a:0xffdd97,.23+.377*cos(angle),2.062,.14+.377*sin(angle),.67,.213,.67);
    }
    a.oval(0xe96032,.23,2.144,.14,1.02,.318,1.02);
   }
   if(job==='dog'){
    // A short leash, a curled tail and a four-beat trot on the inside.
    a.pose(0,0,0,yaw);
    a.limb(0xa84b24,.29,.79,.13,.265,.38,.97,.018);
    a.pose(.265*sin(yaw+PI/2)+.92*sin(yaw),0,.265*cos(yaw+PI/2)+.92*cos(yaw),yaw);
    a.shade(0,0,.49,1);
    a.oval(0xb96b2f,0,.31,0,.278,.289,.56);
    a.oval(0xd48840,0,.47,.254,.302,.291,.282);
    a.oval(0xffdda6,0,.437,.374,.194,.148,.139);
    a.oval(0x252432,0,.458,.438,.069,.065);
    for(const s of [-1,1]){
     a.oval(0x833318,.104*s,.598,.24,.113,.164,.116);
     a.oval(0x252432,.081*s,.499,.364,.039,.048);
     for(const j of [-1,1])a.limb(0xf1b472,.09*s,.252,.17*j,.09*s,.048,.17*j+.093*sin(gait*1.9)*s*j,.076);
    }
    a.limb(0xf7c287,0,.32,-.216,.146*sin(8*t),.558,-.331,.088);
   }
  }
 }
}
