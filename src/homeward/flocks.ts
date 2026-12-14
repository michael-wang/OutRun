import * as T from 'three';
import {point,sample} from './route';

// [where the birds cross, altitude, count, direction, kind]. Clearings and
// open shoulders only. No bird event in the gallery or the dark rain cell.
export const flights=[
 [3010,17,9,1,'gull'],[3420,19,6,-1,'gull'],[4010,15,8,1,'egret'],
 [5600,14,11,-1,'egret'],[6120,16,3,1,'kite'],[6850,19,9,-1,'swift'],
 [7610,20,3,-1,'kite'],[8060,15,10,1,'swift'],[8750,20,4,1,'kite'],
 [9260,17,7,-1,'swift'],[9660,21,3,-1,'kite'],[10280,16,8,1,'egret'],
 [11060,15,9,-1,'swift'],[11740,21,4,1,'kite'],[12420,17,7,-1,'swift'],
 [16200,22,8,-1,'gull'],[17100,14,2,1,'osprey'],[18950,18,4,-1,'kite'],[19506,13,5,-1,'tern'],[20268,16,8,1,'gull'],[20900,14,4,1,'tern']
] as const;

// One dynamic batch. Shoulders and wrists hinge separately. Elevation is
// measured above the road, so the sweeps never touch riders or pass through cars.
export function flocks(scene:T.Scene){
 const max=12*60,xyz=new T.BufferAttribute(new Float32Array(max*3),3),paint=xyz.clone();
 const g=new T.BufferGeometry();
 g.setAttribute('position',xyz.setUsage(T.DynamicDrawUsage));
 g.setAttribute('color',paint.setUsage(T.DynamicDrawUsage));
 const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
 const birds=new T.Mesh(g,mat);birds.name='岬角與山風';birds.frustumCulled=false;
 scene.add(birds);
 const shadow=new T.Color(0x192237),rust=new T.Color(0x59392b),milk=new T.Color(0xfffce6),steel=new T.Color(0x738899);
 const body=new T.Vector3(),across=new T.Vector3(),along=new T.Vector3();
 let last=-1,begin=0,prev=0;
 return (s:number,time:number)=>{
  const id=flights.findIndex(([u])=>s>=u-365&&s<u+94);
  birds.visible=id!==-1;
  if(id<0){last=-1;return}
  const [at,height,count,dir,kind]=flights[id];
  if(last!==id||time<prev||Math.abs(prev-time)>1){
   begin=time-(s-at+365)/73;last=id;
   const {h}=sample(at);
   across.set(Math.cos(h),0,Math.sin(h));along.set(Math.sin(h),0,-Math.cos(h));
  }
  prev=time;
  const t=time-begin-3.75;
  const large=kind==='osprey',sea=kind==='tern',kite=kind==='kite'||large,swift=kind==='swift',white=kind==='egret'||kind==='gull'||sea;
  let n=0;
  for(let j=0;j<count;j++){
   const seed=at+j*2.4,side=j%2?1:-1;
   const a=large||sea?T.MathUtils.clamp((s-at+87)*.0034+.12*t,-1.4,1.4)+.14*Math.sin(seed):t*.29+Math.sin(seed)*.34,bank=kite?.34*Math.cos(a):.16*Math.sin(2*a+seed);
   const spread=(large||sea?1-T.MathUtils.smoothstep(s-at,40,94):1)*(1-T.MathUtils.smoothstep(at-s,288,365))*(large?2.02:sea?1.29:kite?1.62:swift?.94:1.15)*(1+.16*Math.sin(seed*3));
   const d=dir*((kite?47:39)*Math.sin(a)+side*(3.3*j+1.8*Math.cos(seed)));
   const y=height+3.6*Math.sin(seed*1.7)+Math.sin(a*2+seed)*1.44+(kite?j*2.1:0);
   point(at,0,y,body).addScaledVector(across,d).addScaledVector(along,17*Math.cos(a)+j*2.48+6*Math.sin(seed));
   const yaw=(dir>0?-a:Math.PI+a)+(large?-.77:sea?-.37:0);
   const cos=Math.cos(yaw),sin=Math.sin(yaw);
   const ink=white?milk:shadow;
   const add=(x:number,z:number,h:number,c=ink)=>{
    const l=(z*cos-x*sin)*spread,r=(z*sin+x*cos)*spread;
    xyz.setXYZ(n,body.x+across.x*l+along.x*r,body.y+(h+bank*x)*spread,body.z+across.z*l+along.z*r);
    paint.setXYZ(n++,c.r,c.g,c.b);
   };
   const flutter=large?.16:sea?.38:kite?.09:swift?.64:.51;
   const pulse=(swift?25:kite?5:10.3)*(1+.05*Math.cos(seed))*t+seed;
   const flap=flutter*(.55+.45*Math.cos(t*1.9+seed));
   for(const w of [-1,1]){
    const elbow=(large?.27:.14)+flap*Math.sin(pulse),tip=elbow-(large?.36:.16)+flap*Math.sin(pulse-.85);
    const outer=kind==='egret'?steel:shadow,under=kite?rust:white?steel:shadow;
    add(0,.49,.02);add(w*.13,-.22,0,under);add(0,-.33,-.075);
    add(0,-.18,0);add(w*.24,-.66,0,under);add(0,-.53,-.1);
    add(0,.18,0);add(w*.54,.13,elbow);add(w*.47,-.26,elbow-.06,under);
    add(0,.18,0);add(w*.47,-.26,elbow-.06,under);add(0,-.17,0,under);
    add(w*.54,.13,elbow);add(w*1.13,-.3,tip,outer);add(w*.47,-.26,elbow-.06,under);
    if(large){
     // Broad mantle and three splayed primaries per wing. Extend the
     // silhouette against the sun, staying inside the existing buffer.
     add(w*.54,.13,elbow);add(w*1.07,-.05,tip+.075);add(w*1.13,-.3,tip);
     for(let k=0;k<3;k++){
      add(w*.81,-.08-.084*k,tip+.14);
      add(w*(1.28-.05*k),-.05-.185*k,tip+.046*k,shadow);
      add(w*.68,-.29,elbow-.126,under);
     }
    }
    if(kite){
     add(w*.52,-.09,elbow);add(w*1.02,-.44,tip,outer);add(w*.48,-.28,elbow-.05);
    }
   }
  }
  g.setDrawRange(0,n);xyz.needsUpdate=paint.needsUpdate=true;
 };
}
