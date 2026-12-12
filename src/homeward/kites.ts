import * as T from 'three';
import {rays} from './places';
import {point,sample} from './route';

// Hand-sewn ray kites. The leading edge bows upward, the ribbon lags the wing.
// Anchors are on the festival lawn, off the racing line.
export function kites(scene:T.Scene,anchors:number[]){
 const items=rays.map(([s,d,height,r,color,trim,offset],i)=>{
  const wing=new T.BufferGeometry(),v:number[]=[],colors:number[]=[];
  const c=new T.Color();
  function vertex(x:number,y:number,z:number,tint:number){
   v.push(x*r,y*r,z*r);colors.push(...c.setHex(tint).toArray());
  }
  for(const side of [-1,1]){
   const tip=side*.99;
   vertex(0,.65,0,color);vertex(tip,.14,-.16,color);vertex(0,.04,.24,color);
   vertex(0,.04,.24,trim);vertex(tip,.14,-.16,trim);vertex(side*.54,-.21,-.01,trim);
   vertex(0,.04,.24,trim);vertex(side*.54,-.21,-.01,trim);vertex(0,-.68,0,trim);
   vertex(0,.57,.053,0xfff4db);vertex(.73*side,.23,.045,0xfff4db);vertex(0,.4,.16,0xfff4db);
   vertex(0,-.7,.024,color);vertex(.49*side,-.17,.058,color);vertex(0,-.16,.26,color);
  }
  const first=v.length/3,steps=24,idx=Array.from({length:first},(_,j)=>j);
  for(let j=0;j<=steps;j++){
   const t=j/steps,n=first+j*2;
   for(const side of [-1,1])vertex(side*.06,-.61-t*1.95,0,j%6<2?0xfff5c6:trim);
   if(j<steps)idx.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  const positions=new T.Float32BufferAttribute(v,3);
  wing.setAttribute('position',positions);wing.setAttribute('color',new T.Float32BufferAttribute(colors,3));wing.setIndex(idx);
  const mesh=new T.Mesh(wing,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const origin=point(s,d);origin.y=anchors[i];
  const line=new T.Line(new T.BufferGeometry().setFromPoints([origin,origin]),new T.LineBasicMaterial({color:0x665c55,transparent:true,opacity:.45}));
  line.frustumCulled=false;
  scene.add(mesh,line);
  return (time:number,station:number)=>{
   mesh.visible=line.visible=Math.abs(station-s)<1400;
   if(!mesh.visible)return;
   const angle=time*1.44+i*1.96;
   point(s+38+5*Math.cos(angle*.67),offset+4*Math.sin(angle),height+2*Math.sin(angle*.81),mesh.position);
   mesh.rotation.set(-.53,-sample(s).h+.14,.24*Math.sin(angle)+.24,'YXZ');
   line.geometry.attributes.position.setXYZ(1,mesh.position.x,mesh.position.y,mesh.position.z);
   line.geometry.attributes.position.needsUpdate=true;
   for(let j=0;j<=steps;j++){
    const t=j/steps;
    for(let a=0;a<2;a++){
     const n=first+2*j+a;
     positions.setXYZ(n,v[n*3]+r*t*(.36*Math.sin(angle*2-t*7)+.68),v[n*3+1]+t*r*.63,t*r*(.48*Math.cos(angle-t*4)-1.19));
    }
   }
   positions.needsUpdate=true;
  };
 });
 return (time:number,s:number)=>{for(const update of items)update(time,s)};
}
