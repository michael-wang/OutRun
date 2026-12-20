import * as T from 'three';
import {lamp} from './places';
import {beamDirection,beamGlare,beamVisible} from './beacon';
import {point,finish} from './route';

export const finaleDuration=5;
// Seconds from the finish, forward and lateral metres, height and colour.
export const fireworks=[
 [0,142,11,43,0xffce51],[.44,168,-57,53,0xff735d],[.98,193,93,60,0x75eaff],
 [1.8,180,-6,65,0xff855d],[2.2,160,62,40,0xf8dd5d],[2.8,175,-71,55,0x89e5ff],
 [3.25,170,23,50,0xffbc40],[3.72,194,-24,59,0xff6994],[4,190,72,60,0xffef9b],
] as const;
export function celebration(scene:T.Scene,journey=false){
 const c=document.createElement('canvas');c.width=c.height=96;
 const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'#ffffff');g.addColorStop(.11,'#fffbd7');g.addColorStop(.31,'#ffd15ccc');g.addColorStop(1,'#ff771100');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const flare=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthWrite:false,fog:false}));
 flare.position.copy(lamp).setY(78);scene.add(flare);
 // One points draw for all shells. Each particle has a short falling tail.
 const shells=fireworks.map(([delay,along,d,y,tint])=>({delay,origin:point(finish+along,d,y),color:new T.Color(tint)}));
 const count=journey?197:116,tail=journey?9:5;
 const velocity=Array.from({length:count},(_,i)=>new T.Vector3().setFromSphericalCoords(
  18+12*Math.sin(i*7.47)**2,Math.acos(2*i/count-1),2.4*i));
 const geometry=new T.BufferGeometry(),length=shells.length*tail*count;
 const positions=new T.BufferAttribute(new Float32Array(length*3),3);
 const colors=new T.BufferAttribute(new Float32Array(length*3),3);
 geometry.setAttribute('position',positions);geometry.setAttribute('color',colors);
 const stars=new T.Points(geometry,new T.PointsMaterial({vertexColors:true,size:journey?1.22:.84,transparent:true,
  fog:false,depthWrite:false,blending:T.AdditiveBlending}));
 stars.frustumCulled=false;stars.visible=false;scene.add(stars);
 const axis=new T.Vector3(),toCamera=new T.Vector3();
 return (camera:T.Camera,time:number,t:number,station:number,dusk=0)=>{
  flare.position.copy(lamp).setY(78);
  const distance=toCamera.subVectors(camera.position,flare.position).length();
  const direct=beamVisible(station)?beamGlare(beamDirection(time,axis).dot(toCamera.normalize())):0;
  flare.visible=distance<2450;
  // The lantern room is 12 m wide. Broad bloom only during a direct sweep.
  flare.scale.setScalar(Math.max(12,distance*.009)*(1+1.4*direct));
  flare.material.opacity=(.045+.045*dusk+.74*direct)*(1-T.MathUtils.smoothstep(distance,2120,2450));
  flare.position.lerp(camera.position,Math.min(.4,(journey?10.5:8.5)/distance));
  stars.visible=t>=0;
  if(!stars.visible)return;
  let j=0;
  for(const {delay,origin,color} of shells){
   const age=t-delay;if(age<0||age>1.87)continue;
   for(const v of velocity)for(let l=0;l<tail;l++){
    const a=Math.max(0,age-(journey?.023:.029)*l),r=(1-Math.exp(-1.15*a))*1.58;
    const power=(1-l/tail)*(1-T.MathUtils.smoothstep(age,.68,1.87))*1.8;
    positions.setXYZ(j,origin.x+v.x*r,origin.y+v.y*r-9*a*a,origin.z+v.z*r);
    const hot=journey?.36*Math.max(0,1-age*1.39):0;
    colors.setXYZ(j++,power*(color.r+hot),power*(color.g+hot),power*(color.b+hot));
   }
  }
  geometry.setDrawRange(0,j);positions.needsUpdate=colors.needsUpdate=true;
 };
}
