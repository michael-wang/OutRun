import * as T from 'three';
import type {Land} from './land';
import {Faces,Props,stone} from './mesh';
import {plot} from './plots';
import {sample} from './route';
import {seed,type Grove} from './ravine-grove';
import type {OrchardLight} from './orchard-light';
import {inTeaSpur} from './tea-spur';

const {sin,cos,max,PI}=Math;
const fresh=[0x709d3c,0x7a9837,0x86a542,0x92af44,0x60953e];
export const railStops=[[10483,5],[11406,8]] as const;
function railStation(start:number,i:number){return start+.74*i+3.2*sin(i*.081);}
function railGap(s:number,r:number){
 const i=(r-8)/1.47;
 return Math.min(...railStops.map(([start])=>Math.abs(s-railStation(start,i))));
}
export function railPoint(land:Land,start:number,i:number){
 const s=railStation(start,i),q=plot(land,s,1,8+i*1.47);
 q.y=max(q.y+2.01,sample(s).y+1.46+.016*i);
 return q;
}
export function grow(scene:T.Scene,land:Land,grove:Grove,art:OrchardLight){
 const group=new T.Group();group.name='果樹與茶畦';scene.add(group);
 const woody=new Props(),fruit=new Props();
 const details:T.InstancedMesh[]=[];
 const rows:{close:T.Mesh,far:T.Mesh}[]=[];
 function flush(){
  grove.flush();
  const first=group.children.length;
  woody.flush(group,art.yard);
  fruit.flush(group,art.yard);
  for(let i=first;i<group.children.length;i++)details.push(group.children[i] as T.InstancedMesh);
 }
 function update(camera:T.Camera){
  for(const item of details){
   const b=item.boundingSphere!;
   item.visible=b.center.distanceToSquared(camera.position)<(b.radius+(item.geometry===stone?330:720))**2;
  }
  for(const {close,far} of rows){
   const b=close.geometry.boundingSphere!;
   close.visible=b.center.distanceToSquared(camera.position)<(b.radius+1060)**2;
   far.visible=!close.visible;
  }
 }
 function citrus(v:T.Vector3,k:number,h:number,side:number,head:number){
  const w=.39*h;
  const x=side?-side*cos(head):cos(k),z=side?-side*sin(head):sin(k);
  const foot=v.clone();foot.y-=.91;
  const fork=v.clone();fork.y+=h*.39;
  woody.beam(foot,fork,.294,0x735345);
  for(let i=0;i<3;i++){
   const a=k+i*2*PI/3;
   const p=v.clone();
   p.y+=h*(.63+seed(k+i)*.15);
   p.x+=.63*w*cos(a);p.z+=.63*w*sin(a);
   woody.beam(fork,p,.176,0x745035);
   grove.crown(p,w*(.86+.14*seed(k*4+i)),k+i);
   if(!side)continue;
   // Fruit hangs under the sunward sprays, clustered at the canopy edge.
   for(let j=0;j<6;j++){
    const t=k+4.37*j+i;
    const d=w*(.64+.27*seed(t));
    const u=w*(.51*sin(t*4.1));
    const q=new T.Vector3(p.x+x*d-u*z,p.y+(.62*seed(t+3)-.46)*w,p.z+z*d+u*x);
    const r=.229+.12*seed(t+41);
    fruit.put(q,r,r*.93,r,seed(t+3)>.42?0xff951c:0xffbf22,t,stone);
   }
  }
 }
 function bamboo(p:T.Vector3,j:number){
  const t=p.clone();t.y-=3;t.x+=cos(j);
  grove.crown(t,2.85+.57*sin(j),j*13.17);
  grove.crown(p,2.18+.73*sin(j*4.2),j*7.81);
 }
 function shelter(p:T.Vector3,h:number,k:number){
  grove.tree(p,h*.89,k);
  if(seed(k)>.72)grove.pine(p,h*1.42,k+.5);
 }
 // Adjacent sections share vertices. Across the valley only the crest and
 // flanks are resolved, so use the same positions with a coarser index.
 let previous=0,anchor=0;
 const outline:number[]=[];
 function hedge(f:Faces,row:T.Vector3[],first:boolean,j:number,s:number,phase:number){
  const shade=.76+.105*sin(.082*s+j)+.098*cos(.15*s+.16*j)+.075*sin(1.34*s);
  const color=fresh[Math.abs(Math.floor(phase)+j)%fresh.length];
  const start=f.vertex(row[0],0x28472b,shade);
  for(let i=1;i<row.length;i++){
   const tone=i===7?0x28472b:i===1||i===6?0x456e31:color;
   f.vertex(row[i],tone,shade);
   if(!first)f.pair(previous+i-1,previous+i,start+i-1,start+i);
  }
  if(first){
   for(let i=1;i<row.length-1;i++)f.pair(start,start+i,start,start+i+1);
   anchor=start;
  }else if(start-anchor>=24){
   for(const [a,b] of [[0,3],[3,7]])outline.push(anchor+a,anchor+b,start+a,anchor+b,start+b,start+a);
   anchor=start;
  }
  previous=start;
 }
 function flushRows(f:Faces){
  const g=f.geometry();
  if(!g.index?.count)return;
  const distant=new T.BufferGeometry();
  distant.setAttribute('position',g.getAttribute('position'));
  distant.setAttribute('color',g.getAttribute('color'));
  distant.setIndex(outline.splice(0));
  distant.boundingSphere=g.boundingSphere;
  const close=new T.Mesh(g,art.hedge),far=new T.Mesh(distant,art.hedge);
  close.receiveShadow=far.receiveShadow=true;
  far.visible=false;
  rows.push({close,far});scene.add(close,far);
 }
 function verge(){
  // Alternate short orchard banks with openings to the falls and mill.
  for(let s=1;s<1500;s+=2){
   for(const side of [-1,1]){
    if(side>0&&(s<162||s>1370)||side<0&&s>=1370)continue;
    const k=2.781*s+side,high=sin(.057*s+.3*side)+cos(s*.03);
    if(high<-.58)continue;
    const top=plot(land,s,side,3.2+.62*seed(k));
    grove.reed(top,1.25+.72*seed(k+11),k);
    if(seed(k+59)>.64)grove.fern(plot(land,s,side,6.05),1.7+seed(k+7),k);
    if(side<0&&s<290||side>0&&s>=650&&s<=853)continue;
    if(high>0&&seed(k+1)>.68)grove.scrub(plot(land,s,side,4.66),1.46+seed(k-1),k+.4);
   }
   if(s%300===1)flush();
  }
  // The distant ranks are broken by gullies. Keep the finish road in view
  // until the bend beyond the last planted rows.
  for(let s=9510;s<12470;s+=5){
   for(const side of [-1,1]){
    if(s>=11820&&s<12050&&side>0||s>12088&&s<12216&&side<0)continue;
    const k=.731*s+side;
    if(s<11780&&sin(.065*s+side)+.43*cos(.148*s)>.24){
     grove.reed(plot(land,s,side,3.2+seed(k)),1.21+seed(k)*.48,k);
    }
    if(s<9640&&side<0||s>=10780&&s<11100&&side>0||s>=11450&&s<12040&&side<0)continue;
    for(const d of [45,62,84]){
     const t=k+1.04*d,root=plot(land,s,side,d+6*cos(t));
     const delta=root.y-sample(s).y;
     if(delta>46||delta< -94||!land.clear(root,8)||inTeaSpur(root.x,root.z))continue;
     if(s<12000&&(delta< -8||sin(.034*s+side)+.67*cos(.074*s)+seed(t)<.53))continue;
     if(s>=12000&&d>65&&s<12390)continue;
     const h=8+9.5*seed(t+76);
     if(s>12100||seed(t+24)>.62)grove.pine(root,h*1.61,t);
     else grove.tree(root,h,t);
    }
   }
   if(s%325===0)flush();
  }
  for(let i=0;i<16;i++){
   const s=11752+i*4.35,p=plot(land,s,1,26+8*(i%4));
   shelter(p,8+5.4*seed(i),i+.33);
  }
  flush();
 }
 return {citrus,hedge,flushRows,flush,bamboo,art,shelter,verge,railGap,update};
}
export type Crops=ReturnType<typeof grow>;

// A single rack rail curves up between contour rows. Ground heights are
// sampled from the same apron as the crops. Paired wheels grip the rail.
export function teaRail(scene:T.Scene,land:Land,art:OrchardLight){
 const p=new Props(),root=new T.Group();root.name='茶園運搬軌';scene.add(root);
 for(const [start,k] of railStops){
  const axis=(i:number)=>railPoint(land,start,i);
  let last=axis(0);
  for(let i=0;i<=54;i++){
   const q=axis(i);
   if(i){
    p.beam(last,q,.212,0x344649);
    const l=last.clone(),r=q.clone();l.y+=.137;r.y+=.137;
    p.beam(l,r,.109,0xf7c369);
   }
   if(i%3===0){
    const foot=q.clone();foot.y=land.at(q.x,q.z)-.67;
    p.beam(foot,q,.206,0x596060);
    const tip=q.clone();tip.y-=.72;
    p.beam(tip,axis(i+.52),.105,0x546567);
   }
   last=q;
  }
  const a=axis(k),b=axis(k+1),h=Math.atan2(b.x-a.x,a.z-b.z);
  const at=(x:number,y:number,z:number)=>new T.Vector3(a.x+x*cos(h)+z*sin(h),a.y+y,a.z+x*sin(h)-z*cos(h));
  const box=(x:number,y:number,z:number,w:number,t:number,l:number,c:number)=>p.put(at(x,y,z),w,t,l,c,h);
  box(0,.47,0,1.83,.31,3.83,0xe69a28);
  box(0,.82,1.25,1.31,.59,.86,0xb44121);
  for(const j of [-1,1]){
   box(.87*j,1.05,-.6,.076,.089,2.6,0xf7c844);
   for(const z of [-1.8,.58])box(.87*j,.75,z,.087,.58,.086,0xefb92a);
   box(j*.23,.11,0,.26,.42,2.4,0x252d2e);
  }
  for(const z of [-1.29,-.29]){
   box(0,.98,z,1.49,.72,.96,0xeeb33c);
   p.put(at(0,1.36,z),1.78,.66,1.11,0x618b41,h,stone);
  }
 }
 p.flush(root,art.yard);
 for(const part of root.children)part.receiveShadow=part.castShadow=true;
}
