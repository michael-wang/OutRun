import * as T from 'three';
import {Kit,onRoad,type Label} from './kit';
import {berths,railway} from './places';
import {marketSigns,type MarketSigns} from './market-signs';
import {quaySigns,type QuaySigns} from './quay-signs';
import {landing} from './landing';
import {marketGate,marketRoof,marketStreet} from './fish-market';

const milk=0xfff5d9,ink=0x182d46,glass=0x144b61,blue=0x127895,foam=0x15c9bd,red=0xf14326,brass=0xffb526;
const signal=[red,0xffaf13,0x00a3ca,0xf75e2b,milk,0x19c8ba];

// Skin bent hulls, palm fronds, canvas and fins as one double-sided coloured
// surface. Hard folds stay crisp at the chines and the edge of each sail.
export class Skin{
 vertices:number[]=[];
 colors:number[]=[];
 tri(c:number,a:T.Vector3,b:T.Vector3,d:T.Vector3){
  this.vertices.push(...a.toArray(),...b.toArray(),...d.toArray());
  const rgb=new T.Color(c).toArray();this.colors.push(...rgb,...rgb,...rgb);
 }
 quad(c:number,a:T.Vector3,b:T.Vector3,d:T.Vector3,e:T.Vector3){
  this.tri(c,a,b,d);this.tri(c,d,b,e);
 }
 build(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
 }
}

function bunting(k:Kit,skin:Skin,from:T.Vector3,to:T.Vector3,dip:number,n:number,scale:number,phase:number){
 const at=(t:number)=>{
  const v=from.clone().lerp(to,t);v.y-=dip*4*t*(1-t);return v;
 };
 for(let j=0;j<n;j++){
  const a=at(j/n),b=at((j+1)/n),u=at((j+.09)/n),v=at((j+.8)/n);
  k.beam(ink,a,b,.053);
  const tip=at((j+.62)/n);
  tip.y-=scale*(1.25+.26*Math.sin(phase+j*7));
  tip.x+=scale*.67;tip.z+=scale*.46;
  skin.tri(signal[(j+phase)%signal.length],u,v,tip);
 }
}

function trawler(p:Kit,skin:Skin,i:number){
 const paint=[blue,red,0x157974,0x1b5885,0xf87131][i%5];
 const net=i%3===1,fly=!net&&i%3!==0,y=fly?11.32:8.26,mast=y+(net?4:8)+i%4;
 // Increasing flare from the waterline to the white rubbing strake.
 const stations=net?[[-12,2.4,.55],[-9,4,.25],[0,4.3,.12],[7,3.79,.22],[10,2.94,.73],[12.8,.1,1.53]]:[[-15,1.9,.5],[-11,4.1,.23],[0,4.48,.14],[8,4.21,.34],[12,3.24,1.25],[15.7,.1,2.28]];
 for(const side of [-1,1]){
  const at=(j:number,t:number)=>{
   const [z,w,r]=stations[j];return p.at(side*w*(.78+.22*t),-1+t*(4.71+r),z*(.92+t*.09));
  };
  for(let j=0;j<stations.length-1;j++){
   for(const [a,b,c] of [[0,.39,0x28323f],[.39,.67,paint],[.67,.83,milk],[.83,.9,paint],[.9,1,milk]]){
    skin.quad(c,at(j,a),at(j+1,a),at(j,b),at(j+1,b));
   }
   const a=at(j,1),b=at(j+1,1),up=new T.Vector3(0,1.04,0);
   p.beam(ink,a,b,.18);p.beam(milk,a,a.clone().add(up),.103);
   p.beam(milk,a.clone().add(up),b.clone().add(up),.099);
   skin.quad(0xbac6bd,a,b,p.at(0,a.y,stations[j][0]),p.at(0,b.y,stations[j+1][0]));
  }
  for(let j=-8;j<=8;j+=3.8){
   p.beam(ink,p.at(side*4.19,4.2,j),p.at(side*4.54,2.3,j),.075);
   p.shape(6,j<1?ink:0xf58232,side*4.51,2.52,j,.84,1.3,1.12);
  }
 }
 for(let deck=0;deck<(fly?2:1);deck++){
  const a=p.child(0,3.84+deck*3.04,net?1.8:-2+deck*.73),w=3.76-deck*.61;
  a.box(milk,0,1.44,0,2*w,3.04,10.4-deck*2.4);
  a.box(glass,0,2.11,0,2*w+.16,1.29,10.6-deck*2.4);
  for(const s of [-1,1]){
   for(let j=-2;j<=2;j++)a.box(milk,s*(w+.09),2.14,j*(2.4-.58*deck),.12,1.34,.17);
   for(let j=-2;j<=2;j++)a.box(milk,j*w*.469,2.1,s*(5.32-deck*1.2),.155,1.31,.14);
   a.box(blue,0,.96,s*(5.22-1.2*deck),w*2,.21,.095);
   a.pole(ink,s*(w-.31),3.41,-3.13,.3,1.46);
  }
  a.box(paint,0,2.99,0,w*2+.98,.31,11.4-deck*2.4);
  a.box(milk,0,3.24,0,w*2+1.06,.22,11.48-deck*2.4);
 }
 p.pole(milk,0,y-.6,-2,1.4,1.48);
 p.box(milk,0,y+.26,-2,4.5,.43,.84);
 p.pole(ink,0,(mast+4)*.5,-4,.34,mast-4);
 p.pole(milk,0,mast+.33,-4,.18,1.8);
 p.box(milk,0,mast-3.8,-4,10.1,.23,.26);
 for(const s of [-1,1]){
  p.beam(ink,p.at(0,mast-1,-4),p.at(4.86*s,mast-3.86,-4),.058);
  p.beam(ink,p.at(0,mast-.43,-4),p.at(4.18*s,4.12,-10.7),.061);
  p.beam(milk,p.at(s*2.45,y-1.46,-1),p.at(s*4.04,mast+1.7,-1),.085);
 }
 if(net){
  // A shorter inshore netter with an open aft deck and transverse winch.
  for(const s of [-1,1]){
   p.box(paint,s*2.98,5.37,-7.92,.4,3.06,.73);
   p.shape(1,brass,s*2.55,6.38,-7.92,3.65,.33,3.65,0,0,Math.PI/2);
  }
  p.shape(1,0x137269,0,6.38,-7.92,3.15,5.05,3.15,0,0,Math.PI/2);
  for(let j=-3;j<=3;j++)p.shape(6,red,j*.68,7.83,-7.24,.71,.71,.71);
  return;
 }
 for(let j=-4;j<=4;j++)p.shape(6,milk,j*1.06,mast-4.35,-4,.4,.78,.4);
 if(!fly){
  for(const s of [-1,1]){
   p.beam(milk,p.at(s*3,4,1),p.at(s*12,14,2),.28);
   p.beam(ink,p.at(0,mast,-4),p.at(s*12,14,2),.092);
  }
  return;
 }
 p.beam(milk,p.at(0,4.3,8),p.at(0,12.6,13.2),.39);
 bunting(p,skin,p.at(0,mast-.52,-4),p.at(0,12.6,13.2),1.26,9,.97,i);
 const flag=p.at(0,mast,-4),tail=p.at(4.3,mast+.5,-6.1);
 skin.quad(i%2?red:brass,flag,tail,p.at(0,mast-2.22,-4),p.at(4.28,mast-1.24,-6.09));
 p.beam(ink,p.at(0,12.6,13.2),p.at(0,5.96,15.2),.07);
 p.box(0x39867a,0,4.17,-9.84,5.4,1.31,3.3);
 for(let j=0;j<7;j++)p.shape(6,j%2?red:brass,-2.24+j*.72,5.08,-9.74,.56,.67,.6);
}

// A swordfish leaping from the corner of the auction house. A rounded
// cross-section keeps the silhouette readable as the road changes bearing.
function marlin(k:Kit,skin:Skin){
 const body=[[-9,2.1,.08],[-7,2.54,.88],[-4,2.57,1.68],[-1,2.1,1.84],[3,1.08,1.18],[6,-.35,.48],[7,-1,.24]];
 const ring=(j:number,l:number)=>{
  const [x,y,r]=body[j],a=l*Math.PI/6;
  return k.at(x,y+r*Math.cos(a),r*Math.sin(a)*.78);
 };
 for(let j=0;j<body.length-1;j++)for(let l=0;l<12;l++){
  const c=[0x073663,0x0875a1,0x31bad2,0xc9f9f6,0xfff8dc,0xf9e8ba][Math.min(l,11-l)];
  skin.quad(c,ring(j,l),ring(j,l+1),ring(j+1,l),ring(j+1,l+1));
 }
 const fin=(color:number,...xy:number[])=>{
  const p=(i:number)=>k.at(xy[i],xy[i+1],0);
  skin.tri(color,p(0),p(2),p(4));
 };
 fin(ink,-7.4,2.89,-14.6,2.55,-8.27,2.12);
 fin(0x074777,-3.9,3.47,-.26,7.19,3.45,1.93);
 fin(blue,-.34,6.68,4.16,3.55,2.8,1.94);
 fin(0x075481,6,-1.1,11.6,.6,7.16,-1.45);
 fin(0x16406a,6.44,-.65,6.84,-4.19,8.21,-.53);
 for(const sign of [-1,1]){
  k.orb(brass,-6.36,2.83,sign*.883,.63,.62,.19);
  k.orb(ink,-6.42,2.86,sign*.966,.43,.43,.12);
  skin.tri(0x12365b,k.at(-4.44,2.5,1.29*sign),k.at(-3.8,1.7,1.38*sign),k.at(2.02,-.78,2.22*sign));
 }
 for(const x of [-4,3])k.pole(ink,x,-2.7,0,.26,6.75);
 // Layered cut-steel surf under the leaping fish, seen over the eaves.
 for(let i=0;i<3;i++){
  const a=k.child(-8+7.8*i,-5.45,.46+.18*i);
  const crest=(t:number)=>.39+(i===2?2.43:1.42)*T.MathUtils.smoothstep(t,.19,1);
  for(let j=0;j<8;j++){
   const x=(j-4)*1.18,h=crest(j/8),v=crest((j+1)/8);
   skin.quad(i===1?blue:foam,a.at(x,0,0),a.at(x,h,0),a.at(x+1.18,0,0),a.at(x+1.18,v,0));
   skin.quad(milk,a.at(x,h,0),a.at(x,h+.212,0),a.at(x+1.18,v,0),a.at(x+1.18,v+.212,0));
  }
  const peak=crest(1);
  skin.quad(foam,a.at(4.72,0,0),a.at(4.72,peak,0),a.at(5.84,0,0),a.at(5.24,peak-.66,0));
  skin.tri(milk,a.at(4.54,peak+.2,.02),a.at(6.19,peak-.77,.02),a.at(4.67,peak-.52,.02));
  for(let j=0;j<4;j++)a.orb(milk,4.22+j*.51,peak+.06-.085*j*j,.06,.98-j*.118,.73-j*.09,.42);
 }
 for(let j=0;j<5;j++){
  const x=-4.45+j*1.3,y=3.11-j*.23;
  skin.tri(0x3fcada,k.at(x,y,1.27),k.at(x+.34,y,1.28),k.at(x+.85,y-.92,1.574));
 }
}

function palm(p:Kit,skin:Skin,h:number){
 p.beam(0x886345,p.at(.78,-6,0),p.at(0,h*.64,0),.5);
 const crown=p.child(-.75,h,.39);
 p.beam(0x84674d,p.at(0,h*.64,0),crown.p,.4);
 for(let i=0;i<16;i++){
  const d=crown.child(0,0,0,i*2.4),r=3.6+Math.cos(i*4),fall=i%4-1.78;
  const mid=(t:number,s:number)=>d.at(r*t,h/10*Math.sin(t*3.14)+fall*t-.26*Math.abs(s),s*.61*Math.sin(t*3.14));
  for(let j=0;j<9;j++)for(const side of [-1,1]){
   const t=j/9;
   skin.quad(i%2?side===1?0x397945:0x66932d:side===1?0x276445:0x8ab948,
    mid(t,0),mid(t+.072,side),mid(t+.12,0),mid(t+.167,side));
  }
 }
}
function stall(a:Kit,skin:Skin,c:number){
 for(const side of [-1,1]){
  a.pole(blue,side*2.85,1.63,0,.1,3.26);
  for(let j=0;j<9;j++){
   const x=(j-4.5)*.76;
   skin.quad(j%3===1?milk:c,a.at(x,4,0),a.at(x+.76,4,0),a.at(x,3.15,side*2.5),a.at(x+.76,3.15,side*2.5));
   a.box(j%3===1?milk:c,x+.38,3,side*2.5,.76,.32,.07);
  }
 }
 a.box(blue,0,.47,.3,5.6,.93,1.41);
 for(let i=-2;i<=2;i++){
  a.box(milk,i*1.08,1.08,.4,.978,.33,1.04);
  for(let j=-1;j<=1;j++)a.orb(j>0?0xd87045:0x66889b,i*1.08+j*.25,1.29,.4,.21,.14,.68);
 }
}

// The marque and broad faces point down the approach; the open auction bays
// remain on the side street. Keep the pedestrian crossing and bus apron clear.
function auction(k:Kit,skin:Skin,art:MarketSigns){
 const hall=onRoad(k,3462,33,0,Math.PI/2);
 marketRoof(hall);
 const rear=hall.child(-33.37,0,0,Math.PI/2);
 rear.box(blue,0,5,.18,25.2,9.6,.34);
 for(let j=-6;j<=6;j++){
  rear.box(glass,j*1.88,5.34,.39,1.81,5.8,.13);
  rear.box(milk,j*1.88,5.47,.49,.14,5.76,.27);
 }
 rear.box(red,0,7.54,.55,25.2,.48,.44);
 rear.box(ink,0,2.33,.55,25.2,.52,.46);
 const face=hall.child(33.37,0,0,-Math.PI/2);
 const sign=face.child(-1.32,11.45,2.79,.22);
 marketGate(face,sign,art);
 marlin(sign.child(.65,7.97,0),skin);
}
function quayside(k:Kit,skin:Skin,labels:Label[],art:MarketSigns){
 const wharf=onRoad(k,3200);wharf.p.y=0;
 // A second line of moving colour below the rigging, parallel to quay traffic.
 for(const [j,f] of [-64,-36,38,65,93,124,174].entries()){
  const p=wharf.child(-22.5,3.56,-f,Math.PI*.5*(f>0?-1:1));
  if(j>2&&j!==5)stall(p,skin,j%2?0x168b91:0xd9502c);
 }
 for(let j=5;j<=9;j++){
  const a=wharf.at(-20,11.2+Math.sin(j*5),93-31*j);
  wharf.pole(0x286879,-20,(a.y+3.56)/2,93-31*j,.176,a.y-3.56);
  if(j===9)break;
  const b=wharf.at(-20,11.2+Math.sin((j+1)*5),62-31*j);
  bunting(k,skin,a,b,1.6,14,1.34,j);
 }
 for(const [i,d] of [11,148,291].entries()){
  const a=wharf.child(i===2?-72:-32,3.56,-d);
  for(const side of [-1,1]){
   const boom=(t:number,y:number)=>a.at(-17*t,11+t*15+y,3*t+side*.74);
   a.beam(brass,boom(0,1.6),boom(1,1.6),.27);
   for(let j=0;j<12;j++)a.beam(0xe58d1e,boom(j/12,j%2*1.6),boom((j+1)/12,(1-j%2)*1.6),.18);
  }
  a.box(0xd07322,-17,13,3,2.34,1.44,1.42);
  a.box(milk,0,10.3,0,5.8,.22,6.79);
  a.box(ink,0,6.02,0,5.4,.62,6.4);
  a.beam(ink,a.at(0,12,0),a.at(4.9,14.12,0),.17);
  a.box(0xe57b22,5.01,13.32,0,2.49,2.26,4.32);
 }
 for(const [i,s] of [2653,2665,2698,2730,2751,2787,2799,2840,2867,2935,2993,3030,3059,3501,3545].entries()){
  palm(onRoad(k,s,(s>2910&&s<3100?1:-1)*(17.8+i%4*1.46),0,i*.905),skin,9.15+3*Math.sin(2*i));
 }
 let j=0;
 for(const a of labels){
  if(a.z> -2550||a.z< -3450||a.x< -80||a.x>285||a.w<5||a.h>1.5)continue;
  const shop=new Kit(k.write,new T.Vector3(a.x,a.y,a.z),a.angle);
  if(Math.sin(a.angle)<.45)continue;
  const d=a.w*.43;
  // Rails of tea-coloured bamboo, lit shades and hanging shop curtains.
  shop.box(ink,0,-.62,.32,d*2,.12,.15);
  for(let i=-2;i<=2;i++){
   const x=d*i*.36;
   if(j%3===0)shop.box(i===0?milk:0x14556a,x,-1.47,1.01,d*.33,.78,.062);
   else{
    shop.pole(ink,x,-.88,.6,.036,.71);
    shop.orb(i%2?brass:red,x,-1.55,.63,.51,.78,.56);
   }
  }
  j++;
 }
 auction(k,skin,art);
 const rail=railway(k,0);
 for(const side of [-1,1]){
  rail.box(0x455e6b,side*5.92,-1.23,0,.29,1.52,774);
  rail.box(milk,side*6.05,-.26,0,.32,.22,774);
  rail.box(0x078788,side*6.08,-1.21,0,.34,.31,774);
  for(let j=-72;j<72;j++){
   rail.box(0x52818a,side*6,.49,j*4.8,.115,1.16,.15);
  }
  rail.box(ink,side*6,1.07,0,.13,.105,698);
 }
}

// Only the working harbour is upgraded. A distant crossing still sees
// the inexpensive greybox fleet while the near geometry is retired.
export function harbourScene(scene:T.Scene,proxies:T.Group,labels:Label[],
 model:(draw:(k:Kit)=>void)=>T.Group,label:(a:Label)=>T.Mesh){
 let town:T.Group|undefined,skin:ReturnType<Skin['build']>|undefined;
 let quay:T.Group|undefined,plates:ReturnType<QuaySigns['build']>|undefined;
 let stalls:T.Group|undefined,signs:ReturnType<MarketSigns['build']>|undefined;
 return (s:number)=>{
  const visible=s>1700&&s<4680;
  proxies.visible=!visible;
  // Build the near boats and market on the loading screen, before the
  // first approach. The cheap fleet still owns the view until the reveal.
  if(s<4680&&!town){
   const faces:Label[]=[],shape=new Skin(),art=marketSigns(),prints=quaySigns();
   town=model(root=>{
    const k=new Kit(root.write,undefined,0,a=>faces.push(a));
    const base=onRoad(k,3200);base.p.y=0;
    berths.forEach((f,i)=>i&&trawler(base.child(i<6?-45:-61,0,-f,.064*Math.sin(i*3.9)),shape,i));
    quayside(k,shape,labels,art);
   });
   stalls=model(k=>marketStreet(k,art,labels));stalls.name='白帆 · 拍賣場與攤棚';
   signs=art.build();
   quay=model(k=>landing(k,shape,prints,labels));quay.name='白帆 · 卸魚與港街';
   plates=prints.build();town.add(quay,plates);
   skin=shape.build();town.add(skin,stalls,signs);
   for(const a of faces)town.add(label(a));
   town.name='白帆 · 早市';scene.add(town);
  }else if(s>=4680&&town){
   town.removeFromParent();town.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});
   for(const m of [signs!,plates!]){
    m.geometry.dispose();m.material.map?.dispose();m.material.dispose();
   }
   quay=undefined;plates=undefined;
   stalls=undefined;signs=undefined;
   skin!.geometry.dispose();skin!.material.dispose();town=undefined;skin=undefined;
  }
  if(town)town.visible=visible;
  if(quay&&plates)quay.visible=plates.visible=visible;
  if(stalls&&signs)stalls.visible=signs.visible=s>2850&&s<3590;
 };
}
