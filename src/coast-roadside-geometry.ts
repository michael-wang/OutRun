import {INLAND_YARDS} from './coast-rural-layout';
import * as THREE from 'three';
import type {createTrack} from './track';
import {coastBeachHeight} from './scenery-cross-section';
import {COAST_SIDE_DRAINS,COAST_DRAIN_X,COAST_DRAIN_FREEBOARD,COAST_DRAIN_BRIDGES,coastDrainBridgeAt,coastPoleLinks,COAST_WIRE_ACROSS,COAST_WIRE_TIP_DROP,type CoastUtilityPole} from './coast-roadside-layout';
import {coastFarmVergeRanges,farmSwaleCenter} from './coast-farm-verge';

type Sample=ReturnType<typeof createTrack>['sample'];
type V=[number,number,number];

/** Everything is baked in the scenery Worker. An entire 1km channel and its
 * grating have one vertex-colour mesh, NOT hundreds of runtime grates.
 * The ground profile uses exactly the same U-section in the road Worker.
 */
class RoadsideBatch {
 positions:number[]=[];colors:number[]=[];indices:number[]=[];
 private palette=new Map<string,THREE.Color>();
 private shade(hex:string){
  let col=this.palette.get(hex);
  if(!col){col=new THREE.Color(hex);this.palette.set(hex,col);}return col;
 }
 quad(a:V,b:V,c:V,d:V,hex:string){
  const idx=this.positions.length/3,col=this.shade(hex);
  // Duplicate the back-face *vertices*, not just indices. Otherwise
  // computeVertexNormals() cancels both sides into a zero-length normal and
  // the shallow concrete channel becomes weirdly flat or dark.
  for(const p of [a,b,c,d,a,d,c,b]){
   this.positions.push(...p);this.colors.push(col.r,col.g,col.b);
  }
  this.indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3,
   idx+4,idx+5,idx+6,idx+4,idx+6,idx+7);
 }
 finish(name:string){
  if(!this.indices.length)return null;
  const geo=new THREE.BufferGeometry();geo.name=name;
  geo.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
  geo.setIndex(this.indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  return geo;
 }
}
function ground(sample:Sample,d:number,x:number,raise=0):V{
 const p=sample(d),v=p.position.clone().addScaledVector(p.right,x);
 v.y=coastBeachHeight(x,p.position.y,p.right.y,d)+raise;
 return [v.x,v.y,v.z];
}

// Crossfall raises the outer shoulder as a corner unwinds. Let walls vary in
// height there; carrying that crossfall through the channel would lift its bed
// even while the road descends. Both workers' chunk ends use absolute stations.
const rimProfiles=new WeakMap<Sample, Float64Array>();
const rimStep=6;
function drainRim(sample:Sample,d:number,roadY:number){
 let profile=rimProfiles.get(sample);
 if(!profile){
  const count=Math.ceil(COAST_SIDE_DRAINS.at(-1)!.end/rimStep)+1;
  profile=new Float64Array(count);
  const heights=new Float64Array(count);
  for(let i=0;i<count;i++){
   const p=sample(i*rimStep);
   heights[i]=p.position.y;
   profile[i]=Math.min(p.right.y*COAST_DRAIN_X.outerRoad,p.right.y*COAST_DRAIN_X.rightLip)-.18;
  }
  // Let level reaches drain locally. Protect both ends of each hill by more
  // than one concrete or water panel so interpolation cannot reverse its fall.
  const limit=(i:number,direction:number)=>{
   const rise=heights[i]-heights[i-1];
   for(let j=Math.max(1,i-4);j<=Math.min(count-1,i+4);j++)
    if(direction*(heights[j]-heights[j-1])<-.0003*rimStep)
     return .72*Math.max(0,-direction*rise);
   return rimStep*.022;
  };
  for(let i=1;i<count;i++)profile[i]=Math.min(profile[i],profile[i-1]+limit(i,1));
  for(let i=count-2;i>=0;i--)profile[i]=Math.min(profile[i],profile[i+1]+limit(i+1,-1));
  rimProfiles.set(sample,profile);
 }
 const at=Math.max(0,Math.min(profile.length-1,d/rimStep)),i=Math.floor(at);
 return roadY+THREE.MathUtils.lerp(profile[i],profile[Math.min(i+1,profile.length-1)],at-i);
}

/** One continuous paved edge + steep U-channel (x=10–14.75m).
 * The road Worker removes the old sand ribbon on these exact intervals.
 * Asphalt and lane count remain unchanged; wall/cover are purely scenic. */
export function buildCoastRoadsideDrain(sample:Sample,start:number,end:number){
 const batch=new RoadsideBatch(),X=COAST_DRAIN_X;
 const channelPoint=(d:number,x:number,raise=0):V=>{
  if(x===X.outerRoad||x===X.outerLand)return ground(sample,d,x,raise);
  const p=sample(d),v=p.position.clone().addScaledVector(p.right,x);
  const floor=x===X.innerLeft||x===X.innerRight;
  v.y=drainRim(sample,d,p.position.y)-(floor?1.12:0)+raise;
  return [v.x,v.y,v.z];
 };
 for(const site of COAST_SIDE_DRAINS)for(const [a,b] of coastFarmVergeRanges(Math.max(start,site.start),Math.min(end,site.end),false)){
  if(b<=a)continue;
  // Town covers use shorter precast slabs; countryside open culverts can
  // use longer, geometrically cheaper pieces. No runtime tessellation.
  const segments=Math.ceil((b-a)/(site.kind==='covered'?4.6:8.4));
  // Split precisely at bridge edges: no random partial slab or gap when
  // the 8.4m countryside drainage panels happen to straddle a driveway.
  const cuts=Array.from(new Set([
   ...Array.from({length:segments+1},(_,i)=>a+(b-a)*i/segments),
   ...COAST_DRAIN_BRIDGES.flatMap(bridge=>[bridge.d-bridge.width*.5,bridge.d+bridge.width*.5])
    .filter(d=>d>a&&d<b),
  ])).sort((x,y)=>x-y);
  const coverPoint=(d:number,x:number,raise=0):V=>{
   const p=sample(d),v=p.position.clone().addScaledVector(p.right,x);
   const lip=coastBeachHeight(X.leftLip,p.position.y,p.right.y,d);
   // Flat flush lid instead of a textured polygon following the trough.
   v.y=lip+.055+p.right.y*(x-X.leftLip)+raise;
   return [v.x,v.y,v.z];
  };
  for(let i=0;i<cuts.length-1;i++){
   const from=cuts[i],to=cuts[i+1],mid=(from+to)*.5;
   const bridge=coastDrainBridgeAt(mid);
   // Where the banked shoulder stands high above the gravity channel, carry
   // the verge across a concrete box culvert. Its invert continues below.
   const frame=sample(mid);
   const highBank=frame.position.y+X.outerRoad*frame.right.y-.1-drainRim(sample,mid,frame.position.y)>.55;
   const lid=site.kind==='covered'||highBank;
   const quad=(x0:number,x1:number,above:number,color:string)=>{
    batch.quad(channelPoint(from,x0,above),channelPoint(from,x1,above),
     channelPoint(to,x1,above),channelPoint(to,x0,above),color);
   };
   // Asphalt finishes at 10.12m. There is NO sandy shoulder or outer metal
   // highway rail: the thin roadside curb immediately meets a tall concrete
   // wall and a 1m deep DARK bottom, like actual rural Taiwanese U-gutters.
   // A shallow bevel falls away from the asphalt. A raised kerb here masks
   // the entire reduced opening at the low chase-camera angle.
   const edgeY=.005,lipY=0;
   batch.quad(channelPoint(from,X.outerRoad,edgeY),channelPoint(from,X.leftLip,lipY),
    channelPoint(to,X.leftLip,lipY),channelPoint(to,X.outerRoad,edgeY),'#adaaa0');
   batch.quad(channelPoint(from,X.leftLip,lipY),channelPoint(from,X.innerLeft,.035),
    channelPoint(to,X.innerLeft,.035),channelPoint(to,X.leftLip,lipY),'#a4a399'); // near almost-vertical side
   quad(X.innerLeft,X.innerRight,.075,'#4b514d'); // damp, muddy floor
   quad(X.innerRight,X.rightLip,.035,'#969991'); // far vertical side
   if(bridge){
    // Narrow concrete road-to-field driveway. The water remains present
    // below this shallow bridge, not deleted as if the whole canal were filled.
    batch.quad(coverPoint(from,X.leftLip,.10),coverPoint(from,X.rightLip,.10),
     coverPoint(to,X.rightLip,.10),coverPoint(to,X.leftLip,.10),'#b3b0a3');
    batch.quad(coverPoint(from,X.rightLip,.07),coverPoint(from,X.outerLand,.07),
     coverPoint(to,X.outerLand,.07),coverPoint(to,X.rightLip,.07),'#999a8d');
    // The slab has thickness on the long edges too. The low chase camera
    // can see beneath a paper-thin deck from the side on a narrow channel.
    for(const x of [X.leftLip,X.rightLip])
     batch.quad(coverPoint(from,x,-.22),coverPoint(to,x,-.22),
      coverPoint(to,x,.10),coverPoint(from,x,.10),'#8a8d88');
    // Low, squared end parapets make the crossing legible from a moving car.
    for(const d of [from,to]){
     if(Math.abs(Math.abs(d-bridge.d)-bridge.width*.5)>.001)continue;
     // The end fascia continues below the deck to its concrete soffit.
     batch.quad(coverPoint(d,X.leftLip,-.22),coverPoint(d,X.rightLip,-.22),
      coverPoint(d,X.rightLip,.35),coverPoint(d,X.leftLip,.35),'#8a8d88');
    }
   }else if(lid){
    // The photographed town drain lid IS the concrete. The previous extra
    // 2.1m grey slab beyond it looked like an unwanted second sidewalk.
    // Restore natural earth/grass immediately outside the right-hand curb.
    batch.quad(coverPoint(from,X.rightLip),ground(sample,from,X.outerLand,.038),
     ground(sample,to,X.outerLand,.038),coverPoint(to,X.rightLip),'#667453');
   }else{
    // Country road: narrow concrete rim leading directly into planted soil.
    quad(X.rightLip,X.rightLip+.27,.055,'#b1ada1');
    quad(X.rightLip+.27,X.outerLand,.045,'#667453');
   }
   if(lid&&!bridge){
    // Precast concrete lid, flush with road surface and footpath. Full cover
    // gaps are genuinely dark; the townside contains NO barrier or stone.
    batch.quad(coverPoint(from,X.leftLip),coverPoint(from,X.rightLip),
     coverPoint(to,X.rightLip),coverPoint(to,X.leftLip),'#a6a59d');
    if(highBank&&site.kind!=='covered'){
     for(const d of [from,to])batch.quad(coverPoint(d,X.leftLip,-.15),coverPoint(d,X.rightLip,-.15),
      coverPoint(d,X.rightLip),coverPoint(d,X.leftLip),'#8a8d88');
    }
    // Each panel has a transverse seam, not giant featureless paving slabs.
    const seamEnd=Math.min(to,from+.08);
    batch.quad(coverPoint(from,X.leftLip,.012),coverPoint(from,X.rightLip,.012),
     coverPoint(seamEnd,X.rightLip,.012),coverPoint(seamEnd,X.leftLip,.012),'#5d625f');
    // Occasional narrow rectangular cast-iron inlet with three dark slots.
    if(i%6===2){
     const c=(from+to)*.5;
     const inletX=X.leftLip+.36;
     batch.quad(coverPoint(c-.35,inletX,.02),coverPoint(c-.35,inletX+.75,.02),
      coverPoint(c+.35,inletX+.75,.02),coverPoint(c+.35,inletX,.02),'#515653');
     for(const dx of [.15,.37,.59])
      batch.quad(coverPoint(c-.24,inletX+dx,.028),coverPoint(c-.24,inletX+dx+.055,.028),
       coverPoint(c+.24,inletX+dx+.055,.028),coverPoint(c+.24,inletX+dx,.028),'#aeb4ac');
    }
   }
  }
 }
 return batch.finish('coast-taiwan-roadside-ditch');
}

/** Earth and short grass, not another strip of paving. Longitudinal
 * sampling stays fixed across chunk seams, including dirt farm crossings. */
export function buildCoastFarmSwale(sample:Sample,start:number,end:number){
 const batch=new RoadsideBatch(),X=COAST_DRAIN_X;
 const across=(d:number)=>[X.outerRoad,X.outerRoad+.40,farmSwaleCenter(d)-.68,
  farmSwaleCenter(d)-.19,farmSwaleCenter(d)+.22,farmSwaleCenter(d)+.85,X.outerLand];
 const palettes=[
  ['#8f7754','#9a8058','#937a55'],['#8c7651','#8a7753','#897653'],
  ['#70613e','#7c6f45','#74643f'],['#60513b','#514737','#5d523b'],
  ['#6c6542','#77734a','#727048'],['#7e8151','#7a8053','#828653'],
 ];
 const seed=(v:number)=>((Math.sin(v*18.234+67.53)*39152.648)%1+1)%1;
 for(const [a,b] of coastFarmVergeRanges(start,end,true)){
  const step=3;
  const cuts=[a,b];
  for(let d=Math.ceil(a/step)*step;d<b;d+=step)if(d>a)cuts.push(d);
  for(const {d,width} of COAST_DRAIN_BRIDGES)for(const k of [-.5,-.18,.18,.5]){
   const edge=d+k*width;if(edge>a&&edge<b)cuts.push(edge);
  }
  cuts.sort((x,y)=>x-y);
  for(let i=1;i<cuts.length;i++){
   const u=cuts[i-1],v=cuts[i];if(v-u<.0001)continue;
   const mid=(u+v)*.5,from=across(u),to=across(v),bridge=coastDrainBridgeAt(mid);
   for(let row=0;row<from.length-1;row++){
    const color=bridge&&Math.abs(mid-bridge.d)<bridge.width*.25?'#8e7756':palettes[row][Math.floor(seed(Math.floor(mid/13)*9+row)*3)];
    batch.quad(ground(sample,u,from[row],.012),ground(sample,u,from[row+1],.012),
     ground(sample,v,to[row+1],.012),ground(sample,v,to[row],.012),color);
   }
  }
  // Small, irregular reed tufts reinforce the damp far bank. Baked into
  // the same chunk mesh, no new shader, texture, or moving objects.
  for(let slot=Math.ceil(a/5);slot*5<b;slot++){
   const d=slot*5+(seed(slot*7)-.5)*3;
   if(d<a||d>=b||coastDrainBridgeAt(d)||seed(slot+21)<.24)continue;
   const x=farmSwaleCenter(d)+.71+seed(slot*11)*1.43;
   for(let j=0;j<3;j++){
    const l=x+(seed(slot*11+j+5)-.5)*.44,dist=d+(seed(slot+j*17)-.5)*.55;
    const h=.14+seed(slot*9+j)*.30,lean=(seed(slot+j*19)-.34)*.25;
    batch.quad(ground(sample,dist,l-.043,.025),ground(sample,dist,l+.043,.025),
     ground(sample,dist+.23,l+.025+lean,h*.76),ground(sample,dist+.23,l-.015+lean,h),j===1?'#9c9665':'#7b8151');
    batch.quad(ground(sample,dist-.08,l,.025),ground(sample,dist+.08,l,.025),
     ground(sample,dist+.12,l+lean,h*.8),ground(sample,dist+.02,l+lean,h),j===1?'#9c9665':'#7b8151');
   }
  }
 }
 return batch.finish('coast-farm-earthen-swale');
}

/** Canal surface over the floor of the open ~1m U drain.
 * The material reuses the existing Ultra-Water FFT slope textures and dusk
 * sky, not a new simulation. Narrow bridges mask water with their slabs.
 * UV.y is ABSOLUTE route distance: streaming 1km chunks join seamlessly.
 * The shader reads the rendered surface gradient so ripples travel downhill.
 */
export function buildCoastRoadsideWater(sample:Sample,start:number,end:number){
 const pos:number[]=[],uv:number[]=[],index:number[]=[];
 const X=COAST_DRAIN_X;
 for(const site of COAST_SIDE_DRAINS)for(const [a,b] of coastFarmVergeRanges(Math.max(start,site.start),Math.min(end,site.end),false)){
  if(site.kind==='covered')continue;
  if(b<=a)continue;
  // Use a stable absolute route grid so water appears continuous at seams.
  const distances=[a];
  for(let d=Math.ceil(a/7.5)*7.5;d<b;d+=7.5)if(d>a+1e-5)distances.push(d);
  distances.push(b);
  const first=pos.length/3;
  for(const d of distances){
   const p=sample(d);
   const rim=drainRim(sample,d,p.position.y);
   // Extend into both walls: depth testing forms the wet edge and lets
   // the stream emerge naturally from the rising floor at the inlet.
   const waterY=rim-COAST_DRAIN_FREEBOARD;
   for(const [side,x] of [[0,X.leftLip],[1,X.rightLip]] as const){
    pos.push(p.position.x+p.right.x*x,waterY,p.position.z+p.right.z*x);
    uv.push(side,d);
   }
  }
  for(let row=0;row<distances.length-1;row++){
   const i=first+row*2;
   index.push(i,i+1,i+2,i+1,i+3,i+2);
  }
 }
 if(!index.length)return null;
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(index);
 g.computeVertexNormals();g.computeBoundingSphere();
 g.name='coast-roadside-flowing-water';
 g.userData.coastDrainWater=true;
 return g;
}

/** Catenary-style sag across uneven real pole distances, authored once.
 * Three near-black wires per route span are integrated into ONE mesh/chunk;
 * d subdivisions at chunk boundaries use global t so the sag is seamless.
 */
/** Exact pole-local tip transformed like scenery.ts (local +X faces the road). */
export function coastWireAttachment(sample:Sample,pole:CoastUtilityPole,across:number):V{
 const p=sample(pole.d),base=ground(sample,pole.d,pole.x);
 return [base[0]+Math.cos(p.roadHeading)*across,base[1]+pole.height-COAST_WIRE_TIP_DROP,base[2]+Math.sin(p.roadHeading)*across];
}
/** One complete physical span, independent of scenery chunk boundaries. */
export function coastWirePoint(sample:Sample,from:CoastUtilityPole,to:CoastUtilityPole,across:number,d:number):V{
 const a=coastWireAttachment(sample,from,across),b=coastWireAttachment(sample,to,across);
 const t=(d-from.d)/(to.d-from.d),sag=(.28+(to.d-from.d)*.007)*4*t*(1-t);
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag,a[2]+(b[2]-a[2])*t];
}
/** A straight overhead span may cross the road legitimately. Only reject
 * insufficient vertical road/terrain clearance, never plan overlap alone.
 * Full-span check is independent of the caller's chunk clipping range. */
export function coastWireSpanRenderable(sample:Sample,from:CoastUtilityPole,to:CoastUtilityPole){
 const A=coastWireAttachment(sample,from,0),B=coastWireAttachment(sample,to,0),count=Math.ceil((to.d-from.d)/8);
 for(let i=0;i<=count;i++){
  const u=i/count,d=from.d+(to.d-from.d)*u,P=new THREE.Vector3(A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u-(.28+(to.d-from.d)*.007)*4*u*(1-u),A[2]+(B[2]-A[2])*u);
  let closest=sample(d),station=d,best=Infinity;
  for(let offset=-20;offset<=20;offset+=5){const q=sample(d+offset),dist=Math.hypot(P.x-q.position.x,P.z-q.position.z);if(dist<best){best=dist;closest=q;station=d+offset;}}
  const x=(P.x-closest.position.x)*closest.right.x+(P.z-closest.position.z)*closest.right.z;
  if(Math.abs(x)<=COAST_DRAIN_X.outerRoad+1.05&&P.y-(closest.position.y+closest.right.y*x)<6)return false;
  for(const side of [-1.05,1.05])if(P.y-coastBeachHeight(x+side,closest.position.y,closest.right.y,station)<1)return false;
 }
 return true;
}
export function buildCoastUtilityWires(sample:Sample,start:number,end:number){
 const batch=new RoadsideBatch();
 for(const link of coastPoleLinks(start,end)){
  if(!coastWireSpanRenderable(sample,link.from,link.to))continue;
  // Use the complete-span grid even when clipped: adjacent chunks render the
  // same underlying curve, not separately resampled approximations.
  const count=Math.ceil((link.to.d-link.from.d)/11),step=(link.to.d-link.from.d)/count;
  const cuts=[link.start];for(let i=1;i<count;i++){const d=link.from.d+i*step;if(d>link.start&&d<link.end)cuts.push(d);}cuts.push(link.end);
  for(const across of COAST_WIRE_ACROSS){
   const point=(d:number,raise:number):V=>{const p=coastWirePoint(sample,link.from,link.to,across,d);p[1]+=raise;return p;};
   for(let i=1;i<cuts.length;i++){const a=cuts[i-1],b=cuts[i];batch.quad(point(a,-.018),point(b,-.018),point(b,.018),point(a,.018),'#42484b');}
  }
 }
 return batch.finish('coast-taiwan-utility-wires');
}

/** A bay has an open gate and returns inland. Each piece follows grade, including both ends of a wall. */
export function buildInlandYards(sample:Sample,start:number,end:number){
 const mesh=new RoadsideBatch();
 for(const yard of INLAND_YARDS){
  const a=Math.max(yard.d+yard.from,start),b=Math.min(yard.d+yard.to,end);
  if(b<=a)continue;
  const {d,edge,kind}=yard;
  const face=kind==='village'?'#a9725c':kind==='quay'?'#939389':'#8e846a';
  const high=kind==='village'?1.2:kind==='farm'?.66:.87;
  const xs=(at:number)=>edge+.8*Math.sin((at-d)/20),gate=kind==='quay'?8:5.2;
  // Exact gate and chunk cuts keep entrances passable-looking and avoid duplicate panels.
  const cuts=[a,b,d-gate,d+gate].filter(x=>x>=a&&x<=b);
  for(let i=d+yard.from;i<b;i+=4)if(i>a)cuts.push(i);
  const rows=[...new Set(cuts)].sort((i,j)=>i-j);
  for(let i=1;i<rows.length;i++){
   const u=rows[i-1],v=rows[i],inGate=Math.abs((u+v)/2-d)<gate;
   const U=xs(u),V=xs(v);
   const tile=(ua:number,ub:number,va:number,vb:number,y:number,c:string)=>mesh.quad(ground(sample,u,ua,y),ground(sample,u,ub,y),ground(sample,v,vb,y),ground(sample,v,va,y),c);
   // Only cover the occupied front apron. Leave the existing crops and open uplands visible beyond it.
   tile(U+.48,U+(inGate?10:4),V+.48,V+(inGate?10:4),.09,kind==='quay'?'#959181':'#aa9b81');
   if(inGate)continue;
   mesh.quad(ground(sample,u,U,-.18),ground(sample,v,V,-.18),ground(sample,v,V,high),ground(sample,u,U,high),face);
   tile(U-.05,U+.53,V-.05,V+.53,high+.02,kind==='village'?'#c3b49b':'#b1a189');
   mesh.quad(ground(sample,u,U+.49,-.12),ground(sample,u,U+.49,high),ground(sample,v,V+.49,high),ground(sample,v,V+.49,-.12),face);
  }
 }
 return mesh.finish('inland-working-aprons');
}
