import {Group,MathUtils,Quaternion,type Mesh} from 'three';
import {cyclistCrashFlight} from '../mountain/wild-ridge-cyclist';
import {twoWheelRider} from './kit';
import {model} from './world';
import {finish,point} from './route';

// Keep the seated figure batched. Build the four articulated limbs only on
// first contact, then reuse them on retries. The rain cape stays on the rider.
export function flyingRider(paint:number,bike:boolean,local:boolean,trim:boolean,torso?:Mesh){
 const body=torso?new Group():model(k=>twoWheelRider(k.child(0,-1.05,0),paint,bike,local,trim,true));
 if(torso){torso.position.y=-1.05;body.add(torso);}
 const limbs=[-1,1].map(side=>{
  const arm=model(k=>{
   k.beam(0x344b64,k.at(0,0,0),k.at(side*.13,-.24,0),.142);
   k.beam(0xbf9069,k.at(side*.13,-.24,0),k.at(side*.21,-.48,-.107),.096);
   k.box(0x312d35,side*.21,-.5,-.107,.124,.128,.104);
  });
  const leg=model(k=>{
   k.beam(0x25334b,k.at(0,0,0),k.at(side*.084,-.275,-.152),.164);
   k.beam(0x374b5b,k.at(side*.084,-.275,-.152),k.at(side*.135,-.551,.067),.133);
   k.box(0x252735,side*.135,-.58,.009,.15,.103,.261);
  });
  arm.position.set(side*.17,.291,0);leg.position.set(side*.109,-.132,.027);
  body.add(arm,leg);
  return {arm,leg,side};
 });
 const inverse=new Quaternion();
 const smooth=(x:number)=>MathUtils.smoothstep(x,0,1);
 function pose(rider:Group,root:Group,t:number,s:number,x:number,push:number,speed:number,closing:number){
  const flight=cyclistCrashFlight(t,speed,closing);
  // The frame slides independently. Locate the rider on the road under
  // their own trajectory before converting back to the bike's local axes.
  const land=smooth((t-.49)/.61);
  point(Math.min(finish,s+flight.forward),x+.74*push*flight.side,flight.height,rider.position);
  rider.position.sub(root.position).applyQuaternion(inverse.copy(root.quaternion).invert());
  rider.rotation.set(-1.85*smooth(t/.68),-push*1.07*smooth(t/.78),push*(-.30-1.15*smooth(t/.66)),'YXZ');
  limbs.forEach(({arm,leg,side},i)=>{
   const flail=Math.sin(t*24+i*1.7)*(1-land);
   // Homeward faces -Z. Throw the hands out past the helmet on takeoff.
   arm.rotation.set(.92-flail*.69,-.22*side,side*(.64+.54*flail+.76*(1-land)));
   leg.rotation.set(-.26-flail*.57,0,side*(.33+.28*flail));
  });
 }
 return {body,pose};
}
