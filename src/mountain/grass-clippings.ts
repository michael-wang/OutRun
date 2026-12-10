import * as T from 'three';
import type {TireContact} from '../tire-effects';
const CAP=112;
export class GrassClippings {
 private readonly blade=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide}),CAP);
 private readonly p=Array.from({length:CAP},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,at:-10,r:0}));
 private readonly dummy=new T.Object3D();
 private next=0;
 private last=-1;
 private clock=-1;
 constructor(scene:T.Scene){
  this.blade.geometry.setAttribute('position',new T.Float32BufferAttribute([-.024,0,0,.025,0,0,.043,.19,0,-.014,.072,.018,.025,0,0,.043,.19,0],3));
  this.blade.geometry.computeVertexNormals();this.blade.count=0;this.blade.frustumCulled=false;
  for(let i=0;i<CAP;i++)this.blade.setColorAt(i,new T.Color().setHSL(.22+i%7*.018,.65,.33+i%5*.048));
  scene.add(this.blade);
 }
 inspect(){return this.blade.count;}
 reset(){this.last=this.clock=-1;this.p.forEach(q=>q.at=-10);this.blade.count=0;}
 update(time:number,speed:number,h:number,contacts:readonly TireContact[],hits:readonly number[]){
  if(time<this.clock)this.reset();
  this.clock=time;
  if(speed>=7&&time-this.last>=.052&&hits.some(v=>v>.20)){
   this.last=time;
   for(let i=0;i<hits.length;i++){
    const surface=contacts[i]?.surface;
    if(hits[i]<.20||!surface)continue;
    for(let n=0;n<6;n++){
     const q=this.p[this.next++%CAP],seed=this.next*2.13;
     [q.x,q.y,q.z]=surface;q.y+=.08;
     const kick=Math.sin(seed),back=Math.min(10,speed*.18);
     const side=1.2+Math.abs(kick)*3.4;
     q.vx=Math.sin(h)*back-Math.cos(h)*side+kick*1.3;
     q.vz=-Math.cos(h)*back-Math.sin(h)*side+Math.cos(seed)*1.4;
     q.vy=2.55+Math.abs(kick)*4.1;q.at=time;q.r=seed;
    }
   }
  }
  let k=0;
  for(const q of this.p){
   const age=time-q.at;
   if(age<0||age>.83||(q.vy*age-5.5*age*age)<-.05)continue;
   const a=this.dummy;a.position.set(q.x+q.vx*age,q.y+q.vy*age-5.5*age*age,q.z+q.vz*age);
   a.rotation.set(q.r+age*10,q.r-age*13,q.r*.61);a.scale.set(1.62-age,2.25-age,1.62-age);a.updateMatrix();
   this.blade.setMatrixAt(k++,a.matrix);
  }
  this.blade.count=k;this.blade.instanceMatrix.needsUpdate=true;
 }
}
