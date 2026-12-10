/** Wild Ridge WP03 • three.js ES module, no I/O. Coordinates are parent-local metres.
 * shedXZ / bendXZ / fieldXZ are points on the service lane, in that order.
 * groundY(x,z) samples the actual bare terrace in the same frame. The result
 * is detached; add it to that parent only after the whole build succeeds.
 */
export function buildTeaAccess(THREE, {
  shedXZ, bendXZ, fieldXZ, groundY, teaSide = 1, rowEnds = [],
  withLoad = true, crossingAt = 0.60, crossingEndXZ, seed = 31,
}) {
  const isPoint = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
  if (![shedXZ, bendXZ, fieldXZ].every(isPoint) || typeof groundY !== 'function')
    throw new TypeError('Supply three XZ points and a terrain height sampler');
  if (![1,-1].includes(teaSide) || !Number.isFinite(crossingAt) || crossingAt <= 0 || crossingAt >= 1)
    throw new RangeError('teaSide is +1 or -1; crossingAt is inside (0,1)');
  if (!Array.isArray(rowEnds) || !rowEnds.every(r=>Number.isFinite(r.at) && r.at>0 && r.at<1 && isPoint(r.endXZ)))
    throw new TypeError('Each row end needs {at, endXZ}');
  if (crossingEndXZ !== undefined && !isPoint(crossingEndXZ)) throw new TypeError('Invalid crossingEndXZ');
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  const vec2 = p => new THREE.Vector2(...p);
  const cache = new Map();
  function height(x,z) {
    const key=x+','+z;
    if (!cache.has(key)) {
      const y=groundY(x,z);
      if (!Number.isFinite(y)) throw new Error('Missing bare terrace at '+x+', '+z);
      cache.set(key,y);
    }
    return cache.get(key);
  }
  const [o,b,d]=[shedXZ,bendXZ,fieldXZ].map(vec2);
  const ab=b.clone().sub(o), bd=d.clone().sub(b);
  const l1=ab.length(), l2=bd.length();
  if(Math.min(l1,l2)<0.01) throw new RangeError('Coincident lane anchors');
  const t0=ab.clone().normalize(), t2=bd.clone().normalize(), tm=t0.clone().add(t2);
  if (tm.lengthSq()<1e-8) throw new RangeError('Reversed lane at bend anchor');
  tm.normalize();
  const origin=V(o.x,height(o.x,o.y),o.y);
  const length=l1+l2;
  function frame(s) {
    const first=s<=l1, L=first?l1:l2, t=(first?s:s-l1)/L;
    const p=first?o:b, q=first?b:d, a=first?t0:tm, e=first?tm:t2;
    const u=t*t, w=u*t;
    const center=p.clone().multiplyScalar(2*w-3*u+1).addScaledVector(a,L*(w-2*u+t))
      .addScaledVector(q,-2*w+3*u).addScaledVector(e,L*(w-u));
    const tangent=p.clone().multiplyScalar((6*u-6*t)/L).addScaledVector(a,3*u-4*t+1)
      .addScaledVector(q,(-6*u+6*t)/L).addScaledVector(e,3*u-2*t).normalize();
    return {center, tangent, right:new THREE.Vector2(-tangent.y,tangent.x)};
  }
  function onLand(x,z,dy=0) {return V(x-origin.x,height(x,z)-origin.y+dy,z-origin.z);}
  function landXZ(p,dy) {return onLand(p.x,p.y,dy);}
  function atXZ(s,w) {const f=frame(s);return f.center.addScaledVector(f.right,w*teaSide);}
  function at(s,w,dy) {return landXZ(atXZ(s,w),dy);}
  function smooth(a,b,x) {const f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f);}
  const bay=s=>1-smooth(.13,.40,s/length);
  const wave=s=>Math.sin(.75*s+.25)+.5*Math.sin(1.9*s);
  const roadEdge=s=>1.50+.095*wave(s)+.22*bay(s);
  const shedEdge=s=>-1.58-2.22*bay(s)-.065*wave(s+.85);
  let state=seed>>>0;
  function rnd(){state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;}
  const mix=(a,b,t)=>a.map((v,i)=>(1-t)*v+t*b[i]);
  const tone=(c,k)=>c.map(v=>Math.max(0,Math.min(255,v*k)));
  const toLinear=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
  function batch(name){
    const xyz=[],rgb=[];
    function face(a,b,c,color,out) {
      let p=b,q=c;
      const n=new THREE.Vector3().crossVectors(b.clone().sub(a),c.clone().sub(a));
      if(n.lengthSq()<1e-13)return;
      if(out && n.dot(out)<0){p=c;q=b;}
      const tones=Array.isArray(color[0])?color:[color,color,color];
      const order=p===b?[0,1,2]:[0,2,1];
      [a,p,q].forEach((v,i)=>{xyz.push(v.x,v.y,v.z);rgb.push(...tones[order[i]].map(toLinear));});
    }
    function quad(a,b,c,d,color,out){face(a,b,c,color,out);face(a,c,d,color,out);}
    return {name,xyz,rgb,face,quad};
  }
  const lane=batch('HarvestLane_Apron'), ditch=batch('StoneWatercourse_Crossing'),
    hedge=batch('TeaHeadland_ClippedEnds'), cart=batch('PickingCart_LeafCrates');
  const up=V(0,1,0);
  function box(m,point,cx,cy,cz,sx,sy,sz,col) {
    const p=[];
    for(const y of [-.5,.5])for(const z of [-.5,.5])for(const x of [-.5,.5])
      p.push(point(cx+x*sx,cy+y*sy,cz+z*sz));
    const center=point(cx,cy,cz);
    const sides=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
    for(const ids of sides){
      const [a,b,c,d]=ids.map(i=>p[i]);m.quad(a,b,c,d,col,a.clone().sub(center).add(b.clone().sub(center)).add(c.clone().sub(center)).add(d.clone().sub(center)));
    }
  }
  // Long continuous mineral bands follow use. Both margins are irregular; the
  // extra width sits at the shed, on the side opposite the ditch.
  const columns=[0,.075,.19,.33,.48,.67,.82,.93,1];
  const palette=[[111,105,82],[142,130,101],[155,139,108],[162,147,117],[155,140,109],
    [157,142,111],[149,135,104],[135,125,95],[112,107,82]];
  function roadTone(s,j){
    const crust=.5+.5*Math.cos(s*.57+j*.96+.64*Math.sin(s*.36-j*.7));
    return mix(tone(palette[j],.981+.043*Math.cos(s*.54-j*.61)),[143,135,110],.16*crust);
  }
  const segments=Math.max(8,Math.ceil(length/.72));
  function roadRow(s) {
    const left=shedEdge(s),width=roadEdge(s)-left;
    return columns.map((u,j)=>{
      const wander=j===0||j===columns.length-1?0:.045*Math.sin(s*.48+j*1.33);
      const crown=.012+.054*Math.sin(Math.PI*u);
      return at(s,left+u*width+wander,crown);
    });
  }
  let prev=roadRow(0);
  for(let i=1;i<=segments;i++){
    const s=length*i/segments, next=roadRow(s);
    for(let j=0;j<columns.length-1;j++){
      const s0=length*(i-1)/segments;
      const c0=roadTone(s0,j),c1=roadTone(s0,j+1),c2=roadTone(s,j+1),c3=roadTone(s,j);
      lane.face(prev[j],prev[j+1],next[j+1],[c0,c1,c2],up);
      lane.face(prev[j],next[j+1],next[j],[c0,c2,c3],up);
    }
    prev=next;
  }
  // Sparse larger chippings collect on the outer margins, with quiet tread in the middle.
  for(let n=0;n<Math.round(length*5);n++){
    const s=rnd()*length, edge=rnd()<.48?shedEdge(s):roadEdge(s);
    const w=edge-Math.sign(edge)*(.12+.42*rnd()), size=.025+.065*rnd();
    const u=(w-shedEdge(s))/(roadEdge(s)-shedEdge(s)), y=.012+.054*Math.sin(Math.PI*u);
    const phi=rnd()*2*Math.PI,c=tone([157,147,120],.88+.18*rnd());
    const center=at(s,w,y+.011+size*.14);
    const rim=Array.from({length:5},(_,j)=>{
      const ang=phi+j*2*Math.PI/5;
      return at(s+size*Math.cos(ang),w+.71*size*Math.sin(ang),y+.004);
    });
    for(let j=0;j<5;j++)lane.face(rim[j],rim[(j+1)%5],center,c,up);
  }
  // An exposed trough sits on the original soil. Its bed is slightly above the
  // ray-hit surface; the stone cheeks establish its depth without excavating terrain.
  const gutter=s=>roadEdge(s)+.36;
  const profile=[[-.37,.035],[-.31,.19],[-.20,.22],[-.135,.055],[.11,.046],[.22,.19],[.34,.22],[.42,.018]];
  const stonePalette=[[107,109,85],[144,143,113],[119,120,94],[71,79,67],[111,115,90],[150,148,118],[117,125,95]];
  const gutterStart=length*.045,gutterEnd=length*.97;
  const drainSteps=Math.max(8,Math.ceil((gutterEnd-gutterStart)/.52));
  function channelRow(s){
    return profile.map(([w,h],j)=>at(s,gutter(s)+w+.021*Math.sin(s*1.19+j),h));
  }
  prev=channelRow(gutterStart);
  for(let i=1;i<=drainSteps;i++){
    const s=gutterStart+(gutterEnd-gutterStart)*i/drainSteps, next=channelRow(s);
    for(let j=0;j<stonePalette.length;j++){
      if((j===1||j===5)&&i%3!==0) {
        const line0=prev[j].clone().lerp(next[j],.052), line1=prev[j+1].clone().lerp(next[j+1],.085);
        ditch.quad(prev[j],prev[j+1],line1,line0,[101,106,87],up);
        ditch.quad(line0,line1,next[j+1],next[j],tone(stonePalette[j],.93+.09*rnd()),up);
        continue;
      }
      ditch.quad(prev[j],prev[j+1],next[j+1],next[j],tone(stonePalette[j],.96+.067*rnd()),up);
    }
    prev=next;
  }
  // Stone lintels carry the cross-path across an uninterrupted dark channel.
  const crossing=crossingAt*length;
  function slab(a,b,far,c) {
    const span=s=>[gutter(s)-.53,gutter(s)+far];
    const [a0,a1]=span(a),[b0,b1]=span(b);
    const corners=[[a,a0],[a,a1],[b,b1],[b,b0]], top=corners.map(([s,w])=>at(s,w,.285));
    const bottom=corners.map(([s,w])=>at(s,w,.17));ditch.quad(...top,c,up);
    const center=top.reduce((u,p)=>u.add(p),V(0,0,0)).multiplyScalar(.25);
    for(let k=0;k<4;k++){
      const j=(k+1)%4;ditch.quad(bottom[k],bottom[j],top[j],top[k],tone(c,.73),top[k].clone().add(top[j]).multiplyScalar(.5).sub(center));
    }
  }
  const crossingHalf=Math.min(1.14,.20*length,crossing,length-crossing);
  for(let i=0;i<4;i++){
    const step=crossingHalf*2/4,a=crossing-crossingHalf+i*step;
    slab(a+.012,a+step-.012,.65+.035*Math.cos(i),tone([157,155,126],.95+.035*i));
  }
  // A shallow gravel ramp crosses into the actual picking aisle. It meets the
  // sill of the bridge and visually carries the lane into the row spacing.
  const aisleMouth=atXZ(crossing,gutter(crossing)+.63);
  const aisleEnd=crossingEndXZ?vec2(crossingEndXZ):atXZ(crossing,gutter(crossing)+4.55);
  const aisleDirection=aisleEnd.clone().sub(aisleMouth);
  if(aisleDirection.dot(frame(crossing).right)*teaSide<=0) throw new RangeError('Picking aisle must leave the drain towards the field');
  let aisleNormal=new THREE.Vector2(-aisleDirection.y,aisleDirection.x).normalize();
  const nearS=crossing-crossingHalf, farS=crossing+crossingHalf;
  const exitPair=[nearS,farS].map(s=>atXZ(s,gutter(s)+.65));
  if(aisleNormal.dot(exitPair[1].clone().sub(exitPair[0]))<0)aisleNormal.negate();
  const ct=Math.max(4,Math.ceil(aisleDirection.length()/.52));
  let oldRow;
  for(let i=0;i<=ct;i++){
    const u=i/ct,loc=aisleMouth.clone().lerp(aisleEnd,u);
    const width=crossingHalf*(1-.20*u);
    const ramp=.018+.253*(1-smooth(0,Math.min(.85,1.24/aisleDirection.length()),u));
    const dirBlend=smooth(0,.48,u);
    const sides=[0,1].map(k=>{
      const lateral=(k===1?1:-1)*width;
      const smoothEnd=loc.clone().addScaledVector(aisleNormal,lateral);
      const near=exitPair[k].clone().addScaledVector(aisleDirection,u);
      return near.lerp(smoothEnd,dirBlend);
    });
    const lateral=sides[1].clone().sub(sides[0]).normalize();
    const skirt=.20+.41*(ramp/.271);
    const nr=[landXZ(sides[0].clone().addScaledVector(lateral,-skirt),.009),
      landXZ(sides[0],ramp),landXZ(sides[0].clone().lerp(sides[1],.5),ramp+.014),
      landXZ(sides[1],ramp),landXZ(sides[1].clone().addScaledVector(lateral,skirt),.009)];
    if(oldRow)for(let j=0;j<4;j++)lane.quad(oldRow[j],oldRow[j+1],nr[j+1],nr[j],
       tone((j===0||j===3)?[121,117,88]:[147,133,102],.98+.022*Math.cos(u*9+j)),up);
    oldRow=nr;
  }
  const entry=(s)=>[[gutter(s)-1.48,.066],[gutter(s)-.83,.15],[gutter(s)-.53,.278]].map(([w,h])=>at(s,w,h));
  const inlet=entry(nearS),outlet=entry(farS);
  for(let j=0;j<2;j++){
    lane.quad(inlet[j],inlet[j+1],outlet[j+1],outlet[j],tone([149,140,113],.98+.02*j),up);
    for(const [sign,ends] of [[-1,inlet],[1,outlet]]){
      const ss=sign===-1?nearS:farS;
      const outer=entry(ss+sign*.35);
      for(const point of outer)point.y=height(point.x+origin.x,point.z+origin.z)-origin.y+.052;
      lane.quad(ends[j],ends[j+1],outer[j+1],outer[j],[129,121,94],up);
    }
  }

  // Trimmed tea brows face the headland. The far collar mates to an existing
  // row endpoint picked by the integrator. No rows are fabricated without sockets.
  for (const [index,row] of rowEnds.entries()){
    const s=row.at*length, head=atXZ(s,gutter(s)+.67);
    const target=vec2(row.endXZ), delta=target.clone().sub(head), len=delta.length();
    if (len<.2) throw new RangeError('Row '+index+' has coincident sockets');
    if(delta.dot(frame(s).right)*teaSide<=0)throw new RangeError('Row '+index+' socket lies on the wrong side of the drain');
    if(Math.abs(s-crossing)<crossingHalf+.66) throw new RangeError('Row '+index+' blocks the cross-path');
    const side=new THREE.Vector2(-delta.y,delta.x).normalize();
    const sections=Math.max(4,Math.ceil(len/.57));
    let prior;
    for(let i=0;i<=sections;i++){
      const u=i/sections, width=.71*(.28+.72*smooth(0,Math.min(.53,1.05/len),u))*(1+.037*Math.sin(i*1.31+index));
      const pt=head.clone().lerp(target,u);
      const rise=(.89+.085*Math.sin(i*.91+index))*(.48+.52*smooth(0,Math.min(.55,1.00/len),u));
      const prof=[[-.79,.025],[-1,.32],[-.88,.70],[-.55,.96],[-.05,1.05],[.55,.97],[.89,.72],[1,.38],[.82,.025]];
      const ring=prof.map(([ac,h])=>landXZ(pt.clone().addScaledVector(side,ac*width),rise*h));
      if(i===0||i===sections){
        const ctr=landXZ(pt,.35*rise);const exterior=V(delta.x,0,delta.y).multiplyScalar(i===0?-1:1);
        for(let j=0;j<ring.length;j++)hedge.face(ctr,ring[j],ring[(j+1)%ring.length],[65,87,44],exterior);
      }
      if(prior)for(let j=0;j<ring.length-1;j++){
        const cols=[[62,73,44],[62,86,47],[76,103,53],[105,126,63],[109,130,65],[87,112,53],[65,91,48],[58,76,44]];
        const ext=V(side.x*(j<4?-1:1),j>=2&&j<=5?2:.05,side.y*(j<4?-1:1));
        hedge.quad(prior[j],prior[j+1],ring[j+1],ring[j],tone(cols[j],.96+.075*rnd()),ext);
      }
      // Small overlapping leaf fans break the clipped skyline in the nearer view.
      if(i>0) for(let k=0;k<7;k++){
        const w=(rnd()-.5)*width*1.25, foot=pt.clone().addScaledVector(side,w);
        const dir=delta.clone().normalize().multiplyScalar((rnd()-.5)*.37).addScaledVector(side,(rnd()-.5)*.32);
        const base=landXZ(foot,rise*(1.03-.16*Math.abs(w)/width));
        const tip=base.clone().add(V(dir.x,.035+rnd()*.08,dir.y));
        const wing=V(-dir.y,.023,dir.x).multiplyScalar(.39);
        const mid=base.clone().lerp(tip,.51);
        hedge.quad(base,mid.clone().add(wing),tip,mid.clone().sub(wing),tone([115,134,70],.94+.09*rnd()),up);
      }
      prior=ring;
    }
  }
  if(withLoad) makeLoadingBay();

  function makeLoadingBay(){
    // Three physical contact points define each rigid support plane, including
    // the cart axle pair and front stand. Terrain is sampled under the props.
    function support(s,w,contacts,clearance) {
      const f=frame(s),ctr=atXZ(s,w);
      const ex=f.right, forward=f.tangent;
      const xz=(x,z)=>ctr.clone().addScaledVector(ex,x).addScaledVector(forward,-z);
      const grounded=contacts.map(([x,z])=>landXZ(xz(x,z),clearance));
      const [p0,p1,p2]=grounded;
      const n=p1.clone().sub(p0).cross(p2.clone().sub(p0)).normalize();
      if(n.y<0)n.negate();
      const ax=V(ex.x,0,ex.y);ax.y=-(n.x*ax.x+n.z*ax.z)/n.y;ax.normalize();
      const az=ax.clone().cross(n).normalize();
      const loc=V(ctr.x-origin.x,0,ctr.y-origin.z);
      loc.y=p0.y-(n.x*(loc.x-p0.x)+n.z*(loc.z-p0.z))/n.y;
      return (x,y,z)=>loc.clone().addScaledVector(ax,x).addScaledVector(n,y).addScaledVector(az,z);
    }
    const paint=[76,103,96], steel=[69,73,65], wood=[142,111,69];
    const stand=support(Math.min(length*.16,3.35),-2.35,[[-.735,0],[.735,0],[0,-1.34]],.052);
    // Two independent tyres, spoke openings, a short tow bar and parking foot.
    function wheel(cx) {
      const R=.39, inner=.285, thickness=.12, N=14, cy=.39;
      const rim=(x,r,k)=>stand(x,cy+r*Math.cos(k*2*Math.PI/N),r*Math.sin(k*2*Math.PI/N));
      for(let k=0;k<N;k++){
        const j=(k+1)%N;
        for(const side of [-1,1]){
          const x=cx+side*thickness*.5;
          cart.quad(rim(x,R,k),rim(x,R,j),rim(x,inner,j),rim(x,inner,k),[53,55,49],stand(side,0,0).sub(stand(0,0,0)));
        }
        const radial=rim(cx,R,k).sub(stand(cx,cy,0));
        cart.quad(rim(cx-thickness/2,R,k),rim(cx-thickness/2,R,j),rim(cx+thickness/2,R,j),rim(cx+thickness/2,R,k),[49,51,45],radial);
        cart.quad(rim(cx-thickness/2,inner,k),rim(cx+thickness/2,inner,k),rim(cx+thickness/2,inner,j),rim(cx-thickness/2,inner,j),steel,radial.negate());
      }
      for(let i=0;i<4;i++){
        const angle=i*Math.PI/4;
        const rotate=(x,y,z)=>stand(cx+x,cy+y*Math.cos(angle)-z*Math.sin(angle),y*Math.sin(angle)+z*Math.cos(angle));
        box(cart,rotate,0,0,0,.055,.05,inner*2,[104,106,89]);
      }
    }
    wheel(-.735);wheel(.735);box(cart,stand,0,.39,0,1.54,.10,.10,steel);
    box(cart,stand,0,.60,-.25,1.40,.14,2.0,wood);
    box(cart,stand,0,.43,-1.35,.10,.10,1.2,steel);
    box(cart,stand,0,.22,-1.34,.13,.43,.13,steel);
    box(cart,stand,0,.46,-1.97,.45,.09,.095,steel);
    for(const x of [-.66,.66]){
      for(const z of [-1.17,-.22,.65])box(cart,stand,x,.90,z,.075,.67,.085,paint);
      for(const y of [.80,1.07])box(cart,stand,x,y,-.25,.085,.14,1.97,paint);
    }
    // Open ventilated leaf hampers, with handles, slats and fresh tea visible.
    function crate(point,x,base,z,width,height,depth,full,colour) {
      const top=base+height;
      box(cart,point,x,base+.045,z,width,.09,depth,tone(colour,.77));
      for(const u of [-1,1])for(const v of [-1,1])
        box(cart,point,x+u*(width/2-.045),base+height*.51,z+v*(depth/2-.045),.09,height,.09,tone(colour,.90));
      for(const y of [.30,.61,.92]){
        for(const v of [-1,1])box(cart,point,x,base+height*y,z+v*(depth/2-.024),width,.16*height,.048,colour);
        for(const u of [-1,1])box(cart,point,x+u*(width/2-.024),base+height*y,z,.048,height*.16,depth,colour);
      }
      if(!full)return;
      const ctr=point(x,top+.07,z);
      const verts=Array.from({length:10},(_,i)=>{
        const a=2*Math.PI*i/10;return point(x+.47*width*Math.cos(a),top-.075+.036*Math.cos(3*a),z+.44*depth*Math.sin(a));
      });
      for(let i=0;i<verts.length;i++)cart.face(ctr,verts[i],verts[(i+1)%verts.length],tone([94,110,57],.88+.14*rnd()),up);
      for(let k=0;k<48;k++){
        const a=rnd()*Math.PI*2,r=.84*Math.sqrt(rnd());
        const xx=x+Math.cos(a)*width*.44*r,zz=z+Math.sin(a)*depth*.41*r;
        const yy=top+.093-.108*r+.018*rnd(), angle=rnd()*Math.PI, ln=.055+.04*rnd();
        const dx=ln*Math.cos(angle),dz=ln*Math.sin(angle);
        const tip=point(xx+dx,yy+.016,zz+dz),base=point(xx-dx,yy-.007,zz-dz);
        const ridge=point(xx,yy+.023,zz), c=tone([111,131,64],.90+.14*rnd());
        cart.face(base,point(xx-.30*dz,yy,zz+.30*dx),ridge,c,up);
        cart.face(ridge,point(xx-.30*dz,yy,zz+.30*dx),tip,c,up);
        cart.quad(base,ridge,tip,point(xx+.33*dz,yy-.003,zz-.33*dx),tone(c,.9),up);
      }
    }
    crate(stand,0,.68,-.72,1.13,.53,.79,true,[177,135,70]);
    crate(stand,0,.68,.15,1.13,.53,.78,true,[163,123,65]);
    const unload=support(Math.min(length*.08,1.55),-2.62,[[-.45,.34],[.45,.34],[0,-.34]],.055);
    crate(unload,0,0,0,1.04,.55,.76,false,[132,104,71]);
    crate(unload,0,.55,0,1.04,.55,.76,false,[162,126,77]);
  }
  const meshes=[lane,ditch,hedge,cart].filter(m=>m.xyz.length);
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0});
  material.name='Harvest_Matte_VertexColour';
  const group=new THREE.Group();group.name='TeaHarvestAccess';group.position.copy(origin);
  const geometry=[];
  for(const m of meshes){
    const g=new THREE.BufferGeometry();geometry.push(g);
    g.setAttribute('position',new THREE.Float32BufferAttribute(m.xyz,3));
    g.setAttribute('color',new THREE.Uint8BufferAttribute(m.rgb.map(c=>Math.round(255*c)),3,true));
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    const mesh=new THREE.Mesh(g,material);mesh.name=m.name;group.add(mesh);
  }
  group.userData={units:'metre',up:'+Y',shedXZ:[...shedXZ],bendXZ:[...bendXZ],fieldXZ:[...fieldXZ],teaSide,
    rowEnds:rowEnds.map(r=>({at:r.at,endXZ:[...r.endXZ]})),crossingAt,crossingEndXZ:aisleEnd.toArray(),withLoad,seed};
  return {group,dispose(){group.removeFromParent();for(const g of geometry)g.dispose();material.dispose();}};
}
