import * as T from 'three';

const {cos,sin,PI}=Math;
const V=T.Vector3;

// Author each shape once, in metres. Bark carries local grain coordinates.
// On plants, profile stores exposure of the tips, skylight and fade distance.
class Shape{
 positions:number[]=[];
 uv:number[]=[];
 colors:number[]=[];
 data:number[]=[];
 indices:number[]=[];
 tint=new T.Color();
 vertex(v:T.Vector3,u:number,t:number,color:number,k:number,a:number,b:number,c:number){
  this.positions.push(v.x,v.y,v.z);this.uv.push(u,1-t);
  this.tint.setHex(color).multiplyScalar(k).toArray(this.colors,this.colors.length);
  this.data.push(a,b,c);
  return this.positions.length/3-1;
 }
 quad(i:number,n:number){
  this.indices.push(i,i+1,i+n,i+1,i+n+1,i+n);
 }
 finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
  g.setAttribute('profile',new T.Float32BufferAttribute(this.data,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
  g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
}

// Tapered segments for the root flares, dead wood and weight-bearing limbs.
function limb(g:Shape,start:T.Vector3,end:T.Vector3,r:number,tip:number,c:number){
 const axis=end.clone().sub(start).normalize(),a=new V().crossVectors(new V(0,1,0),axis).normalize();
 const b=new V().crossVectors(axis,a);
 for(let j=0;j<2;j++)for(let i=0;i<=4;i++){
  const q=i*PI/2,w=j?tip:r;
  const v=(j?end:start).clone().addScaledVector(a,w*cos(q)).addScaledVector(b,w*sin(q));
  const k=g.vertex(v,0,0,c,.68+.29*sin(q),i*.09,v.y*.08,0);
  if(!j&&i<4)g.quad(k,5);
 }
}

function stem(distant=false){
 const g=new Shape();
 if(distant){
  for(let j=0;j<2;j++)for(let i=0;i<=5;i++){
   const a=-i*PI*.4,r=j?.24:.52;
   const k=g.vertex(new V(r*cos(a),j?17:-2,r*sin(a)),0,0,0x564333,.82,i*.2,j,0);
   if(!j&&i<5)g.quad(k,6);
  }
  return g.finish();
 }
 const rings=[[-2,.78],[.04,.81],[.6,.679],[1.8,.51],[5,.44],[10,.38],[16,.283],[24,.175],[30,.05]];
 for(let j=0;j<rings.length;j++)for(let i=0;i<=12;i++){
  const [y,r]=rings[j],a=-PI*i/6;
  const w=r*(1+.086*sin(5*a+y*.13)+.061*cos(3*a-y*.21)+.021*cos(4*a+y*.3));
  const p=new V(w*cos(a)+.48*sin(y*.089),y,w*sin(a)+.08*sin(.3*y));
  const k=g.vertex(p,0,0,j<3?0x443e32:0x604638,.41+.127*Math.min(j,5)+.21*sin(5*a),i/12,y*.066,0);
  if(j<rings.length-1&&i<12)g.quad(k,13);
 }
 for(let i=0;i<7;i++){
  const a=i*2.4,u=new V(cos(a),0,sin(a));
  const mid=u.clone().multiplyScalar(.92).setY(.112);
  limb(g,new V(0,1.13+.52*sin(7*i),0),mid,.38,.248,0x5c4534);
  limb(g,mid,u.multiplyScalar(1.93+sin(i)*.25).setY(-.62),.26,.03,0x54442e);
 }
 for(let i=0;i<15;i++){
  const a=2.4*i,y=4.6+i*.79+.56*cos(12*i),span=.58+.29*(1+sin(i*95));
  const p=new V(.48*sin(y*.089),y,0);
  limb(g,p,p.clone().add(new V(cos(a)*span,.24+sin(4*i)*.48,sin(a)*span)),.093,.023,0x48372e);
 }
 return g.finish();
}

// A three-plane core seen from across the river. The facets fold away from
// the stem and never rotate with the camera.
function spire(form:number){
 const g=new Shape();
 for(let i=0;i<3;i++){
  const a=i*PI/3+.17*form;
  for(let j=0;j<=3;j++)for(let n=-1;n<=1;n++){
   const h=j/3,w=n*6.6,z=(n===0?-.4:1.26)*(1-h);
   const p=new V(.31+w*cos(a)+z*sin(a),9.1+22.9*h,-z*cos(a)+w*sin(a));
   const k=g.vertex(p,((i+form)%2+(n+1)*.5)/3,1-h,0xffffff,.65+.44*h,.19+.51*h,.32+.64*h,3800);
   if(j<3&&n<1)g.quad(k,3);
  }
 }
 return g.finish();
}

// Lower branches reach out over the shoulder. The front and underside have
// separate fans so a branch retains its depth while passing it or looking up.
function arms(){
 const g=new Shape(),bark=new Shape();
 for(let i=0;i<18;i++){
  const a=2.4*i,k=i/18,l=(1-.63*k)*(4.28+1.1*cos(15*i))+(i===0?1.62:0);
  const v=new V(cos(a),0,sin(a)),w=new V(-sin(a),0,cos(a));
  const root=new V(.32,9.6+i*.82+.7*cos(i*57),0);
  const dip=-.46+1.79*sin(i*9+1.36);
  const elbow=root.clone().addScaledVector(v,l*.58);elbow.y+=dip;
  limb(bark,root,elbow,.12,.057,0x503e32);
  const end=elbow.clone().addScaledVector(v,l*.34);end.y+=.58;
  limb(bark,elbow,end,.062,.015,0x503e32);
  for(let plane=0;plane<2;plane++)for(let j=0;j<4;j++)for(let d=-1;d<=1;d+=2){
   const t=j/3;
   const p=root.clone().addScaledVector(v,(l+.72)*t);
   p.y+=dip*Math.min(t*1.7,1)+1.11*t*t;
   const plume=.68+.32*sin(t*PI)+.17*sin(19*i+2*t);
   p.y+=(plane?-.76:1.85)*d*plume;
   p.addScaledVector(w,(plane?1.94:.65)*d*plume+.52*sin(i+t*3));
   const idx=g.vertex(p,(2+t)/3,(1-d)*.125,0xffffff,.43+.52*t+.15*d,t,.32+.30*k,325);
   if(d<0&&j<3)g.quad(idx,2);
  }
  // Stagger smaller branchlets below the main wood so the lowest tiers
  // don't end in a continuous, straight edge seen from the road.
  if(i<9)for(const sign of [-1,1]){
   const mid=root.clone().lerp(elbow,.73);
   const tip=end.clone().addScaledVector(w,sign*(1.91+cos(i*7)));
   tip.y-=1.25+sin(i*3+sign);
   for(let j=0;j<=1;j++)for(const dir of [-1,1]){
    const p=(j?tip:mid).clone();
    p.y+=dir*(j?1.48:.73);p.addScaledVector(w,dir*sign*.82);
    const ix=g.vertex(p,(2+j)/3,(1-dir)*.125,0xffffff,.45+.38*j,j*.68,.33,314);
    if(!j&&dir<0)g.quad(ix,2);
   }
  }
 }
 return [g.finish(),bark.finish()];
}

// A frond is a five-section arc with a folded midrib. Each plant has
// upright new growth and outer leaves arching down over the rock.
function fern(){
 const g=new Shape();
 for(let i=0;i<13;i++){
  const a=i*2.4,k=i/13,h=.47+1.52*k+.21*sin(i*72),l=(1-k*.78)*(1.7+.55*cos(8*i));
  for(let j=0;j<=5;j++)for(let side=-1;side<=1;side++){
   const t=j/5,x=t*l,z=side*(.35+.17*t),y=h*t+.70*sin(t*PI)-.12*Math.abs(side)+.08*sin(8*a)*t;
   const p=new V(x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a));
   const n=g.vertex(p,(2+t)/3,.25+.125*(1+side),0xffffff,.29+.82*t+.26*k,t,.26+.50*t,206);
   if(j<5&&side<1)g.quad(n,3);
  }
 }
 return g.finish();
}

function thicket(grass:boolean){
 const g=new Shape(),n=grass?4:8;
 for(let i=0;i<n;i++){
  const angle=i*2.4,side=sin(angle),front=cos(angle),h=.81+.16*cos(12*i);
  for(let j=0;j<3;j++)for(let k=-1;k<=1;k++){
   const t=j/2,x=k*.79,z=t*(grass?.28:.49)+.14*Math.abs(k);
   const p=new V(x*front-z*side,t*h-.07-.13*Math.abs(k)*t,x*side+z*front);
   const slot=grass?.75:.5;
   const a=g.vertex(p,(2.5+k*.5)/3,slot+.25*(1-t),0xffffff,.18+.75*t,t*.68,.21+.43*t,grass?147:435);
   if(k<1&&j<2)g.quad(a,3);
  }
 }
 return g.finish();
}

function boulder(){
 const g=new T.DodecahedronGeometry(1,1);
 const v=g.getAttribute('position'),profile:number[]=[],colors:number[]=[];
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
  const band=sin(9*x+13*y+1.7*z),d=.95+.064*band+.069*sin(7*z-8*x+3*y);
  const height=Math.min(y*d,.69+.078*band)+.21*x-.06*z;
  v.setXYZ(i,x*d+.15*y,height,z*d);
  profile.push(.51+.48*height,.82+.17*cos(6*x+z),470);
  new T.Color(0x716e65).multiplyScalar(.58+.24*y+.18*band).toArray(colors,colors.length);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('profile',new T.Float32BufferAttribute(profile,3));
 g.computeVertexNormals();g.computeBoundingSphere();return g;
}

export function cedarShapes(){
 const [boughs,branches]=arms();
 return {stem:stem(),farStem:stem(true),spires:[spire(0),spire(1)],boughs,branches,
  fern:fern(),shrub:thicket(false),grass:thicket(true),rock:boulder()};
}
