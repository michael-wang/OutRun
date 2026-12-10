import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {obstacles,point,sample,worldYaw} from './canyon-road';

export const wildRidgeWorksites=obstacles.filter(o=>o.kind==='works');
const TAU=2*Math.PI;
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export function worksiteAudioMix(s:number,lateral:number) {
 const site=wildRidgeWorksites.find(o=>Math.abs(o.at-s)<110);
 if(!site)return null;
 const ahead=site.at-s,side=site.u-lateral;
 const falloff=(1-clamp(Math.hypot(ahead,side*2)/110))**2;
 return {gain:falloff,pan:Math.max(-.85,Math.min(.85,side/Math.max(7,Math.abs(ahead)*.30))),
  phase:site.z*.018,compactor:site.z===1535||site.z===7950};
}

export class WildRidgeWorksites {
 private readonly actors=wildRidgeWorksites.map(site=>({site,group:new T.Group(),motion:[] as ((t:number)=>void)[]}));
 constructor(scene:T.Scene) {
  const materials=[0xe8ac2d,0xc64c10,0x252728,0x464e4e,0x346170,0xc8d2bb,0x80604a,0x273749,0xadcf42]
    .map((color,i)=>new T.MeshStandardMaterial({color,roughness:i===4?.28:.70,metalness:i===3?.46:0}));
  const unitBox=new T.BoxGeometry(1,1,1),drum=new T.CylinderGeometry(.5,.5,1,12),
        joint=new T.CapsuleGeometry(.5,0,2,9),limb=new T.CylinderGeometry(.47,.5,1,7);
  function part(parent:T.Group,geo:T.BufferGeometry,col:number,w:number,h:number,l:number,x=0,y=0,z=0) {
   const m=new T.Mesh(geo,materials[col]);m.scale.set(w,h,l);m.position.set(x,y,z);parent.add(m);return m;
  }
  const box=(p:T.Group,c:number,w:number,h:number,l:number,x=0,y=0,z=0)=>part(p,unitBox,c,w,h,l,x,y,z);
  function pivot(parent:T.Group,x:number,y:number,z:number){
   const p=new T.Group();p.position.set(x,y,z);parent.add(p);return p;
  }
  function beam(parent:T.Group,color:number,w:number,a:[number,number,number],b:[number,number,number],round=true){
   const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),len=d.length();
   const q=part(parent,round?limb:unitBox,color,w,len,w);
   q.position.copy(v).addScaledVector(d,.5);q.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,d.normalize());return q;
  }
  const wheel=(p:T.Group,color:number,width:number,height:number,x:number,y:number,z:number)=>{
   const m=part(p,drum,color,height,width,height,x,y,z);m.rotation.z=Math.PI/2;return m;
  };
  function worker(root:T.Group,pose:number,motion:((t:number)=>void)[]) {
   const torso=pivot(root,0,.82,0);
   part(torso,joint,pose===1?8:1,.40,.61,.26,0,.23,0);
   for(const z of [-.135,.135]){
    box(torso,5,.29,.044,.018,0,.18,z);
    for(const x of [-.099,.099])box(torso,5,.032,.26,.02,x,.34,z);
   }
   const head=pivot(torso,0,.53,0);
   part(head,joint,6,.209,.25,.208,0,.09,.015);
   part(head,joint,0,.264,.17,.27,0,.207,.009);
   part(head,drum,0,.29,.035,.296,0,.148,.045);
   box(head,2,.154,.032,.026,0,.115,.119);
   const arms:T.Group[]=[];
   for(const i of [-1,1]){
    const x=i*.11;
    box(root,2,.139,.111,.23,x,.07,.025);
    beam(root,7,.136,[x,.13,0],[x*1.17,.83,-.015]);
    const shoulder=pivot(torso,i*.212,.39,0);
    beam(shoulder,7,.108,[0,0,0],[i*.036,-.19,.023]);
    const elbow=pivot(shoulder,i*.036,-.19,.023);
    beam(elbow,6,.079,[0,0,0],[i*-.027,-.185,.018]);
    part(elbow,joint,2,.091,.10,.075,i*-.027,-.19,.022);
    elbow.rotation.x=-.5;
    arms.push(shoulder);
   }
   if(pose===0)box(head,3,.046,.14,.045,.079,.074,.13);
   if(pose===1){const tool=pivot(arms[1],.01,-.34,.06);beam(tool,3,.049,[0,.16,0],[0,-.84,0]);box(tool,3,.16,.04,.19,0,-.84,0);}
   if(pose===2){const board=box(arms[1],3,.18,.23,.045,.011,-.34,.091);board.rotation.z=-.28;}
   motion.push(t=>{
    const rhythm=TAU*t/(pose===1?2.35:4.9)+pose;
    torso.rotation.x=pose===1?.17+.20*Math.sin(rhythm):.018*Math.sin(rhythm);
    torso.rotation.y=(pose===0?.18:.06)*Math.sin(rhythm*.45+1);
    head.rotation.y=.29*Math.sin(rhythm*.76+1.2);
    arms[0].rotation.x=(pose===0?-.46:-.23)+.21*Math.sin(rhythm+.65);
    arms[1].rotation.x=(pose===0?-1.22:pose===1?-.61:-.79)+.24*Math.sin(rhythm);
   });
  }
  function excavator(root:T.Group,motion:((t:number)=>void)[],seed:number){
   for(const x of [-.59,.59]){
    box(root,2,.30,.34,2.33,x,.28,0);
    for(const z of [-1.02,-.63,-.21,.21,.63,1.02])wheel(root,3,.291,.36,x,.28,z);
    for(let j=0;j<13;j++)box(root,3,.314,.046,.064,x,.46,j*.172-1.03);
   }
   box(root,3,1.34,.28,1.72,0,.58,0);
   const upper=pivot(root,0,.71,0);
   box(upper,0,1.41,.42,1.91,0,.24,-.10);
   box(upper,1,.92,.43,.82,-.11,.33,-.57);
   for(let i=0;i<5;i++)box(upper,2,.51,.034,.031,-.13,.554,-.83+i*.097);
   box(upper,3,.58,.93,.74,-.36,.81,.27);
   box(upper,4,.496,.54,.033,-.36,.83,.65);
   box(upper,4,.033,.54,.53,-.656,.83,.25);
   box(upper,0,.68,.08,.84,-.36,1.307,.25);
   box(upper,5,.15,.071,.062,-.58,1.30,.66);
   const arm=pivot(upper,.27,.47,.45);
   box(arm,0,.185,.25,1.06,0,.075,.49);
   beam(arm,3,.074,[.12,-.09,.04],[.12,-.036,.93]);
   const stick=pivot(arm,0,.075,.98);
   box(stick,0,.161,.157,.91,0,0,.40);
   beam(stick,3,.056,[.099,-.077,-.085],[.099,-.052,.73]);
   const bucket=pivot(stick,0,-.02,.81);
   box(bucket,3,.39,.21,.36,0,-.12,.13);
   for(const x of [-.17,-.057,.057,.17])box(bucket,3,.065,.075,.18,x,-.22,.26);
   motion.push(t=>{
    const phi=t*TAU/6.8+seed;
    upper.rotation.y=.13*Math.sin(phi*.50);
    arm.rotation.x=-.84-.17*Math.cos(phi);
    stick.rotation.x=1.42+.39*Math.sin(phi+.22);
    bucket.rotation.x=.61+.46*Math.sin(phi-.8);
   });
  }
  function compactor(root:T.Group,motion:((t:number)=>void)[],seed:number){
   for(const x of [-.45,.45])wheel(root,2,.225,.51,x,.27,-.72);
   const roller=pivot(root,0,.25,.69);wheel(roller,3,1.14,.48,0,0,0);
   box(root,0,1.12,.30,1.62,0,.54,-.05);
   box(root,1,1.02,.25,.72,0,.70,-.58);
   for(const x of [-.47,.47])for(const z of [-.33,.34])beam(root,2,.064,[x,.66,z],[x*.91,1.55,z]);
   box(root,0,1.0,.075,.82,0,1.57,0);
   box(root,2,.36,.30,.33,0,.84,-.13);
   box(root,5,.124,.07,.047,.36,1.57,-.39);
   for(let i=0;i<6;i++)box(root,2,.44,.035,.037,0,.83,-.85+i*.088);
   motion.push(t=>{
    const cycle=t*.78+seed;
    root.position.z=Math.sin(cycle)*.59;
    root.position.y=Math.sin(t*39+seed)*.008;
    roller.rotation.x=Math.sin(cycle)*2.6;
   });
  }
  function batchRigidParts(root:T.Group){
   // Only merge static siblings. Each moving wrist, lever, drum and boom keeps its own pivot.
   const byMaterial=new Map<number,T.Mesh[]>();
   for(const child of root.children){
    if(child instanceof T.Group)batchRigidParts(child);
    else if(child instanceof T.Mesh){const id=child.material.id;const set=byMaterial.get(id)??[];set.push(child);byMaterial.set(id,set);}
   }
   for(const parts of byMaterial.values()){
    if(parts.length<2)continue;
    const shaped=parts.map(p=>{p.updateMatrix();return p.geometry.clone().applyMatrix4(p.matrix);});
    const combined=mergeGeometries(shaped);
    shaped.forEach(g=>g.dispose());
    if(!combined)continue;
    root.remove(...parts);root.add(new T.Mesh(combined,parts[0].material));
   }
  }
  for(const {site,group,motion} of this.actors){
   group.name='Working construction site '+site.z;
   function at(s:number,u:number,angle:number){
    const p=sample(s),a=new T.Group();
    a.position.set(...point(s,u,.035));a.rotation.set(-Math.atan(p.grade),worldYaw(p.heading)+angle,p.bank,'YXZ');
    group.add(a);return a;
   }
   const sign=Math.sign(site.u),s=site.at,u=site.u;
   worker(at(s-site.span*.39,u+sign*.29,2.7),0,motion);
   worker(at(s-site.span*.15,u+sign*.32,-.44),1,motion);
   worker(at(s+site.span*.37,u+sign*.29,2.02),2,motion);
   const machine=pivot(at(s+.5,u+sign*.23,.02),0,0,0);
   if(site.z===1535||site.z===7950)compactor(machine,motion,site.z*.018);
   else excavator(machine,motion,site.z*.018);
   if(site.span>=58)compactor(pivot(at(s+site.span*.22,u+sign*.19,0),0,0,0),motion,site.z*.023);
   batchRigidParts(group);
   group.visible=false;scene.add(group);
  }
 }
 update(s:number,elapsed:number,reducedMotion=false) {
  for(const {site,group,motion} of this.actors){
   group.visible=Math.abs(site.at-s)<340;
   if(group.visible)for(const move of motion)move(reducedMotion?0:elapsed);
  }
 }
 inspect(s:number){return this.actors.filter(a=>a.group.visible).map(a=>({station:a.site.at,
   range:a.site.at-s,workers:3,machine:a.site.z===1535||a.site.z===7950?'roller':'excavator'}));}
}
