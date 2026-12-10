import * as T from 'three';
import {finishSupporters,type ExtraSpectator,type Frame} from '../arcade/finish-supporters';
import {FINISH_APPLAUSE_SECONDS} from '../arcade/finish-applause';
import {FINISH,sample,smooth} from './canyon-road';

const shirts=[0xa44b2b,0x717d51,0xc99e55,0xe4dcc7,0x456e79,0x95556e,0x44665e];
const clusters=[[-63,6],[-46,8],[-27,7],[-9,8],[10,8],[23,5],[42,6],[56,6],[69,8],[76,4]] as const;
const supportNames=/^finish\s+river\s+turnout.*gravel/i;
const normalize=(name:string)=>name.replaceAll('_',' ');
const frame=(d:number):Frame=>{
 const p=sample(d),c=Math.cos(p.heading),s=Math.sin(p.heading);
 return {position:new T.Vector3(p.x,p.y,p.z),right:new T.Vector3(-c,0,-s),tangent:new T.Vector3(-s,p.grade,c).normalize()};
};
/** Use only the turnout's physical gravel as support. No terrain guess can bury
 * spectators, and the row remains on the public side of its existing fence. */
export function mountainCrowdLayout(world:T.Object3D,r10=false,r11=false){
 world.updateMatrixWorld(true);
 const supports:T.Mesh[]=[];
 world.traverse(node=>{if(node instanceof T.Mesh&&supportNames.test(normalize(node.name)))supports.push(node);});
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),origin=new T.Vector3();
 const heights=new Map<string,number>(),extras:ExtraSpectator[]=[];
 const key=(x:number,d:number)=>x+':'+d;

 const overlookGroups=r11?[[19,3],[33,4],[60,3],[74,4],[79.2,3],[84,2]] as const:[[-62,4],[-37,5],[-17,7],[-6,7],[5,7],[18,6],[36,7],[52,7],[63,8],[76,4]] as const;
 for(const [zone,count] of (r10?overlookGroups:clusters))for(let i=0;i<count;i++){
  const at=zone+Math.floor(i/2)*1.77+(i%2)*.69+.24*Math.sin(zone+i*2.1);
  if(r11 && at>85)continue; const viewing=r11?(zone===60||zone===84):(r10&&zone!==-37&&zone!==-62&&(zone>=36||(zone>=-17&&i%3!==0)));
  const photo=r11&&zone===84&&i===0;
  const x=r11?(photo?-10.52:viewing?-(zone===84?14.85:16.13)+.18*Math.cos(i*2.1+zone):zone>=74?-11.23-.42*(i%2):-12.25-.55*(i%2)):viewing?-15.43+.31*Math.cos(i*2.1+zone):i%2===0?-12.09-.25*Math.sin(i+zone):-14.20-.37*Math.cos(i+zone),d=FINISH+at;
  const f=frame(d);
  origin.copy(f.position).addScaledVector(f.right,x);origin.y+=7;
  ray.set(origin,down);
  const hit=ray.intersectObjects(supports,false)[0];
  if(!hit)continue;
  let facing=(viewing?Math.PI+.39:0)+.12*Math.sin(i+zone);
  if(r11 && zone>=59){
   const look=f.right.clone().multiplyScalar(-1).addScaledVector(f.tangent,viewing?(photo?1.10:1.55):.14);
   const bias=-(.22+.19*Math.sin(extras.length*3.91));
   facing=Math.atan2(look.x,look.z)-Math.atan2(f.right.x,f.right.z)-bias+.10*Math.sin(i+zone);
  }
  heights.set(key(x,d),hit.point.y);extras.push({at,x,role:'fan',facing,photo});
 }
 return {extras,ground:(x:number,f:Frame,d:number)=>heights.get(key(x,d))??f.position.y};
}
export function mountainFinishCrowd(scene:T.Scene,world:T.Object3D,lookout=false,lookAhead=false,prepared?:Array<ExtraSpectator & {height:number}>){

 const layout=prepared?{
  extras:prepared.map(({height:_,...e})=>e),
  ground:(x:number,f:Frame,d:number)=>prepared.find(e=>e.x===x&&FINISH+e.at===d)?.height??f.position.y
 }:mountainCrowdLayout(world,lookout,lookAhead);

 if(!layout.extras.length)return undefined;
 const animate=finishSupporters(scene,FINISH,frame,{
  ...layout,includeStandard:false,shirts,prefix:'mountain',
  spectator:()=>0,rail:()=>0,
 });
 return (distance:number,time:number,cheerAge:number)=>{
  const age=Math.floor(cheerAge*20)/20;
  const energy=.44+.56*smooth(age/.19)*smooth((FINISH_APPLAUSE_SECONDS-age)/.39);
  animate(distance,time,energy);
 };
}
