import {MathUtils,Vector3} from 'three';

const {lerp,clamp,smoothstep}=MathUtils;
export const exchange=1.7,release=.46,contact=1.38,stagger=.21;
const heights=[1,.96,1.035,.99,.93,1.02,.975,1];
export const playerScale=(id:number)=>heights[id%heights.length];
export const arrivalTime=(i:number)=>-1.74+i*.209;
export function fieldSpot(i:number){
 return {x:47.5-i%4*4,z:i<4?21.5:11.4};
}
export function fieldHeight(x:number,z:number){
 return .04+.069*smoothstep(x,31.65,32.1)+.032*smoothstep(x,37.75,38.2)*smoothstep(z,14.75,15.1);
}

// Coordinates relative to the pelvis, facing the partner along +Z.
// The left (+X) hand wears the mitt. The right elbow leads the release.
// Each player cycles from the transfer through a throw, then receives.
type Hand=[x:number,y:number,z:number];
function key(at:number,stance:[hips:number,shift:number,turn:number,lean:number],
 feet:[left:number,right:number,lift:number,heel:number],arm:Hand,glove:Hand,elbow=0){
 return {at,stance,feet,arm,glove,elbow};
}
const set=key(0,[.54,-.02,-.18,.08],[.06,-.07,0,0],[-.065,.31,.28],[.071,.25,.24]);
const target=key(1.2,[.516,0,0,.17],[.06,-.07,0,0],[-.154,.385,.389],[.064,.33,.395]);
const down=key(0,[.538,0,0,.10],[.034,-.034,0,0],[-.264,-.034,.079],[.264,-.034,.079]);
const keys=[
 set,
 // Turn the glove shoulder to the partner, separate hands and load the back foot.
 key(.17,[.523,-.082,-.91,.04],[.104,-.156,.076,0],[-.323,.253,-.154],[.095,.351,.467],.57),
 key(.30,[.517,-.045,-1.10,.02],[.252,-.156,.046,0],[-.306,.612,-.314],[.082,.384,.551],1),
 key(.37,[.524,.014,-.71,.062],[.29,-.156,0,0],[-.342,.666,-.185],[.185,.33,.393],1),
 // Plant the opposite foot before the hips come through. Pull the glove in.
 key(release,[.551,.099,.21,.195],[.29,-.156,0,.046],[-.231,.592,.458],[.206,.159,.172],.84),
 key(.53,[.53,.143,.57,.32],[.29,-.114,0,.087],[.057,.376,.575],[.262,.138,.081],.39),
 key(.69,[.495,.164,.734,.404],[.29,.024,0,.114],[.221,.04,.296],[.305,.204,.009]),
 key(.89,[.533,.098,.303,.245],[.267,.006,0,0],[.059,.106,.342],[.301,.17,.192]),
 // Square up, show a two-handed target, reach, then give with the ball.
 target,
 key(contact+exchange,[.539,.035,0,.125],[.09,-.07,0,0],[-.134,.408,.464],[.061,.357,.486]),
 key(3.235,[.497,.016,0,.226],[.09,-.07,0,0],[-.085,.35,.341],[.067,.293,.304]),
 {...set,at:exchange*2},
];
// A full cycle includes the partner's throw. Hold the target until that throw.
function blend(a:typeof set,b:typeof set,t:number){
 const hand=(k:'arm'|'glove')=>new Vector3(...a[k]).lerp(new Vector3(...b[k]),t);
 const stance=(i:number)=>lerp(a.stance[i],b.stance[i],t);
 const foot=(i:number)=>lerp(a.feet[i],b.feet[i],t);
 return {hips:stance(0),shift:stance(1),turn:stance(2),lean:stance(3),
  left:foot(0),right:foot(1),lift:foot(2),heel:foot(3),
  arm:hand('arm'),glove:hand('glove'),elbow:lerp(a.elbow,b.elbow,t)};
}
export type FieldPose=ReturnType<typeof blend>;
export function fieldPose(i:number,age:number){
 const arrived=age-arrivalTime(i);
 if(arrived<0)return;
 const clock=age-i%4*stagger;
 if(clock<0)return blend(down,i<4?set:target,smoothstep(arrived,0,.26));
 const t=(clock+(i<4?0:exchange))%(2*exchange);
 const n=keys.findIndex(k=>k.at>t);
 const a=keys[n-1],b=keys[n];
 const u=(t-a.at)/(b.at-a.at);
 // Carry speed through release and contact instead of stopping at every key.
 const f=a.at>=.30&&b.at<=.69||a===target||a.at===contact+exchange?u:smoothstep(u,0,1);
 return blend(a,b,f);
}

// Solve the bent arm toward an outward/downward pole. As the throwing
// elbow rises its pole travels out and forward, ahead of the ball.
export function elbowAt(shoulder:Vector3,wrist:Vector3,side:number,lift:number){
 const axis=wrist.clone().sub(shoulder),d=axis.length();
 axis.normalize();
 // Drop the elbow on separation before bringing it up. This keeps
 // the pole off the shoulder-wrist axis as the hand passes the hip.
 const load=4*lift*(1-lift);
 const pole=new Vector3(side*(.54+.45*lift),-.94+1.04*lift-.7*load,-.35+.64*lift-.45*load);
 pole.addScaledVector(axis,-axis.dot(pole)).normalize();
 return shoulder.clone().lerp(wrist,.5).addScaledVector(pole,Math.sqrt(Math.max(.0001,.255**2-d*d/4)));
}

function palm(i:number,pose:FieldPose,mitt:boolean){
 const hand=mitt?pose.glove:pose.arm;
 const scale=playerScale(7-i),dir=i<4?-1:1,spot=fieldSpot(i);
 return new Vector3(spot.x+dir*scale*hand.x,
  fieldHeight(spot.x,spot.z)+scale*(pose.hips+hand.y+(mitt?.073:.042)),
  spot.z+dir*scale*(pose.shift+hand.z+(mitt?.108:.061)));
}
// A single ball per pair. Pin it to the throwing hand until release, solve
// the arc between the two actual hands, then carry it inside the mitt.
export function toss(lane:number,age:number){
 const time=Math.max(0,age-lane*stagger);
 const phase=time%(exchange*2),forward=phase<exchange,t=phase%exchange;
 const from=lane+(forward?0:4),to=lane+(forward?4:0);
 const start=age-t;
 const air=t>release&&t<contact;
 let ball:Vector3;
 if(t<=release)ball=palm(from,fieldPose(from,age)!,false);
 else if(air){
  const u=(t-release)/(contact-release);
  ball=palm(from,fieldPose(from,start+release)!,false);
  ball.lerp(palm(to,fieldPose(to,start+contact)!,true),u);
  ball.y+=.5*9.81*(contact-release)**2*u*(1-u);
 }else{
  const pose=fieldPose(to,age)!;
  ball=palm(to,pose,true).lerp(palm(to,pose,false),smoothstep(t,1.55,exchange));
 }
 return {forward,air,x:ball.x,y:ball.y,z:ball.z};
}
