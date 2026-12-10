// Station and side convention is identical to buildUpperFordBanks.
const clamp = x => Math.max(0, Math.min(1, x));
function smooth(x) { const t = clamp(x); return t*t*(3-2*t); }
const gaussian = x => Math.exp(-x*x);
const pair = p => Array.isArray(p) && p.length===2 && p.every(Number.isFinite);

export function bounds(points, margin=0) {
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
  for (const [x,z] of points) {
    minX=Math.min(x,minX); minZ=Math.min(z,minZ); maxX=Math.max(x,maxX); maxZ=Math.max(z,maxZ);
  }
  return [minX-margin,minZ-margin,maxX+margin,maxZ+margin];
}
export const overlap = (a,b) => a[0]<=b[2] && a[2]>=b[0] && a[1]<=b[3] && a[3]>=b[1];
const inBox = (x,z,b) => x>=b[0] && x<=b[2] && z>=b[1] && z<=b[3];
function segDistance(x,z,a,b) {
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
function polygonDistance(x,z,poly) {
  let inside=false,min=Infinity;
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const a=poly[j],b=poly[i];
    if ((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
    min=Math.min(min,segDistance(x,z,a,b));
  }
  return inside?0:min;
}
function checkFrame(host,s,side) {
  const f=host.bankFrame(s,side);
  if (!f || !pair(f.edgeXZ) || !pair(f.outwardXZ)) throw Error('Missing bank frame at '+s+' '+side);
  const len=Math.hypot(...f.outwardXZ);
  if(len<.01) throw Error('Zero outward direction at '+s);
  return [f.edgeXZ[0],f.edgeXZ[1],f.outwardXZ[0]/len,f.outwardXZ[1]/len];
}
function ground(host,x,z,s,side) {
  const y=host.groundY(x,z,s,side);
  if(!Number.isFinite(y)) throw Error('Missing native slope at '+s.toFixed(1)+' m '+side);
  return y;
}
function boxAt(f,d){return [f[0]+d*f[2],f[1]+d*f[3]];}

// Cubic interpolation on distance out from the bank: stable between sample knots.
function interpolate(rows,d,col) {
  let i=0;while(i<rows.length-2 && rows[i+1][0]<d)i++;
  const a=rows[i],b=rows[i+1],p=rows[Math.max(0,i-1)],q=rows[Math.min(rows.length-1,i+2)];
  const step=b[0]-a[0],t=clamp((d-a[0])/step),t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*a[col]+(t3-2*t2+t)*step*(b[col]-p[col])/(b[0]-p[0])+
         (-2*t3+3*t2)*b[col]+(t3-t2)*step*(q[col]-a[col])/(q[0]-a[0]);
}
function sampleProfile(kind,t,q,cut,fill) {
  const band=(v,c,w)=>gaussian((v-c)/w);
  if (kind==='apron') {
    // A bank-attached, shallow return-flow apron. Its lower lobe is skewed upstream.
    return fill*(band(t,.39,.33)*band(q,-.12+.43*t,.64)+.32*band(t,.59,.27)*band(q,.63,.32))
      -cut*band(t,.55,.38)*band(q,-.73,.25);
  }
  if (kind==='spur') {
    // A spur turns up-valley. The outer lobe rounds off lower than its back face.
    return fill*(band(t,.51,.36)*band(q,.23-.32*t,.52)+.44*band(t,.27,.23)*band(q,-.43,.39))
      -cut*band(t,.57,.34)*band(q,-.59+.23*t,.31);
  }
  const main=kind==='hollow';
  // Broad sediment fan below a narrow, curved throat. Asymmetric shoulder survives erosion.
  const cutCenter=-.12+.19*Math.sin(4.65*t);
  const width=.26+(1-t)*.14;
  const trough=band(t,.58,.36)*band(q,cutCenter,width)
    + .39*band(t,.28,.24)*band(q,cutCenter-.10,.20);
  const tributary=main?.26*band(t,.67,.23)*band(q,-.12-1.35*(t-.45),.19):0;
  const shoulder=band(t,.64,.39)*band(q,main?.47+.17*t:.56,main?.46:.32)
    + (main?.28:0)*band(t,.37,.20)*band(q,.65-.20*t,.29);
  const fan=band(t,.22,.22)*(band(q,-.45,.43)+.66*band(q,.37,.35));
  return fill*(shoulder+(main?.57:.76)*fan)-cut*(trough+tributary);
}
function compileUnit(host,u,domain) {
  if(!['left','right'].includes(u.side)||!['feeder','hollow','apron','spur'].includes(u.profile)||
    !pair(u.rangeM)||u.rangeM[0]<domain[0]||u.rangeM[1]>domain[1]||u.rangeM[1]<=u.rangeM[0]||
    !Array.isArray(u.knots)||u.knots.length<3||![u.cutM,u.fillM].every(v=>Number.isFinite(v)&&v>0))
    throw Error('Invalid landform '+u.id);
  const knots=u.knots.map(([d,s,w],i)=>{
    if(![d,s,w].every(Number.isFinite)||w<=0||d<=0||s<u.rangeM[0]||s>u.rangeM[1]||(i&&d<=u.knots[i-1][0]))
      throw Error('Invalid cross section '+u.id);
    const f=checkFrame(host,s,u.side),xy=boxAt(f,d);
    const left=u.side==='left', tx=left?-f[3]:f[3],tz=left?f[2]:-f[2];
    const h=(a,b)=>ground(host,xy[0]+a,xy[1]+b,s,u.side);
    const along=(h(3*tx,3*tz)-h(-3*tx,-3*tz))/6;
    const out=(h(3*f[2],3*f[3])-h(-3*f[2],-3*f[3]))/6;
    const phase=(d-u.knots[0][0])/(u.knots.at(-1)[0]-u.knots[0][0]);
    // Bend the head towards the native uphill aspect, keeping the mouth on its bank.
    const steer=phase*8*along/(.20+Math.abs(along)+Math.abs(out));
    const amplitude=.72+.28*smooth(Math.max(0,out)/.36);
    return [d,s+steer,w,amplitude,out,along];
  });
  const frames=[],tips=[],dMax=knots.at(-1)[0];
  // Extend the sampled edge past the station limits. This stops features leaking
  // beyond their endpoints when projecting a point onto the nearest segment.
  for(let s=u.rangeM[0]-2;s<u.rangeM[1]+4;s+=2) {
    const f=checkFrame(host,s,u.side);
    frames.push([s,...f]);tips.push(boxAt(f,0),boxAt(f,dMax+2));
  }
  function at(x,z,probe) {
    let best=Infinity,station=0,d=0;
    // Invert the same offset cross-sections used at placement. Nearest edge
    // projection alone drifts on bends with varying-width shoulders.
    for(let i=0;i<frames.length-1;i++) {
      const [s,ex,ez,nx,nz]=frames[i],b=frames[i+1];
      const lateral=(x-ex)*nx+(z-ez)*nz;
      const ax=ex+nx*lateral,az=ez+nz*lateral;
      const bx=b[1]+b[3]*lateral,bz=b[2]+b[4]*lateral;
      const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1));
      const vx=nx+(b[3]-nx)*t,vz=nz+(b[4]-nz)*t;
      const ox=ex+(b[1]-ex)*t,oz=ez+(b[2]-ez)*t;
      const off=((x-ox)*vx+(z-oz)*vz)/(vx*vx+vz*vz||1);
      const err=(x-ox-vx*off)**2+(z-oz-vz*off)**2;
      if(err<best){best=err;station=s+(b[0]-s)*t;d=off;}
    }
    if(best>1 || station<=u.rangeM[0]||station>=u.rangeM[1]||d<=knots[0][0]||d>=dMax)return 0;
    const centre=interpolate(knots,d,1),width=interpolate(knots,d,2),q=(station-centre)/width;
    if(Math.abs(q)>=1)return 0;
    const t=(d-knots[0][0])/(dMax-knots[0][0]);
    const feather=smooth(t/.14)*smooth((1-t)/.20)*smooth((1-Math.abs(q))/.32)*
      smooth((station-u.rangeM[0])/8)*smooth((u.rangeM[1]-station)/8);
    if(probe){probe.stationM=station;probe.side=u.side;}
    return feather*interpolate(knots,d,3)*sampleProfile(u.profile,t,q,u.cutM,u.fillM);
  }
  return {id:u.id,box:bounds(tips,1),at,knots};
}
export function prepareRelief(layout,host) {
  if(!pair(layout.rangeM)||!Array.isArray(layout.units)||!layout.units.length||!Number.isFinite(layout.gridM)||layout.gridM<1||layout.gridM>5)throw Error('Invalid relief layout');
  if(typeof host.bankFrame!=='function'||typeof host.groundY!=='function')throw Error('Supply native bankFrame and groundY');
  const {bankReports,keepOut}=host;
  if(!Array.isArray(bankReports)||!Array.isArray(keepOut)||!keepOut.length)throw Error('Supply installed bank reports and actual protected footprints');
  const guards=[];
  function guard(id,poly,margin,fade) {
    if(!Array.isArray(poly)||poly.length<3||!poly.every(pair)||!Number.isFinite(margin)||margin<0)throw Error('Invalid protected polygon '+id);
    let area=0;
    for(let i=1;i<poly.length-1;i++)area+=(poly[i][0]-poly[0][0])*(poly[i+1][1]-poly[0][1])-(poly[i][1]-poly[0][1])*(poly[i+1][0]-poly[0][0]);
    if(Math.abs(area)<1e-6)throw Error('Empty protected polygon '+id);
    // A protected point can be inside a triangle even when no vertex is in the polygon.
    // Freeze a full tessellation edge length around it before the smooth transition.
    const solid=margin+layout.gridM+.15;
    guards.push({id,poly,solid,fade,box:bounds(poly,solid+fade)});
  }
  for(const id of layout.anchorIds){
    const report=bankReports.find(r=>r.id===id);
    if(!report)throw Error('Missing fitted bank '+id);
    guard(id,report.hullXZ,0,8);
  }
  for(const g of keepOut)guard(g.id,g.polygonXZ,g.marginM??0,13);
  const units=layout.units.map(u=>compileUnit(host,u,layout.rangeM));
  function raw(x,z,probe) {
    let a=0,dominant=0;
    for(const u of units)if(inBox(x,z,u.box)){
      const local=probe?{}:null,v=u.at(x,z,local);a+=v;
      if(probe && Math.abs(v)>dominant){dominant=Math.abs(v);Object.assign(probe,local,{unit:u.id});}
    }
    return a;
  }
  function delta(x,z,probe) {
    const a=raw(x,z,probe);
    if(!a)return 0;
    let w=1;
    for(const g of guards)if(inBox(x,z,g.box)) {
      w=Math.min(w,smooth((polygonDistance(x,z,g.poly)-g.solid)/g.fade));
      if(!w)return 0;
    }
    return w*a;
  }
  return {units,delta,gridM:layout.gridM};
}

// Pair measured boundary lines from the stage at matching stations. Quads follow
// a bend without protecting unrelated terrain inside a reach-wide convex hull.
export function keepOutFromEdges(id,leftXZ,rightXZ,marginM=0) {
  if(!Array.isArray(leftXZ)||!Array.isArray(rightXZ)||leftXZ.length!==rightXZ.length||
      leftXZ.length<2||!leftXZ.every(pair)||!rightXZ.every(pair))throw Error('Expected paired XZ edges for '+id);
  return leftXZ.slice(0,-1).map((p,i)=>({id:id+'_'+i,marginM,
    polygonXZ:[p,leftXZ[i+1],rightXZ[i+1],rightXZ[i]]}));
}
