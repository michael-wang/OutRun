import {BufferGeometry,CylinderGeometry,Float32BufferAttribute,MathUtils,type Scene,Vector3} from 'three';
import {Props,spike,stone} from './mesh';
import {windowAt,type Land} from './land';
import {plot} from './plots';

const {sin,cos,PI}=Math;
const {smoothstep:sm}=MathUtils;
const trunk=new CylinderGeometry(.31,.55,1,6);

// A broken skirt at each tier, no shared horizontal canopy line. Three
// silhouettes, instanced in short runs along the switchbacks.
function crown(seed:number){
 const g=new BufferGeometry(),pos:number[]=[],index:number[]=[];
 const rings=[[0,.4],[.19,.23],[.154,.51],[.4,.235],[.38,.4],[.69,.184],[.634,.264],[1,.006]];
 rings.forEach(([y,r],j)=>{
  for(let i=0;i<7;i++){
   const a=(i+.21*j)*2*PI/7+seed;
   const t=1+.19*cos(seed+i*7.4+j*13.17);
   const k=pos.length/3;
   pos.push(cos(a)*r*t,y-.044*sin(i*4+j*8.6+seed),sin(a)*r*t);
   if(j){
    const b=i===6?k-6:k+1;
    index.push(k-7,k,b-7,b-7,k,b);
   }
  }
 });
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setIndex(index);g.computeVertexNormals();
 return g;
}
const crowns=[crown(1.9),crown(4.3),crown(6.1)];
const noise=(v:number)=>.5+.5*sin(v*17.1+2*sin(71*v));

// After the first hairpin look back above a cut-over hollow to the left.
// On the last climb a gap on the opposite side catches the rising sun.
export function canopy(s:number,side:number){
 const first=windowAt(s,6065,6420,120)*(side<0?1:.39);
 const second=windowAt(s,7120,7410,122)*(side>0?.97:.56);
 const inlet=windowAt(s,5050,5570,120);
 const edge=side>0?1-sm(s,7800,7890):1-sm(s,7970,8420);
 return edge*(1-first-second)*(.82+.16*inlet+.092*sin(s*.043+2*side));
}
export function cedars(scene:Scene,land:Land){
 const p=new Props();
 for(let s=5000;s<8420;s+=5){
  if(s%255===0)p.flush(scene);
  for(const side of [-1,1]){
   const cover=canopy(s,side),dense=sm(cover,.35,.89);
   if(s>=7890&&cover<.12)continue;
   for(let row=0;row<5;row++){
    const k=s*2.952+row*128+side*12;
    const n=noise(k),bias=noise(k+12);
    const a=s+3.6*n,d=5.6+row*10+4.7*bias+1.36*sin(.092*s+.46*row);
    const v=plot(land,a,side,d);
    if(cover<.14||n>cover+.09||row>1&&!land.clear(v,3))continue;
    const young=row>1&&bias<.3;
    const h=(young?12:18)+9*dense+10.7*noise(k+70)+3*cos(a*.17);
    const r=(young?4.2:6.4)+3.1*n+2.4*dense;
    const y=v.y,base=.22+.28*noise(k+11)+(1-dense)*.11;
    const height=h*base+3.1,caliper=.42+.46*bias+.34*(h/36);
    v.y=y+height/2-1.6;
    p.put(v,caliper,height,caliper,bias<.45?0x68483a:0x7e5b46,k,trunk);
    v.y=y+h*base;
    const tint=bias<.26?0x1c4237:bias<.67?0x2b5941:0x4e7541;
    if(row<3){
     p.put(v,r,h*(1-base),r*.89,tint,k,crowns[(row+s)%3],.065*sin(k));
     if(row===0){
      v.y=y+1.1;
      p.put(v,1.64*caliper,4.9,1.64*caliper,0x594032,k,trunk);
      for(let i=0;i<3;i++){
       v.y=y+h*(base-.13)+i*1.17;
       const a=k+2.39*i,t=v.clone().add(new Vector3(1.8*sin(a),.61,1.8*cos(a)));
       p.beam(v,t,.18,0x604536);
      }
      // A few lower boughs reach inwards above the traffic. Keep the
      // entire skirt well above the chase eye, especially at the bends.
      if(dense>.52&&n<.69&&s<7800){
       const b=plot(land,a,side,d),reach=6.4+4.1*n;
       b.y=y+13.4+4.5*bias;
       const out=plot(land,a+2.8*cos(k),side,d-reach);
       out.y=b.y+2.7;
       p.beam(b,out,.51,0x4a3629);
       for(let j=0;j<4;j++){
        const tip=b.clone().lerp(out,.42+.26*j);
        tip.y+=1.28+.94*cos(k+j);
        tip.z+=1.21*cos(k*1.66+j);
        p.put(tip,6.3+sin(k),3.1+1.2*cos(j),6.2,j>2?0x3b633b:0x214437,k+j,stone,.28*sin(k*2));
       }
      }
     }
    }else{
     v.y+=h*(1-base)*.39;
     p.put(v,r,h*(1-base)*1.1,r,tint,k,spike);
    }
   }
   // Clusters of young trees form a second layer in the dark gaps between
   // the bare trunks, leaving the two openings over the valley intact.
   if(cover>.56)for(let j=0;j<3;j++){
    const k=s*1.12+4*j+side,u=noise(k*.47);
    if(sin(s*.083+side*.84)+u<.01)continue;
    const a=s+4*u,d=9+12*j+5*noise(k);
    const q=plot(land,a,side,d),w=6.2+4*u,h=4+7*noise(k+3);
    if(d>16&&!land.clear(q,6))continue;
    q.y+=h*.14;p.put(q,w,h,w*1.12,0x163b34,k,stone);
    q.y+=h*.36;q.x+=1.5*sin(k);
    p.put(q,w*.87,h*.61,w,noise(k+4)>.85?0x657c37:0x355a32,k,stone,.3*sin(k));
   }
   for(let j=0;j<5;j++){
    const t=s*3.1+j*7.2+side,a=s+noise(t+40)*5;
    const d=3.3+j*2.73+2.26*noise(t);
    const v=plot(land,a,side,d),rock=noise(t+9)>.74;
    const scale=1.3+2.7*noise(t+3);
    const height=scale*(rock?.86:.69)*(.64+.48*dense);
    v.y+=height*.15;
    const leaf=noise(t-5)<.22?0x6d8d3c:0x345335;
    p.put(v,scale*1.32,height,scale,rock?0x6e7161:leaf,t,stone,.35*sin(t));
    if(!rock&&j===0){
     v.y+=.37*height;
     p.put(v,scale*.72,height*.9,scale*.64,0x799947,t,stone,.5*cos(t));
    }
   }
  }
 }
 p.flush(scene);
}
