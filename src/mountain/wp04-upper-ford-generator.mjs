/**
 * Original upper ford scenery. No external I/O, physics, water or road writes.
 * Site coordinates are metres along drive chainage and OUT from the edge of
 * the full drivable envelope on that side. See README for the host callbacks.
 */
export function buildUpperFordBanks(THREE, layout, host) {
  const {bankFrame,groundY,waterY,allowFootprint}=host;
  const endBeforeM=Math.min(layout.endBeforeM ?? Infinity,host.endBeforeM ?? Infinity);
  if (![bankFrame,groundY,waterY].every(f=>typeof f==='function')) throw new TypeError('Expected bankFrame, groundY and waterY callbacks');
  if(allowFootprint!==undefined && typeof allowFootprint!=='function')throw new TypeError('Invalid footprint callback');
  if([layout.endBeforeM,host.endBeforeM].some(v=>v!==undefined&&!Number.isFinite(v)))throw new TypeError('Invalid downstream handoff');
  const isPair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
  if(!isPair(layout.scopeM)||layout.scopeM[0]>=layout.scopeM[1]||!Array.isArray(layout.sites))throw new TypeError('Invalid reach layout');
  const root=new THREE.Group();root.name='WP04_UpperFordBanks';
  const geometries=[],materials=new Map(),reports=[],ids=new Set();
  let disposed=false;
  function dispose(){
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    for(const g of geometries)g.dispose();
    for(const m of materials.values())m.dispose();
  }
  try {
    for(const site of layout.sites){
      if(!site.id||ids.has(site.id)||!['left','right'].includes(site.side)||!['scour','bench','bar'].includes(site.variant)||![1,-1].includes(site.flowSign)||
         ![site.stationM,site.offsetM,site.lengthM,site.widthM,site.rockM,site.shelfM,site.seed].every(Number.isFinite)||
         site.offsetM<0||Math.min(site.lengthM,site.widthM,site.rockM,site.shelfM)<=0||
         !Number.isInteger(site.plants)||site.plants<0)throw new Error('Invalid or duplicate site '+site.id);
      ids.add(site.id);
      const {meshes,origin,report}=makeSite(THREE,site,host,layout.scopeM,endBeforeM);
      if(allowFootprint && allowFootprint({site, hullXZ:report.hullXZ, stationRangeM:report.stationRangeM})!==true)
        throw new Error(site.id+' footprint outside approved scenery space');
      const group=new THREE.Group();group.name=site.id;group.position.fromArray(origin);
      for(const mesh of meshes){
        if(!mesh.positions.length)continue;
        const g=new THREE.BufferGeometry();geometries.push(g);
        g.setAttribute('position',new THREE.Float32BufferAttribute(mesh.positions,3));
        g.setAttribute('color',new THREE.Uint8BufferAttribute(mesh.colors,3,true));
        g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
        if(!materials.has(mesh.name)){
          const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:mesh.roughness,metalness:0});
          mat.name=mesh.name;materials.set(mesh.name,mat);
        }
        const obj=new THREE.Mesh(g,materials.get(mesh.name));obj.name=site.id+'_'+mesh.name;group.add(obj);
      }
      root.add(group);reports.push(report);
    }
  }catch(err){dispose();throw err;}
  return {group:root,reports,dispose};
}

function hull(points){
  const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function half(list){const h=[];for(const p of list){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}h.pop();return h;}
  return [...half(sorted),...half(sorted.reverse())];
}

function makeSite(THREE,site,host,scope,endBeforeM){
  const {lengthM:L,widthM:W,rockM:H,shelfM:S}=site;
  const {sin,cos,PI,exp}=Math,TAU=2*PI;
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const up=V(0,1,0);
  const local=(x,s,h)=>V(x,h,-s); // +X into bank, -Z along deposit towards its tail.
  let seed=site.seed>>>0;
  const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  const value=(lo,hi)=>lo+(hi-lo)*rand();
  const sat=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,f)=>a.map((v,k)=>v*(1-f)+b[k]*f);
  const tone=(c,n)=>c.map(v=>v*n);
  const sRGB=c=>{const x=sat(c/255);return Math.round(255*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4));};
  const frames=new Map(), probes=new Map(), contacts=new Map(), footprint=[];
  let minS=Infinity,maxS=-Infinity,minD=Infinity,maxD=-Infinity,minR=Infinity,maxR=-Infinity,emergent=0,wettable=0,plantsBuilt=0;
  function frame(s){
    if(!frames.has(s)){
      const f=host.bankFrame(s,site.side);
      if(!f||![f.edgeXZ,f.outwardXZ].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))
        throw new Error(site.id+' missing edge at '+s);
      const n=Math.hypot(...f.outwardXZ);if(n<1e-8)throw new Error('Zero outward direction');
      frames.set(s,[...f.edgeXZ,...f.outwardXZ.map(x=>x/n)]);
    }
    return frames.get(s);
  }
  function sample(x,s){
    const key=x+','+s;
    if(!probes.has(key)){
      const m=site.stationM+site.flowSign*(s-L/2),d=site.offsetM+x;
      if(m<scope[0]||m>scope[1]||m>=endBeforeM||d<0)
        throw new Error(site.id+' crosses the permitted envelope at '+m+' m');
      const [ex,ez,nx,nz]=frame(m),wx=ex+nx*d,wz=ez+nz*d;
      const y=host.groundY(wx,wz,m,site.side),water=host.waterY(m,wx,wz,site.side);
      if(!Number.isFinite(y))throw new Error(site.id+' missing riverbed at '+wx+', '+wz);
      if(water!==null&&!Number.isFinite(water))throw new Error(site.id+' waterY must return a level or null');
      probes.set(key,{wx,wz,y,water,m,d});
    }
    return probes.get(key);
  }
  const pivot=sample(0,L/2),origin=[pivot.wx,pivot.y,pivot.wz];
  const flip=(site.side==='left') !== (site.flowSign<0);
  function batch(name,roughness){return {name,roughness,positions:[],colors:[]};}
  const rock=batch('ScouredStone',.83),shelf=batch('FloodGravel',.70),growth=batch('WrackAndPlants',.94);
  const surface=[];
  function mapped(p){
    if(!contacts.has(p)){
      const probe=sample(p.x,-p.z),Y=probe.y+p.y;
      footprint.push([probe.wx,probe.wz]);minS=Math.min(minS,probe.m);maxS=Math.max(maxS,probe.m);
      minD=Math.min(minD,probe.d);maxD=Math.max(maxD,probe.d);minR=Math.min(minR,p.y);maxR=Math.max(maxR,p.y);
      if(probe.water!==null){wettable++;if(Y>probe.water+.04)emergent++;}
      contacts.set(p,{p:[probe.wx-origin[0],Y-origin[1],probe.wz-origin[2]],wet:probe.water===null?0:sat(1-(Y-probe.water-.04)/.46)});
    }
    return contacts.get(p);
  }
  function tri(m,a,b,c,color,out=up,record=false){
    let v=[a,b,c];const normal=b.clone().sub(a).cross(c.clone().sub(a));
    if(normal.lengthSq()<1e-12)return;
    if(normal.dot(out)<0)v=[a,c,b];
    if(record)surface.push(v);
    if(flip)v=[v[0],v[2],v[1]];
    for(const p of v){
      const w=mapped(p);
      const rgb=m===growth?color:mix(color,tone([color[0]*.85,color[1]*.92,color[2]*.99],.83),w.wet);
      m.positions.push(...w.p);m.colors.push(...rgb.map(sRGB));
    }
  }
  function quad(m,a,b,c,d,col,out=up,record=false){tri(m,a,b,c,col,out,record);tri(m,a,c,d,col,out,record);}
  function top(x,s){
    // Height of the contacting rock or gravel surface above the sampled bed.
    const z=-s;let y=0;
    for(const [a,b,c] of surface){
      const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,det=bx*cz-cx*bz;
      if(Math.abs(det)<1e-8)continue;
      const i=((x-a.x)*cz-(z-a.z)*cx)/det,j=(bx*(z-a.z)-bz*(x-a.x))/det;
      if(i>=-1e-7&&j>=-1e-7&&i+j<=1.0000001)y=Math.max(y,a.y+i*(b.y-a.y)+j*(c.y-a.y));
    }
    return y;
  }
  // Thick asymmetrical stratum with a short undercut on the wetted outer face.
  // Only the run-up quadrant has a lip; the lee side rolls down into the bar.
  function bed(cx,cs,rx,rs,h,skew,phase){
    // Two lengths of fracture and a broken heel give the cap a directional
    // silhouette. Bedding seams disappear inland and open only on the river face.
    const corners=[[-.97,-.47],[-.64,-.90],[-.09,-1.0],[.18,-.85],
      [.61,-.95],[.89,-.63],[.96,-.14],[.68,.40],[.32,.87],
      [-.17,.98],[-.48,.63],[-.88,.47],[-.79,.11],[-.98,-.04]];
    const outline=corners.map(([u,v],i)=>{
      const wiggle=.94+.10*sin(i*2.7+phase);
      return [rx*(u*wiggle+skew*v),rs*v*(.94+.08*cos(i*1.7+phase)),u,v];
    });
    const N=outline.length;
    const bands=[[-.32,.84],[.12,1],[.46,.93],[.55,1.0],[.82,.86]];
    function relief(u,v){return -.24*u-.33*v+.12*cos(2.3*u-1.5*v+phase)+.07*sin(5*v+phase);}
    const rings=bands.map(([lev,r],k)=>outline.map(([x,s,u,v])=>{
      const fractured=sat((-u-.12)*1.55)*sat((.92-v)*1.12);
      const radius=r+(k===2?-.13*fractured:k===3?.05*fractured:0);
      const capWeight=[0,.19,.66,.83,1][k];
      const height=k===0?lev:Math.max(.055,lev+capWeight*relief(u,v))*h;
      return local(cx+x*radius+.11*rx*capWeight,cs+s*radius+rs*.07*capWeight,height);
    }));
    const shades=[[94,95,85],[113,114,103],[95,97,90],[130,126,110]];
    for(let k=0;k<rings.length-1;k++){
      for(let i=0;i<N;i++){
        const j=(i+1)%N, p=rings[k][i],q=rings[k][j];
        const out=V((outline[i][2]+outline[j][2])*.5,k===3?.38:.035,-(outline[i][3]+outline[j][3])*.5);
        const moss=.32*sat(out.x)*k/4;
        const col=tone(mix(shades[k],[123,126,97],moss),.93+.13*(.5+.5*cos(i*1.3+phase)));
        quad(rock,p,q,rings[k+1][j],rings[k+1][i],col,out,true);
      }
    }
    const last=rings.at(-1),cap=local(cx-.12*rx,cs-.21*rs,h*(1.08+.03*cos(phase)));
    for(let i=0;i<N;i++)tri(rock,last[i],last[(i+1)%N],cap,tone([148,142,122],.97+.075*sin(i*.72+phase)),up,true);
  }
  const phase=value(0,TAU), isBench=site.variant==='bench',isTail=site.variant==='bar';
  if(isTail){
    bed(W*.54,L*.17,W*.18,L*.067,H*.71,-.25,phase);
    bed(W*.38,L*.24,W*.13,L*.071,H*.50,.42,phase+1.2);
    bed(W*.51,L*.31,W*.16,L*.097,H*.40,-.22,phase-.9);
  }else if(isBench){
    // A low divided pavement on the inland rim, with most of the site left to gravel.
    bed(W*.62,L*.25,W*.27,L*.15,H,.09,phase);
    bed(W*.40,L*.31,W*.14,L*.14,H*.67,-.28,phase+1.43);
    bed(W*.58,L*.40,W*.17,L*.11,H*.51,.42,phase-.98);
  }else{
    // Head, cut face and toppled foreblocks meet in section but have separate crests.
    bed(W*.65,L*.255,W*.256,L*.182,H,.34,phase);
    bed(W*.43,L*.345,W*.19,L*.145,H*.72,-.28,phase+1.27);
    bed(W*.69,L*.425,W*.21,L*.142,H*.52,.46,phase-.91);
    bed(W*.257,L*.375,W*.09,L*.061,H*.32,.08,phase+1.73);
  }

  // Flood sediment forms one tapered, scalloped gravel tongue. Its banks
  // curl around an open, lower silt pocket in the wake of the rock head.
  const N=34,rings=[],cx=W*(isTail?.48:.50),cs=L*(isTail?.625:.635);
  const sx=W*(isBench?.44:isTail?.36:.35),ss=L*(isTail?.365:.32);
  for(let k=0;k<8;k++){
    const r=[1,.95,.81,.65,.48,.30,.14,0][k],row=[];
    const cnt=k===7?1:N;
    for(let i=0;i<cnt;i++){
      const a=TAU*i/N, wave=1+.086*sin(3*a+phase*.15)+.055*cos(5*a+phase);
      const shoreNotch=.22*exp(-((Math.atan2(sin(a-2.82),cos(a-2.82))/.37)**2));
      const bend=isTail?.53:isBench?-.15:.29;
      const taper=isTail?.43:isBench?-.16:.19;
      const x=cx+sx*r*(cos(a)*(wave-shoreNotch)+bend*sin(a))*(1-taper*sin(a));
      const s=cs+ss*r*sin(a)*(1+.06*cos(3*a+phase));
      const xx=(x-cx)/sx,yy=(s-cs)/ss;
      const ridge=exp(-(((xx-.29+.32*yy)/.52)**2+((yy-.08)/.91)**2));
      const ridge2=exp(-(((xx+.53)/.29)**2+((yy-.35)/.51)**2));
      const hollow=exp(-(((xx+.24)/.40)**2+((yy-.04)/.57)**2));
      const pavement=isBench?.31*exp(-(((xx-.48)/.49)**2+((yy+.23)/.71)**2)):0;
      const fade=sat((1-r)*4.6);
      const h=k===0?-.18:(.07+fade*(.33+.67*ridge+.37*ridge2-.30*hollow+pavement)+.024*sin(a*3+.48*s)*r)*S;
      row.push(local(x,s,h));
    }
    rings.push(row);
  }
  for(let k=0;k<7;k++)for(let i=0;i<N;i++){
    const j=(i+1)%N,a=rings[k][i],b=rings[k][j],c=rings[k+1][k===6?0:j];
    const h=(a.y+b.y+c.y)/3/S,gravel=mix([112,103,86],[155,148,126],sat(h*.93));
    const col=tone(gravel,.99+.031*sin(i*.43+k)+.019*cos(i*1.15+k*.51));
    tri(shelf,a,b,c,col,up,true);
    if(k<6)tri(shelf,a,c,rings[k+1][i],col,up,true);
  }
  // Imbricated cobbles form local deposits, held against the shoulder and
  // along the lee crest. Each is partly buried, on its own sloping footing.
  function cobble(x,s,a,b,h){
    const angle=value(-.67,.12),N=7,base=top(x,s),topRing=[],foot=[];
    const cap=local(x+.12*a,s+.05*b,base+h);
    for(let k=0;k<N;k++){
      const th=TAU*k/N+value(-.055,.055),u=a*cos(th)*value(.84,1.09),v=b*sin(th)*value(.87,1.06);
      const dx=u*cos(angle)+v*sin(angle),ds=v*cos(angle)-u*sin(angle);
      const edge=top(x+dx,s+ds);
      if(Math.abs(edge-base)>Math.max(.23,b*.58))return;
      foot.push(local(x+dx,s+ds,Math.min(edge-.065,base+.06*h)));
      topRing.push(local(x+.85*dx,s+.86*ds,base+h*(.62+.18*cos(th)+.09*sin(3*th))));
    }
    const col=mix([108,112,104],[157,147,123],rand());
    for(let k=0;k<N;k++){
      const j=(k+1)%N,n=topRing[k].clone().sub(cap);n.y=.10;
      quad(shelf,foot[k],foot[j],topRing[j],topRing[k],tone(col,.89),n);
      tri(shelf,topRing[k],topRing[j],cap,tone(col,.98+.047*cos(k*.95)),up);
    }
  }
  const count=Math.round(L*(isBench?2.9:2.1));
  for(let i=0;i<count;i++){
    const pool=i%3,x0=[.31,.63,.49][pool],s0=[.49,.68,.81][pool];
    const x=W*(x0+.12*(rand()+rand()-1)),s=L*(s0+.17*(rand()+rand()-1));
    const r=value(.11,.38)*(i%9===0?1.55:1);
    cobble(x,s,r*value(.63,.95),r*value(1.05,1.9),r*value(.40,.83));
  }

  function tube(a,b,ra,rb,col,n=6){
    const axis=b.clone().sub(a);if(axis.lengthSq()<1e-7)return;axis.normalize();
    const ref=Math.abs(axis.y)<.85?up:V(1,0,0);
    const u=axis.clone().cross(ref).normalize(),v=axis.clone().cross(u).normalize();
    const ring=Array.from({length:n},(_,i)=>u.clone().multiplyScalar(cos(TAU*i/n)).addScaledVector(v,sin(TAU*i/n)));
    for(let i=0;i<n;i++){const j=(i+1)%n;
      const p=a.clone().addScaledVector(ring[i],ra),q=a.clone().addScaledVector(ring[j],ra);
      const f=b.clone().addScaledVector(ring[i],rb),g=b.clone().addScaledVector(ring[j],rb);
      quad(growth,p,q,g,f,tone(col,.94+.07*cos(i)),ring[i].clone().add(ring[j]));
      tri(growth,b,f,g,tone(col,1.19),axis);
      tri(growth,a,p,q,tone(col,1.07),axis.clone().negate());
    }
  }
  // One silt-caught fork stays low. Stems emerge only from exposed land.
  const drift=(u,v,h)=>local(W*u,L*v,top(W*u,L*v)+h);
  const log0=drift(.42,.57,.11),log1=drift(.47,.65,.16),log2=drift(.52,.73,.13);
  tube(log0,log1,.13,.11,[102,88,66],7);tube(log1,log2,.11,.066,[114,99,72],7);
  tube(log1,drift(.64,.685,.25),.079,.025,[110,93,66],6);
  function tussock(x,s,scale){
    const floor=top(x,s),anchor=sample(x,s);
    if(anchor.water!==null&&anchor.y+floor<anchor.water+.18)return;
    plantsBuilt++;
    for(let j=0;j<15;j++){
      const a=TAU*j*.382+value(-.16,.16),dr=V(cos(a),0,-sin(a)),side=V(sin(a),0,cos(a));
      const height=scale*value(.48,1.04),len=scale*value(.43,.88);
      const base=local(x+value(-.13,.13)*scale,s+value(-.13,.13)*scale,floor-.09);
      const mid=base.clone().addScaledVector(dr,len*.41).addScaledVector(up,height*.78);
      const tip=base.clone().addScaledVector(dr,len).addScaledVector(up,height*.76);
      tube(base,mid,scale*.029,scale*.014,[96,91,62],4);
      for(let k=0;k<3;k++){
        const t=.28*k;const start=base.clone().lerp(mid,.5+t*.65);
        const end=tip.clone().addScaledVector(side,(k-1)*scale*.22).addScaledVector(up,k*height*.055);
        const center=start.clone().lerp(end,.50).addScaledVector(up,.1*scale);
        const flank=side.clone().multiplyScalar(scale*value(.11,.21));
        const p=center.clone().add(flank),q=center.clone().sub(flank),spine=center.clone().addScaledVector(up,scale*.075);
        const col=mix([78,91,61],[118,125,78],rand());
        tri(growth,start,p,spine,col);tri(growth,p,end,spine,col);
        tri(growth,spine,end,q,tone(col,.91));tri(growth,start,spine,q,tone(col,.91));
      }
    }
  }
  const roots=[[.71,.53],[.65,.59],[.77,.47]];
  for(let i=0;i<site.plants;i++){const [x,s]=roots[i%roots.length];tussock(W*x,L*s,value(.83,1.25)*(isBench?.72:1));}
  const meshes=[rock,shelf,growth];
  return {meshes,origin,report:{id:site.id,side:site.side,stationRangeM:[minS,maxS],offsetRangeM:[minD,maxD],
    reliefRangeM:[minR,maxR],plantedClumps:plantsBuilt,waterSamples:wettable,emergentSamples:emergent,
    hullXZ:hull(footprint),triangles:meshes.reduce((n,m)=>n+m.positions.length/9,0)}};
}
