import * as T from 'three';
import type {WheelContact as Contact} from './shoulder-contact';
import type {Setup} from './shoulder-settings';

type Road={
 sample:(s:number)=>{h:number;g:number;bank:number};
 point:(s:number,x:number,y:number,out:T.Vector3)=>T.Vector3;
};
type Ground=Contact['kind'];
const palettes:Record<Exclude<Ground,'asphalt'>,number[]>={
 soil:[0xd8a673,0xb87f4a,0x80532f,0xf1c68b],gravel:[0xb9b0a2,0x746b5e,0xdcd4c3,0x888680],
 mud:[0x67432a,0x986b43,0xc5a278,0x604336],sand:[0xf6dcab,0xc1995d,0xd9b171,0xffedbd],
 grass:[0x9fca3c,0x60952b,0xcbd75b,0x49741c],hay:[0xe7c56f,0xaa8133,0xead99a,0xbc9c49],
 leaf:[0xc68832,0xa76524,0xe5c756,0xaa8637]
};
function grain(){
 const data=new Uint8Array(64*64*4);
 for(let i=0;i<4096;i++){
  const x=i%64/32-1,z=(i>>6)/32-1;
  const r=1-x*x-z*z+.14*Math.cos(z*15+x*4)*Math.sin(x*9)+.09*Math.sin(x*25-z*13);
  data.fill(255,i*4,i*4+3);
  data[i*4+3]=Math.min(255,Math.max(0,r)**1.3*(128+110*Math.random()));
 }
 const tex=new T.DataTexture(data,64,64);
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;
 tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
// Two fixed buffers. The fine layer lies along the ground plane and the
// second carries spinning chips, stones, droplets and short wheel prints.
function layer(scene:T.Scene,capacity:number,{point,sample}:Road,mist=false){
 const geo=new T.BufferGeometry();
 const xyz=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage);
 const rgba=new T.BufferAttribute(new Float32Array(capacity*16),4).setUsage(T.DynamicDrawUsage);
 const uv=[],indices=[];
 for(let i=0;i<capacity;i++){
  const j=i*4;
  indices.push(j,j+1,j+2,j+2,j+1,j+3);
  uv.push(0,0,0,1,1,0,1,1);
 }
 geo.setIndex(indices);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('position',xyz);geo.setAttribute('color',rgba);
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,vertexColors:true,depthWrite:false,map:mist?grain():null});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(geo,mat);mesh.visible=false;mesh.frustumCulled=false;
 mesh.name=mist?'shoulder-dust':'shoulder-fragments';mesh.renderOrder=mist?2:3;scene.add(mesh);
 const center=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
 const pool=Array.from({length:capacity},()=>({
  at:0,x:0,y:0,carry:0,vx:0,vy:0,vz:0,angle:0,spin:0,age:0,ttl:0,width:0,length:0,
  tint:new T.Color(),alpha:1,bounce:0,mark:false
 }));
 let cursor=0,count=0;
 function spawn(w:Contact,tint:number,ttl:number){
  const q=pool[cursor++%capacity];
  q.at=w.at;q.x=w.offset;q.y=.036;
  q.age=0;q.ttl=ttl;q.mark=false;q.tint.setHex(tint);
  q.carry=q.vy=q.vx=q.vz=q.spin=q.bounce=q.angle=0;q.alpha=1;
  return q;
 }
 function update(dt:number){
  if(!cursor)return;
  count=0;
  for(const q of pool){
   if(q.ttl<=0||(q.age+=dt)>=q.ttl)continue;
   const f=q.age/q.ttl;
   // Air entrained by the wheel briefly carries fragments with the car.
   // They shed that velocity rapidly. Residual dust stays by the contact.
   const decay=Math.exp(-dt*(mist?8:5.5));
   q.at+=dt*q.vz+q.carry*(1-decay)/9;q.carry*=decay;q.x+=dt*q.vx;
   q.angle+=dt*q.spin;
   if(mist){
    q.vx*=Math.exp(-dt*4);q.vz*=Math.exp(-dt*4);
    q.y+=dt*q.vy;
   }else if(!q.mark){
    q.y+=dt*(q.vy-6*dt);q.vy-=12*dt;
    if(q.y<.027){
     q.y=.027;q.vy=-q.vy*q.bounce;q.bounce*=.45;
     q.vz*=.4;q.vx*=.42;q.spin*=.56;
    }
   }
   const r=sample(q.at),cs=Math.cos(r.h),sn=Math.sin(r.h);
   point(q.at,q.x,q.y,center);
   const u=Math.cos(q.angle),t=Math.sin(q.angle);
   const growth=mist?1+.85*f:1;
   a.set(cs,r.bank,sn).multiplyScalar(q.width*growth);
   b.set(sn*u+cs*t,u*r.g+t*r.bank,-cs*u+sn*t);
   if(!mist&&!q.mark){
    const tilt=Math.sin(q.angle*1.7)*Math.min(1,q.y*12);
    b.multiplyScalar(1-.7*Math.abs(tilt));b.y+=tilt;
    a.set(cs*u-sn*t,0,sn*u+cs*t).multiplyScalar(q.width);
   }
   b.multiplyScalar(q.length*growth);
   const alpha=q.alpha*(mist?(1-f)**1.35:Math.min(1,(1-f)*3));
   for(let j=0;j<4;j++){
    const k=count*4+j;
    v.copy(center).addScaledVector(a,(j<2?-1:1)*(!mist&&!q.mark&&j%2?.24:1)).addScaledVector(b,j%2?1:-1);
    xyz.setXYZ(k,v.x,v.y,v.z);rgba.setXYZW(k,q.tint.r,q.tint.g,q.tint.b,alpha);
   }
   count++;
  }
  mesh.visible=count>0;
  if(!count){cursor=0;return;}
  geo.setDrawRange(0,count*6);xyz.needsUpdate=rgba.needsUpdate=true;
 }
 function clear(){mesh.visible=false;count=cursor=0;for(const q of pool)q.ttl=0;}
 function dispose(){clear();scene.remove(mesh);geo.dispose();mat.map?.dispose();mat.dispose();}
 return {spawn,update,clear,dispose,count:()=>count};
}

export function shoulderFX(scene:T.Scene,compact:boolean,road:Road,p:Setup,signal?:AbortSignal){
 const cloud=layer(scene,compact?100:168,road,true),chips=layer(scene,compact?300:512,road);
 const rnd=Math.random,scale=compact?.74:1;
 function clear(){cloud.clear();chips.clear();}
 signal?.addEventListener('abort',()=>{cloud.dispose();chips.dispose();},{once:true});
 function update(dt:number,speed:number,slip:number,brake:number,wet:number,contacts:Contact[]){
  if(p.legacy){if(chips.count()||cloud.count())clear();return;}
  const pace=Math.min(1,speed/75);
  const rate=Math.min(.055,dt)*scale*Math.min(1,speed/5)*(.3+pace)*(1+.48*brake+1.4*Math.abs(slip));
  for(const w of contacts){
   if(!rate||w.kind==='asphalt'||!w.weight)continue;
   const type=w.kind,grass=type==='grass'||type==='hay',blade=grass||type==='leaf';
   const liquid=type==='mud'?1:wet;
   const load=rate*w.weight*(w.rear?1.22:.78),side=-w.side;
   const dry=type==='mud'||type==='grass'||type==='leaf'?0:type==='hay'?.28:type==='gravel'?.42:1;
   const palette=palettes[type];
   const scatter=()=>side*(2.4+rnd()*5.3+3*pace)-slip*7;
   if((grass||type==='soil'||type==='mud'||type==='sand')&&w.rear){
    const q=chips.spawn(w,type==='grass'?0x405426:grass?0x745c2c:0x523620,grass?.62:.42);
    q.mark=true;q.alpha=(grass?.28:.17)*w.weight;q.length=Math.min(1.8,dt*speed*.55);
    q.at-=q.length;q.width=.146;q.angle=slip*.54;
   }
   if(p.alpha)for(let i=Math.floor(rnd()+load*.62*p.dust*dry*(1-liquid*.96));i>0;i--){
    const fine=rnd()<.28;
    // Backlit fine grains contrast against the darker, churned tread.
    const tint=type==='soil'?(fine?0xe4bf95:rnd()<.64?0xffdfac:0x935936):palette[rnd()<.64?0:1];
    const q=cloud.spawn(w,tint,p.life*(fine?1:.43+.29*rnd()));
    q.carry=fine?0:speed*.92;
    q.vx=scatter()*(fine?.22:1.6);q.vy=(fine?.18:.38)*rnd();
    q.vz=-(fine?.6:3+pace*7*rnd());q.angle=-side*rnd()*.68+slip;
    q.width=(.37+rnd()*.46)*p.size/100;q.length=(.64+pace*(.49+rnd()*1.1))*p.size/100;
    q.alpha=p.alpha*.01*(fine?.38:1);q.y+=rnd()*.24;
   }
   function fragments(n:number,water:boolean){
    for(let i=Math.floor(rnd()+n);i>0;i--){
     const straw=blade&&!water;
     const color=(water?palettes.mud:palette)[Math.floor(rnd()*4)];
     const q=chips.spawn(w,color,straw?p.fall*(.72+.28*rnd()):.37+.27*rnd());
     q.carry=speed*(.79+rnd()*.2);q.vx=scatter()*(.85+rnd())*(straw?1.45:1.08);q.vz=-1-rnd()*(1+pace*5);
     q.vy=(2.4+rnd()*3.68)*(.77+.39*pace)*Math.sqrt((water?p.splash:straw?p.lift:p.height)*.01);
     q.angle=6*rnd();q.spin=(rnd()-.5)*32;q.bounce=water?0:straw?.14:.4;
     q.length=straw?(.064+.128*rnd())*p.length*.01:water?.036+.056*rnd():.015+.052*rnd();
     q.width=q.length*(straw?(type==='leaf'?.52:.26):water?.34:.63);
     if(water)q.alpha=.74;
    }
   }
   if(type!=='mud')fragments(load*(blade?1.2*p.blades:type==='gravel'?.82*p.stones:.44*p.stones),false);
   if(liquid>0)fragments(load*1.05*p.splash*liquid*(blade?.15:1),true);
  }
  cloud.update(dt);chips.update(dt);
 }
 return {update,clear,stats:()=>({dust:cloud.count(),fragments:chips.count()})};
}
