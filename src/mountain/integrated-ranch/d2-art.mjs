// D2 dressing only. Geometry is local to this Lab and is never registered as a collision shape.
// Approximate each mounted pine crown by an ellipsoid. Test the positive
// half-ray from each receiver to the same sun that lights the sky.
function canopyReceiver(T,world,sun){
 const crowns=[],matrix=new T.Matrix4(),box=new T.Box3(),center=new T.Vector3(),size=new T.Vector3();
 world.traverse(o=>{
  if(!o.isInstancedMesh||!(o.name==='Alpine pine'||(o.name==='D2 library conifer'&&o.material.alphaTest>0)))return;
  o.geometry.computeBoundingBox();
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,matrix);box.copy(o.geometry.boundingBox).applyMatrix4(matrix);
   box.getCenter(center);box.getSize(size);
   const rx=Math.max(.3,size.x*.43),ry=Math.max(.5,size.y*.40),rz=Math.max(.3,size.z*.43);
   const sx=sun.x/rx,sy=sun.y/ry,sz=sun.z/rz;
   crowns.push({x:center.x,y:center.y+.07*size.y,z:center.z,rx,ry,rz,sx,sy,sz,den:sx*sx+sy*sy+sz*sz});
  }
 });
 return (x,y,z)=>{
  let coverage=0;
  for(const c of crowns){
   if((c.z-z)*Math.sign(sun.z)<-c.rz||(c.x-x)*Math.sign(sun.x)<-c.rx||c.y+c.ry<y)continue;
   const dx=(c.x-x)/c.rx,dy=(c.y-y)/c.ry,dz=(c.z-z)/c.rz;
   const t=(dx*c.sx+dy*c.sy+dz*c.sz)/c.den;if(t<=0)continue;
   const d=(dx-t*c.sx)**2+(dy-t*c.sy)**2+(dz-t*c.sz)**2;
   if(d<1)coverage=Math.max(coverage,.51*(1-T.MathUtils.smoothstep(d,.15,1)));
  }
  return coverage;
 };
}
export async function addD2(T,world,data,civilianCar,library,sun=null,naturalShade=false){
 const layer=new T.Group();layer.name='D2 Scenic Composition (non-interactive)';world.add(layer);
 const tex=new T.TextureLoader();
 const pine=await tex.loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/pine_color.png');
 pine.colorSpace=T.SRGBColorSpace;pine.anisotropy=4;
 const bark=await tex.loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/Bark_NormalTree.png');
 bark.colorSpace=T.SRGBColorSpace;
 const mat=(color,extra={})=>new T.MeshLambertMaterial({color,...extra});
 const oak=mat('#9c9770'), wood=mat('#685448'), dark=mat('#292723'), railing=mat('#535c55'), walls=mat('#dfcdb3'), trim=mat('#eee5c7'), roof=mat('#8b3730'), coolRoof=mat('#44686b'), windowM=mat('#476d77'), gravel=mat('#77776a'), stone=mat('#7a7c6f'), tarmac=mat('#494d48'), marks=mat('#c7c4aa'), white=mat('#e8e2cb');
 const transform=new T.Object3D();
 const time={value:0}, peopleActors=[], flags=[], smallBins=[];
 const wind=(m,body)=>{m.onBeforeCompile=s=>{s.uniforms.alpineTime=time;s.vertexShader='uniform float alpineTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+body)};m.customProgramCacheKey=()=>body;return m;};
 const rng=(i)=>((Math.sin(i*42.138+15.122)*58149.432)%1+1)%1;
 function combine(parts){
  const pos=[],color=[],norm=[],p=new T.Vector3(),n=new T.Vector3(),m=new T.Matrix3();
  for(const [g,x,y,z,sx,sy,sz,ry,rx,rz,c] of parts){
   const h=g.index?g.toNonIndexed():g;
   transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);transform.rotation.set(rx,ry,rz,'YXZ');transform.updateMatrix();m.getNormalMatrix(transform.matrix);
   const a=h.getAttribute('position'),b=h.getAttribute('normal'),t=new T.Color(c);
   for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(transform.matrix);n.fromBufferAttribute(b,i).applyMatrix3(m).normalize();pos.push(...p);norm.push(...n);color.push(t.r,t.g,t.b);}
   if(h!==g)h.dispose();g.dispose();
  }
  const out=new T.BufferGeometry();for(const [k,a] of Object.entries({position:pos,normal:norm,color}))out.setAttribute(k,new T.Float32BufferAttribute(a,3));return out;
 }
 const part=(g,x,y,z,sx,sy,sz,c,ry=0,rx=0,rz=0)=>[g,x,y,z,sx,sy,sz,ry,rx,rz,c];
 const ico=(sub=0)=>new T.IcosahedronGeometry(1,sub), sphere=()=>new T.SphereGeometry(1,8,5);
 const boxGeo=new T.BoxGeometry();
 function rock(j){
  const g=new T.BufferGeometry(),ps=[],ids=[],rgb=[],n=9;
  const layers=[[-.48,.78],[-.16,1],[.03,.98],[.09,.87],[.47,.76],[.55,.56]];
  for(const [k,[y,s]] of layers.entries())for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n,e=(.79+.34*rng(i+j*23)),dx=Math.cos(a)*e*s,dz=Math.sin(a)*e*s;
    ps.push(dx+(.12-.055*k)*j/2,y+dx*.28-dz*.16+(rng(i*5+k+j)-.5)*.18,dz+.15*Math.sin(k+j));
  }
  for(let k=0;k<layers.length-1;k++)for(let i=0;i<n;i++){const a=k*n+i,b=k*n+(i+1)%n;ids.push(a,a+n,b,b,a+n,b+n);}
  for(let i=1;i<n-1;i++)ids.push((layers.length-1)*n,(layers.length-1)*n+i+1,(layers.length-1)*n+i);
  g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ids);
  const a=g.toNonIndexed();g.dispose();a.computeVertexNormals();
  for(let i=0;i<ids.length;i+=3){const k=Math.floor(Math.min(...ids.slice(i,i+3))/n);const v=(k===2?.46:k===3?.72:.78)+.20*rng(i+j*7);for(let j=0;j<3;j++)rgb.push(v,v*.97,v*.92)}
  a.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return a;
 }
 function grass(dwarf=false){
  const pos=[],cols=[],cols0=(dwarf?['#4f6430','#717f3c','#b69b47']:['#839946','#bab060','#c8b979']).map(c=>new T.Color(c));
  for(let i=0;i<(dwarf?9:13);i++){
   const a=i*2.399, rr=.13+.22*rng(i+52),h=.14+.40*rng(i+77),w=dwarf?.087:.028;
   const x=Math.cos(a)*rr,z=Math.sin(a)*rr,dx=Math.cos(a),dz=Math.sin(a);
   pos.push(x+dz*w,0,z-dx*w,x-dz*w,0,z+dx*w,x+dx*.24,h,z+dz*.24);
   for(let j=0;j<3;j++){const c=cols0[i%3];const f=j===2?1:.58;cols.push(c.r*f,c.g*f,c.b*f);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();return g;
 }
 const sheep=combine([
  part(sphere(),0,.65,0,.49,.43,.76,'#e2dfc8'),
  ...Array.from({length:7},(_,i)=>part(ico(1),.28*Math.sin(i*1.9),.68+.13*rng(i+5),-.43+i*.14,.29,.31,.31,i%2?'#efebd5':'#c9c6ae')),
  part(sphere(),0,.79,.62,.23,.31,.29,'#655a4c',0,.35),part(sphere(),0,.68,.8,.153,.15,.15,'#51493f'),
  ...[-1,1].flatMap(x=>[part(sphere(),x*.235,.91,.61,.13,.056,.13,'#645848'),...[-1,1].map(z=>part(new T.CylinderGeometry(.041,.033,.46,5),x*.25,.22,z*.36,1,1,1,'#655d4b'))])
 ]);
 const post=combine([part(new T.BoxGeometry(.13,1.05,.14),0,.46,0,1,1,1,'#d4dac8'),part(new T.BoxGeometry(.14,.235,.151),0,.852,0,1,1,1,'#3c4240'),part(new T.BoxGeometry(.09,.084,.159),0,.876,0,1,1,1,'#f6dc7d')]);
 const vertex=mat('white',{vertexColors:true,side:T.DoubleSide});
 const leafMotion='float bend=clamp(position.y*.038,0.,.11); transformed.x += bend*sin(alpineTime*1.2+position.z*.4);';
 const stock=library.RoadPine.parts.map((p,i)=>{
  const g=new T.BufferGeometry();
  for(const [field,k,n] of [['position','position',3],['normal','normal',3],['uv','uv',2]])g.setAttribute(field,new T.Float32BufferAttribute(p[k],n));
  g.setIndex(p.index);
  return [g,i?wind(mat('#bcbc9d',{map:pine,alphaTest:.40,side:T.DoubleSide}),leafMotion):mat('#675846',{map:bark})];
 });
 function renderInstanced(name,rows,geometries, colors){
  const bins=new Map();
  for(const [i,v] of rows.entries()){
   const k=Math.floor(v[0]/95)+','+Math.floor(v[2]/120)+','+i%geometries.length;
   if(!bins.has(k))bins.set(k,[]);bins.get(k).push(v);
  }
  for(const [k,list] of bins){const [geom,m]=geometries[Number(k.split(',').at(-1))];const inst=new T.InstancedMesh(geom,m,list.length);
   list.forEach(([x,y,z,a,b,c,r,t],i)=>{
    transform.position.set(x,y,z);transform.scale.set(a,b,c);transform.rotation.set(0,r,0);transform.updateMatrix();inst.setMatrixAt(i,transform.matrix);
    if(colors)inst.setColorAt(i,new T.Color(colors[Math.min(colors.length-1,Math.floor(t*colors.length))]));
   });
   inst.computeBoundingSphere();inst.name='D2 '+name;layer.add(inst);const horizon=name==='sedge'||name==='dwarf shrub'?230:name==='stratified slate'?365:0;if(horizon)smallBins.push([inst,inst.boundingSphere.center.z,inst.boundingSphere.radius+horizon]);
  }
 }
 const fleece=wind(mat('white',{vertexColors:true}), '#ifdef USE_INSTANCING\nfloat phase=dot(instanceMatrix[3].xz,vec2(.7,.49)); float nod=(.5+.5*sin(alpineTime*1.26+phase))*smoothstep(.52,.85,position.z)*smoothstep(.28,.66,position.y); transformed.y-=nod*.28; transformed.z+=nod*.14;\n#endif');
 const grassMat=wind(mat('white',{vertexColors:true,side:T.DoubleSide}),'transformed.x+=position.y*position.y*.31*sin(alpineTime*1.7+position.z+position.x);');
 let tall=data.tree.filter((q,i)=>i%2===0||q[3]>13).map(p=>[p[0],p[1]-.34,p[2],p[3]*1.32,p[4],p[5]*1.32,p[6],p[7]]); // LOD selected at bake/load, not camera-facing swaps.
 // Keep the view deck and roofs clear, and reserve enough negative space to read the descending valley.
 const built=[...data.lookout,...data.lodge,...data.barn];
 const free=([x,y,z])=>!built.some(b=>Math.hypot(x-b.p[0],z-b.p[2])<Math.hypot(b.w,b.len)*.59+1.0);
 tall=tall.filter(free);
 for(const chunk of stock)renderInstanced('library conifer',tall,[chunk],['#789277','#a1b189','#d0c99d','#8b9b77']);
 renderInstanced('stratified slate',(data.slate??[]).filter(free).map(p=>[p[0],p[1]-p[4]*.28,p[2],p[3],p[4]*.83,p[5],p[6],p[7]]),[0,1,2].map(i=>[rock(i),vertex]),['#9d9d8c','#8d9287','#b4a389','#a3a894']);
 renderInstanced('sedge',(data.sedge??[]).filter(free),[[grass(),grassMat]]);
 renderInstanced('dwarf shrub',(data.dwarf??[]).filter((q,i)=>i%2===0&&free(q)),[[grass(true),grassMat]],['#afb488','#c2b882','#8a9d72']);
 renderInstanced('reflectors',data.mile,[[post,vertex]]);
 renderInstanced('flock',data.sheep.filter(free),[[sheep,fleece]],['#fef9eb','#ded2ad','#ecebdf']);
 function box(parent,m,x,y,z,w,h,l){const a=new T.Mesh(boxGeo,m);a.scale.set(w,h,l);a.position.set(x,y,z);parent.add(a);return a;}
 function beam(parent,m,a0,b0,width,depth=width){
  const a=new T.Vector3(...a0),b=new T.Vector3(...b0),d=b.clone().sub(a);
  const p=box(parent,m,...a.clone().lerp(b,.5),width,d.length(),depth);
  p.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return p;
 }
 for(const line of data.fences){

  for(const [i,[x,y,z]] of line.entries()){
   box(layer,i%3===0?oak:wood,x,y+.22,z,.18,1.24,.17);
   if(i)for(const h of [.29,.7])beam(layer,wood,[line[i-1][0],line[i-1][1]+h,line[i-1][2]],[x,y+h,z],.10,.13);
  }
 }
 function frame(o,label){
  const p=new T.Group();p.position.set(...o.p);p.rotation.y=o.yaw;p.name=label;layer.add(p);return p;
 }
 function bases(p,o,m=stone){
  box(p,m,0,-o.depth*.52,0,o.w+.22,o.depth+.14,o.len+.24);
  for(let y=-.58;y>Math.max(-o.depth,-5);y-=.59){
   for(const x of [-1,1])box(p,gravel,x*(o.w/2+.13),y,0,.028,.045,o.len);
  }
 }
 function home(o,large){
  const p=frame(o,large?'High meadow farmstead':'High meadow utility barn'),w=o.w,l=o.len,h=large?4.5:3.2;
  bases(p,o,large?stone:gravel);
  box(p,large?walls:wood,0,h*.5,0,w,h,l);
  box(p,wood,0,.19,0,w+.16,.37,l+.13);
  for(let z=-l*.35;z<l*.43;z+=2.5){
   for(const sign of [-1,1]){
    box(p,trim,w*.505*sign,h*.61,z,.19,1.19,1.64);
    box(p,windowM,w*.52*sign,h*.61,z,.065,.91,1.29);
    box(p,trim,w*.527*sign,h*.61,z,.052,.98,.062);
   }
  }
  for(const j of [-1,1]){
   const slope=large?.36:.43,rf=box(p,large?roof:coolRoof,j*w*.25,h+w*slope*.25,0,w*.555/Math.cos(slope),.18,l+.93);
   rf.rotation.z=-j*slope;
   for(let z=-l*.48;z<l*.50;z+=.85){const f=box(p,large?roof:railing,j*w*.25,h+w*slope*.25+.108,z,w*.55/Math.cos(slope),.07,.03);f.rotation.z=-j*slope;}
   const cap=new T.Shape();cap.moveTo(-w*.5,0);cap.lineTo(w*.5,0);cap.lineTo(0,w*slope*.5);cap.closePath();
   const g=new T.Mesh(new T.ShapeGeometry(cap),mat(large?'#978474':'#786c58',{side:T.DoubleSide}));g.position.set(0,h,j*(l*.5+.011));p.add(g);
   box(p,dark,0,.93,j*(l*.5+.023),1.7,1.86,.085);
  }
  if(large){
   box(p,roof,w*.32,h+.6,l*.27,.72,2.18,.68);box(p,dark,w*.32,h+1.68,l*.27,.84,.14,.76);
   const porch=box(p,coolRoof,-w*.5-1,2.8,.4,2.55,.12,5.1);porch.rotation.z=.11;
   for(const z of [-1.86,2.65])box(p,wood,-w*.5-2.07,1.36,z,.17,2.74,.18);
  }
 }
 data.lodge.forEach(o=>home(o,true));data.barn.forEach(o=>home(o,false));
 const personColors=['#b55d43','#d4a95b','#586c95','#668879','#9b4d40','#c9c2ad','#705969'];
 const personModels=personColors.map((p,i)=>{
  const skin='#bf9a7a',cloth=i%2?'#3f4c4c':'#434b51',y=1.58+rng(i)*.22;
  return combine([part(new T.CylinderGeometry(.183,.154,.50,7),0,1.14,0,1,1,.69,p),
   part(sphere(),0,y-.12,0,.114,.139,.103,skin),part(sphere(),0,y-.055,-.008,.123,.077,.107,'#3e3832'),
   part(new T.BoxGeometry(.245,.28,.11),0,1.16,-.12,1,1,1,'#524f43'),
   ...[-1,1].flatMap(a=>[part(sphere(),a*.105,.40,0,.086,.387,.091,cloth,0,a*.065,a*.055),part(sphere(),a*.1,.058,.053,.09,.061,.15,'#4a4140'),part(sphere(),a*.20,1.075+(i%3===0&&a===1?.22:0),.045,.061,.242,.067,p,0,i%3===0&&a===1?-1.5:-.20,a*.18),part(sphere(),a*.24,i%3===0&&a===1?1.30:.862,i%3===0&&a===1?.28:.05,.047,.065,.048,skin)])
  ]);
 });
 const people=mat('white',{vertexColors:true});
 for(const [i,o] of data.lodge.entries()){
  const p=frame(o,'Farmyard visitor cluster');
  const bed=o.w*.5;
  for(const k of [-1,1]){const trough=box(p,wood, -bed-.28,.29,k*1.34,.55,.49,1.46); trough.rotation.y=.07;box(p,dark,-bed-.28,.541,k*1.34,.41,.014,1.24);}
 }
 function sign(o,label,sub,palette){
  const p=frame(o,label),w=o.w??(label==='雲脊牧場'?5.9:5.05),h=1.95;
  for(const k of [-1,1])box(p,wood,k*w*.45,.93,.0,.17,2.95,.17);
  box(p,dark,0,1.87,0,w+.18,h+.14,.18);
  const c=document.createElement('canvas');c.width=512;c.height=192;const ctx=c.getContext('2d');
  ctx.fillStyle=palette;ctx.fillRect(0,0,512,192);ctx.strokeStyle='#ede7c8';ctx.lineWidth=6;ctx.strokeRect(10,10,492,172);
  ctx.fillStyle='#f5f0db';ctx.textAlign='center';ctx.font='bold 65px "Microsoft JhengHei", sans-serif';ctx.fillText(label,256,88);
  ctx.font='bold 21px sans-serif';ctx.fillText(sub,256,133);
  const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:tx});
  for(const k of [-1,1]){const f=new T.Mesh(new T.PlaneGeometry(w,h),m);f.position.set(0,1.86,k*.102);f.rotation.y=k===1?0:Math.PI;p.add(f);}
 }
 sign({...data.farmBoard[0],yaw:data.farmBoard[0].yaw-.40},'雲脊牧場','ALPINE PASTURES','#4f5f3c');
 for (const [i,o] of data.lookout.entries()){
  const p=frame(o,i?'Mountain lookout terrace':'Summit parking pocket');
  if(i!==2)bases(p,o);
  else {
   // This last pullout is an open timber overlook carried on piers, not a tall blank concrete box.
   box(p,wood,0,-.29,0,o.w,.55,o.len);
   for(const z of [-6.6,-2.2,2.2,6.6]){
    box(p,wood,0,-.61,z,o.w,.28,.33);
    for(const x of [-2.55,2.55]){
     box(p,stone,x,-o.depth*.57,z,.49,o.depth,.52);
     box(p,wood,x,-.94,z,.25,1.15,.28);
     const z2=z+(z<0?1:-1)*1.35;
     beam(p,wood,[x,-.66,z2],[x,-2.52,z],.19,.18);
    }
   }
   for(const x of [-1,1])box(p,trim,x*o.w*.493,-.16,0,.10,.18,o.len);
  }
  box(p,i?oak:tarmac,0,.019,0,o.w,.10,o.len);
  const verge=box(p,gravel,-o.w*.372,.088,0,o.w*.25,.065,o.len);
  const far=o.w*.49;
  for(const zEnd of [-1,1]){
   for(let x=-far;x<=far;x+=2)box(p,railing,x,.60,zEnd*(o.len*.49),.10,1.08,.10);
   box(p,railing,0,1.00,zEnd*(o.len*.49),o.w,.085,.085);
  }
  for(let z=-o.len/2+.25;z<o.len/2;z+=2.4)box(p,railing,far,.61,z,.10,1.13,.10);
  for(const hy of [.32,.63,1.03])box(p,railing,far,hy,0,.089,.071,o.len);
  if(i===0){
   for(let j=-3;j<=3;j++){
    const z=j*3.45;box(p,marks,.2,.084,z+1.49,4.45,.015,.075);
    if(j===-2||j===0||j===1||j===3){
     const car=civilianCar(j===0?'crossover':j===1?'hatch':'saloon',[0xa1b1bd,0x77524a,0x587780,0xafada1][(j+5)%4]);
     car.rotation.y=(j%2?-1:1)*Math.PI/2;car.position.set(.20,.080,z);p.add(car);
    }
   }
  }else if(i===1){
   // Raised compact lookout shelter with Taiwan mountain-route colours, clear even at chase speed.
   const shelter=5.9,shelterX=1.88,sz=-1.9;
   for(const ax of [-1,1])for(const az of [-1,1]){
    box(p,stone,shelterX+ax*2.6,.26,sz+az*3.2,.42,.54,.42);
    box(p,wood,shelterX+ax*2.6,1.80,sz+az*3.2,.23,2.65,.24);
   }
   for(const z of [-1,1]){
    const a=box(p,roof,shelterX,3.47,sz+z*1.85,6.8,.22,3.90);
    a.rotation.x=z*.25;
    box(p,trim,shelterX,3.16,sz+z*3.66,6.50,.19,.20);
   }
   box(p,stone,shelterX+.2,.13,sz,shelter,.24,7.6);
   box(p,wood,shelterX+1.40,.75,sz,.31,.12,5.2);
   const lookoutSign={...o,p:[o.p[0]+Math.cos(o.yaw)*2.15,o.p[1]+1.42,o.p[2]-Math.sin(o.yaw)*2.15],w:4.97,yaw:o.yaw};
   sign(lookoutSign,'雲脊觀景台','ALPINE RIDGE  /  3150 m','#3e6c59');
   for(const z of [-5,4]){
    for(const v of [-.56,.56])box(p,stone,-1.5,.25,z+v,.36,.47,.18);
    box(p,wood,-1.5,.49,z,.48,.085,1.85);
   }
   box(p,wood,-2.5,.57,-o.len*.33,1.12,1.16,.91);
   box(p,coolRoof,-2.5,1.22,-o.len*.33,1.36,.19,1.15);
  }else{
   const stele=box(p,stone,1.8,1.35,-1.2,1.18,2.65,.58);
   stele.rotation.z=-.075;
   box(p,gravel,1.72,.21,-1.2,1.86,.39,1.28);
   const pennant=wind(mat('#ce7d38',{side:T.DoubleSide}),'transformed.z+=position.x*.28*sin(alpineTime*5.2-position.x*5.8);');
   for(const [x,z] of [[-1.8,-4.9],[-2.1,2.6],[1.7,5.2]]){
    box(p,railing,x,1.58,z,.075,3.18,.075);
    const flag=new T.PlaneGeometry(.98,.48,9,2), a=flag.getAttribute('position');for(let j=0;j<a.count;j++){const f=a.getX(j)+.49;a.setXYZ(j,f*.99,a.getY(j)*(1-f*.58),0)}flag.computeVertexNormals();
    const mark=new T.Mesh(flag,pennant);mark.position.set(x,2.79,z);mark.rotation.y=-.34;p.add(mark); flags.push(mark);mark.userData.keepLocalSpace=true;
   }
  }
  for(let j=0;j<(i===2?5:i?12:7);j++){
   const a=new T.Mesh(personModels[(j+i)%personModels.length],people);
   const z=(rng(j+81)*.87-.44)*o.len;a.position.set(i?(rng(j*2+26)*.64-.18)*o.w:(rng(j+15)*.16-.41)*o.w,.082,z);
   a.rotation.y=i?(1.05+rng(j+45)*2.3):rng(j)*Math.PI*2;p.add(a);peopleActors.push([a,a.position.clone(),a.rotation.y,(j+i*19)*1.31,i===0?.20:.085]);
  }
 }
 for(const o of data.signposts){const label=o.label==='pass'?'雲脊觀景台':'山岳步道';sign(o,label,o.label==='pass'?'RIDGE OUTLOOK  /  3150 m':'RIDGELINE TRAIL','#426251');}
 for(const o of data.exitBoard)sign(o,'松谷遊憩區','PINE VALLEY  /  2 km','#426251');
 for(const wall of data.wall)for(let j=1;j<wall.length;j++){
  const a=wall[j-1],b=wall[j];if(Math.hypot(a[0]-b[0],a[2]-b[2])>6)continue;
  for(let k=0;k<3;k++)beam(layer,k===2?stone:gravel,[a[0],a[1]-.27+k*.36,a[2]],[b[0],b[1]-.27+k*.36,b[2]],.66-k*.12,.37);
 }
 function setPiece(label,rows,width,material,paints){
  const g=new T.BufferGeometry(),v=rows.flat(2),ids=[],rgba=[],col=new T.Color();
  for(let i=0;i<rows.length;i++)for(let j=0;j<width;j++){
   col.set(paints[Math.floor(rng(i*89+j*13)*paints.length)]);
   if(j===0||j===width-1)col.multiplyScalar(.72);
   rgba.push(col.r,col.g,col.b);
   if(i&&j){const k=i*width+j;ids.push(k,k-width,k-1,k-1,k-width,k-width-1);}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(rgba,3));g.setIndex(ids);g.computeVertexNormals();
  const a=new T.Mesh(g,material);a.name=label;layer.add(a);
 }
 for(const region of data.rockBeds)setPiece('Slaty cut linked to hillside',region,7,vertex,['#84857a','#7f8172','#8e8978','#969182','#6f776e','#858578','#969082']);
 if(data.walk.length>1)setPiece('Walkway between bays',data.walk,2,vertex,['#968d77','#8f8774','#969381']);
 if(data.walkLedge?.length>1)setPiece('Ridge footpath to timber lookout',data.walkLedge,2,vertex,['#9e967e','#a19a83','#969381']);

 // Irregular canopy penumbra, batched as a road-following receiving strip only under grove clusters.
 const verts=[],alpha=[],indices=[];
 const projected=sun?canopyReceiver(T,world,sun):null;
 let prev=null;
 for(const [x,y,z,h,bank,sign,t] of data.shadow){
  const n=verts.length/3;
  for(const l of [-7.26,-3.5,0,3.5,7.26]){
   verts.push(x-l*Math.cos(h),y-l*Math.tan(bank)+.087,z-l*Math.sin(h));
   alpha.push(projected?projected(verts[verts.length-3],verts[verts.length-2],verts[verts.length-1]):t*Math.max(0,(l*sign/7.3+.62)*.6));
  }
  if(prev!==null&&z-prev<6)for(let j=0;j<4;j++)indices.push(n+j,n+j-5,n+j-4,n+j,n+j-4,n+j+1);
  prev=z;
 }
 const g=new T.BufferGeometry();g.setIndex(indices);g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('weight',new T.Float32BufferAttribute(alpha,1));
 const shade=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,vertexShader:'attribute float weight;varying float a;varying vec2 w;void main(){a=weight;w=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying float a;varying vec2 w;void main(){float s=sin(w.x*.71+w.y*.46)+sin(w.x*.32-w.y*1.6)*.48+sin(w.x*1.7+w.y*.96)*.25;gl_FragColor=vec4(.096,.13,.12,a*smoothstep(-.73,.74,s)*.86);}'});
 if(naturalShade && projected){
  // Keep the projected crown weights. Break up the interior in soft clusters.
  shade.fragmentShader=`
   varying float a;
   varying vec2 w;
   float branchHash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
   }
   float crown(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(branchHash(i),branchHash(i+vec2(1.,0.)),f.x),
               mix(branchHash(i+vec2(0.,1.)),branchHash(i+1.),f.x),f.y);
   }
   void main(){
    float mass=crown(w*.24);
    vec2 twigs=w*.71+vec2(mass,-mass);
    float detail=(crown(twigs)-.5)*(1.-smoothstep(.22,.85,max(fwidth(twigs.x),fwidth(twigs.y))));
    float cover=smoothstep(.12,.85,mass+.28*detail);
    gl_FragColor=vec4(.096,.13,.12,a*(.24+.59*cover));
   }`;
 }
 layer.add(new T.Mesh(g,shade));
// Batch untextured static dressing by material and 120 m tile. Keep instanced vegetation and translucent/car decals separate.
layer.updateMatrixWorld(true);
const bins=new Map();
layer.traverse(o=>{
 if(!o.isMesh||o.isInstancedMesh||o.userData.keepLocalSpace||!o.material?.isMeshLambertMaterial||o.material.map||o.material.vertexColors||o.material.transparent)return;
 const p=o.getWorldPosition(new T.Vector3()),key=o.material.uuid+':'+Math.floor(p.x/110)+':'+Math.floor(p.z/120);
 if(!bins.has(key))bins.set(key,{mat:o.material,meshes:[]});bins.get(key).meshes.push(o);
});
const q=new T.Vector3(),nn=new T.Vector3(),nm=new T.Matrix3(),inverse=layer.matrixWorld.clone().invert();
for(const {mat,meshes} of bins.values()){
 if(meshes.length<3)continue;
 const positions=[],normals=[];
 for(const m of meshes){
  const src=m.geometry.index?m.geometry.toNonIndexed():m.geometry,a=src.getAttribute('position'),b=src.getAttribute('normal'),tx=inverse.clone().multiply(m.matrixWorld);
  nm.getNormalMatrix(tx);
  for(let i=0;i<a.count;i++){q.fromBufferAttribute(a,i).applyMatrix4(tx);nn.fromBufferAttribute(b,i).applyMatrix3(nm).normalize();positions.push(...q);normals.push(...nn);}
  if(src!==m.geometry)src.dispose();m.removeFromParent();
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.computeBoundingSphere();
 layer.add(new T.Mesh(geo,mat));
}
 // Flock stays above the river basin, following a wide open arc rather than spawning at the road.
 const origin=data.lookout[2]?.p;
 const flock=origin?new T.InstancedMesh(new T.PlaneGeometry(2.25,.37,4,1).rotateX(-Math.PI/2),wind(mat('#42423c',{side:T.DoubleSide}),'#ifdef USE_INSTANCING\nfloat phase=instanceMatrix[3].x*.3; transformed.y+=abs(position.x)*.36*sin(alpineTime*5.7+phase); transformed.z+=abs(position.x)*.39;\n#endif'),7):null;
 if(flock){flock.frustumCulled=false;flock.name='Alpine valley swifts';layer.add(flock);}
 return (t,z)=>{
  time.value=t;
  for(const [mesh,mid,radius] of smallBins)mesh.visible=Math.abs(mid-z)<radius;
  for(const [a,p,heading,phase,step] of peopleActors){const b=Math.sin(t*.95+phase);a.position.set(p.x+step*b,p.y+Math.abs(b)*.022,p.z+step*.72*Math.sin(t*.95+phase+.35));a.rotation.y=heading+.21*Math.sin(t*.66+phase);}
  for(const [i,f] of flags.entries())f.rotation.y=-.35+.25*Math.sin(t*1.46+i*1.7);
  if(flock){flock.visible=z>560&&z<1550;const w=.31+t*.061;for(let i=0;i<flock.count;i++){const k=i/2+(i%2)*.72,u=w-k*.023+jitter(i)*.008;transform.position.set(origin[0]-140-Math.sin(u)*146-k*2,origin[1]+38+8*Math.sin(u+i*.75),origin[2]+152+Math.cos(u)*118+k*4);transform.rotation.set(.06*Math.sin(t*.6+i),u+.53,.10*Math.cos(t*.82+i));transform.scale.setScalar(.68+jitter(i)*.4);transform.updateMatrix();flock.setMatrixAt(i,transform.matrix);}flock.instanceMatrix.needsUpdate=true;}
 };
 function jitter(i){return rng(i+771);}
}
