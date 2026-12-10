
const noise='float hash21(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);} float fb(vec2 p){return n2(p)*.56+n2(mat2(.8,.6,-.6,.8)*p*2.03)*.29+n2(p*4.12+8.11)*.15;}';
const light=[.32,.82,-.48];
const mist='#abc9dd';
export function alpineLights(T,scene){
 const fog=new T.Fog(mist,440,4010);
 scene.fog=fog;
 scene.traverse(o=>{
  if(o.isDirectionalLight){o.position.set(...light);o.color.set('#fff2da');o.intensity=2.15;}
  if(o.isHemisphereLight){o.color.set('#cce8ff');o.groundColor.set('#6b7355');o.intensity=1.55;}
 });
 const sky=scene.getObjectByName('canyon warm sky');if(!sky)return;
 sky.material.fragmentShader="varying vec3 ray;"+noise+"void main(){"+
  "vec3 d=normalize(ray);float h=max(0.,d.y);vec3 c=mix(vec3(.44,.609,.735),vec3(.062,.285,.52),smoothstep(0.,.65,h));"+
  "vec2 p=d.xz/(h+.19);float cloud=fb(p*2.3+vec2(.4,1.75))*.68+fb(p*4.6-4.)*.32;"+
  "float f=smoothstep(.50,.70,cloud)*smoothstep(.003,.09,h)*(1.-smoothstep(.56,.97,h));"+
  "c=mix(c,mix(vec3(.65,.77,.86),vec3(.98,.975,.925),smoothstep(.55,.76,cloud)),f*.93);"+
  "float sun=max(0.,dot(d,normalize(vec3(.32,.57,-.76))));c+=pow(sun,19.)*vec3(.20,.135,.064);gl_FragColor=vec4(c,1.);"+
  "\n #include <colorspace_fragment>\n }";
}
function material(T,kind,h3=false){
 const shaders={
  land:"float fine=fb(p.xz*.71), belts=fb(p.xz*.034), meadow=fb(p.xz*.009);"+
   "float dry=smoothstep(.34,.77,meadow+.16*belts+.07*sin(.17*p.x+.08*p.z));"+
   "vec3 grass=mix(vec3(.068,.153,.045),vec3(.32,.354,.118),dry);"+
   "grass=mix(grass,vec3(.28,.342,.115),smoothstep(410.,505.,p.y)*.44);"+
   "float close=1.-smoothstep(24.,120.,dep);float blades=n2(vec2(p.x*5.5,p.z*2.9));grass*=.73+.39*belts+.19*fine+(blades-.5)*close*.29;"+
   "float slate=fb(vec2((p.y+.19*p.x-.14*p.z)*.16,p.z*.068));float steep=1.-max(N.y,0.);"+
   "float seam=fb(vec2((p.y+.53*p.x-.18*p.z)*.53,p.z*.083));float bare=smoothstep(.182,.428,steep+.31*(belts-.5)+.21*(slate-.5));"+
   "float weather=fb(vec2(p.x*.016+p.y*.011,p.z*.022));"+
   "vec3 stone=mix(vec3(.105,.127,.127),vec3(.345,.314,.254),weather)*(.58+.47*slate+.16*seam+.16*fine);stone*=1.-.24*smoothstep(.57,.76,seam);"+
   "float scree=(1.-smoothstep(143.,167.,p.y))*(.54+.38*belts);"+
   "float wash=smoothstep(.52,.69,fb(p.xz*.12+vec2(14.,8.)));grass*=1.-wash*.11;vec3 base=mix(mix(grass,stone,bare),vec3(.32,.307,.221)*(.71+.5*fine),scree);"+
   "float sun=max(0.,dot(N,normalize(vec3(.32,.82,-.48))));float shade=.73+.34*sun;"+
   "float cloud=smoothstep(.46,.69,fb(p.xz*.00185+7.));base*=shade*(1.-.21*cloud);",
  road:"float r=fb(p.xz*2.2);float repairs=fb(p.xz*.106);float farFade=1.-smoothstep(30.,160.,length(cameraPosition-p));"+
   "vec3 base=vec3(.101,.111,.119)*(.90+.17*repairs)+(r-.5)*.037*farFade;float x=mod(roadAcross*3.,1.);float rubber=exp(-pow((x-.29)*12.,2.))+exp(-pow((x-.71)*12.,2.));base*=1.-.10*rubber*(.64+.36*repairs);",
  verge:"float chip=fb(p.xz*1.14),discolor=fb(p.xz*.082);vec3 base=mix(vec3(.19,.208,.135),vec3(.36,.324,.245),discolor)*(.79+.45*chip);",
  paint:"float chip=n2(p.xz*7.);vec3 base=vec3(.73,.748,.674)*(.82+.18*chip);",
  river:"vec3 V=normalize(cameraPosition-p);float depth=pow(1.-abs(V.y),2.4);float ripple=fb(vec2(p.x*.115,p.z*.68));"+
   "float current=fb(vec2(p.x*.04,p.z*.21));vec3 base=mix(vec3(.046,.188,.181),vec3(.337,.538,.614),depth*.90);"+
   "base*=.89+.21*current;base+=smoothstep(.63,.84,ripple)*(.035+.075*depth);"
 };
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexShader:(h3&&kind==='road'?'attribute float h3Outer; varying float h3Rim; ':'')+"varying vec3 p;varying vec3 n;varying float dep;varying float roadAcross;void main(){"+(h3&&kind==='road'?'h3Rim=h3Outer;':'')+"roadAcross=uv.x;p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;vec4 v=modelViewMatrix*vec4(position,1.);dep=-v.z;gl_Position=projectionMatrix*v;}",
  fragmentShader:(h3&&kind==='road'?'varying float h3Rim; ':'')+"varying vec3 p;varying vec3 n;varying float dep;varying float roadAcross;"+noise+"void main(){vec3 N=normalize(n);if(N.y<0.)N=-N;"+shaders[kind]+(h3&&kind==='road'?`float grit=fb(p.xz*vec2(.65,1.3));float fray=smoothstep(.62,.99,h3Rim+.10*(grit-.5));float sward=smoothstep(.82,.99,h3Rim)*smoothstep(.46,.68,fb(p.xz*vec2(.51,.15)));base=mix(base,vec3(.19,.16,.115)*(.72+.45*grit),fray*.78);base=mix(base,vec3(.095,.136,.064),sward*.86);`:'')+
   "float f=pow(clamp((dep-440.)/3550.,0.,1.),1.18);vec3 fog=vec3(.408,.585,.707);gl_FragColor=vec4(mix(base,fog,f*.93),1.);\n#include <colorspace_fragment>\n}"
 });
}
// Weld the boundary normals between B4's three face groups (one elevation surface, split by material in B4).
function commonNormals(T,parts){
 const table=new Map(), k=(x,z)=>Math.round(x)+','+Math.round(z);
 for(const p of parts){
  const a=p.geometry.getAttribute('position'),ix=p.geometry.index.array;
  for(let i=0;i<ix.length;i+=3){
   const q=ix[i],r=ix[i+1],s=ix[i+2],ax=a.getX(r)-a.getX(q),ay=a.getY(r)-a.getY(q),az=a.getZ(r)-a.getZ(q),bx=a.getX(s)-a.getX(q),by=a.getY(s)-a.getY(q),bz=a.getZ(s)-a.getZ(q);
   const cross=[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];if(cross[1]<0)cross.forEach((v,j)=>cross[j]=-v);
   for(const idx of [q,r,s]){const tag=k(a.getX(idx),a.getZ(idx));let n=table.get(tag);if(!n)table.set(tag,n=[0,0,0]);n[0]+=cross[0];n[1]+=cross[1];n[2]+=cross[2];}
  }
 }
 for(const p of parts){
  const a=p.geometry.getAttribute('position'),nv=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++){const n=table.get(k(a.getX(i),a.getZ(i)))??[0,1,0],s=Math.hypot(...n)||1;for(let j=0;j<3;j++)nv[3*i+j]=n[j]/s;}
  p.geometry.setAttribute('normal',new T.BufferAttribute(nv,3));
 }
}
function clusterGeometry(T,shapes){
 const vertices=[],tones=[];
 for(const {geometry:g,transform:m,tonal} of shapes){
  const g1=g.index?g.toNonIndexed():g,position=g1.getAttribute('position'),v=new T.Vector3();
  for(let i=0;i<position.count;i++){v.fromBufferAttribute(position,i).applyMatrix4(m);vertices.push(v.x,v.y,v.z);const c=typeof tonal==='function'?tonal(v,i):tonal;tones.push(c,c,c);}
  if(g1!==g)g1.dispose();g.dispose();
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(tones,3));g.computeVertexNormals();return g;
}
export function composeAlpine(T,world,props,h3=false){
 const meshes=Object.fromEntries(world.children[0].children.map(o=>[o.name,o]));
 const land=[meshes.Terrain];
 for(const p of land)p.geometry.computeVertexNormals();
 const mats=Object.fromEntries(['land','road','verge','paint','river'].map(k=>[k,material(T,k,h3)]));
 for(const p of land)p.material=mats.land;
 for(const [name,k] of Object.entries({Pavement:'road',Shoulders:'verge',Markings:'paint',R_Continuous_River:'river'})){
  const p=meshes[name];p.geometry.computeVertexNormals();p.material=mats[k];if(name==='Pavement'){const a=p.geometry.getAttribute('position'),uv=[];for(let i=0;i<a.count;i++){uv.push(i%2,0);}p.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));}
 }
 const tr=(x,y,z,a,b,c,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(a,b,c));
 const part=(geometry,transform,tonal=1)=>({geometry,transform,tonal});
 const lam=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const plain=new T.MeshLambertMaterial();
 const stoneA=new T.IcosahedronGeometry(1,1), rock=clusterGeometry(T,[part(stoneA,tr(0,.09,0,1,.39,.77,0,.5,.1),v=>.65+.35*Math.min(1,Math.abs(v.x*.5+v.z*.9+v.y*.4)))]);
 const pine=clusterGeometry(T,[
  part(new T.CylinderGeometry(.084,.135,4.3,5),tr(0,2.1,0,1,1,1),.34),
  ...[0,1,2,3,4].map(i=>part(new T.ConeGeometry(1,1,8),tr(.29*Math.sin(i*2.8),2.03+i*.72,.20*Math.cos(i*2.8),1.86-i*.273,2.53-i*.14,1.48-i*.21,i*.052,i*.86),v=>.57+.34*Math.min(1,.05+v.y*.16)))
 ]);
 const scrub=clusterGeometry(T,[0,1,2,3].map(i=>part(new T.IcosahedronGeometry(.64,0),tr(Math.cos(i*1.81)*.51,.28+(.07*(i%2)),Math.sin(i*1.81)*.51,1.32,.55,1,0,i),.62+.095*i)));
 const tuftPos=[],tuftCol=[];
 for(let i=0;i<11;i++){
  const t=i*2.3999,l=.15+(i%3)*.14,x=Math.cos(t)*l,z=Math.sin(t)*l,h=.25+.27*Math.sin(i*1.343)**2,w=.016+(i%3)*.010;
  tuftPos.push(x-w,.0,z,x+w,.0,z+.013,x*1.84,h,z*1.64);tuftCol.push(.38,.38,.38,.50,.50,.50,1,1,1);
 }
 const tuft=new T.BufferGeometry();tuft.setAttribute('position',new T.Float32BufferAttribute(tuftPos,3));tuft.setAttribute('color',new T.Float32BufferAttribute(tuftCol,3));tuft.computeVertexNormals();

 const flower=clusterGeometry(T,[
  part(tuft.clone(),tr(0,0,0,1,1,1),.47),
  ...[0,1,2,3,4,5].map(i=>part(new T.IcosahedronGeometry(.06,0),tr(Math.cos(i*2.4)*.32,.30+(i%3)*.073,Math.sin(i*2.4)*.32,1,.48,1),.89))
 ]);
 const beamShape=new T.Shape();[[-.47,-.50],[-.11,-.33],[.10,-.45],[.51,-.27],[.51,.27],[.11,.45],[-.11,.34],[-.47,.50]].forEach(([x,y],i)=>i?beamShape.lineTo(x,y):beamShape.moveTo(x,y));beamShape.closePath();
 const beam=new T.ExtrudeGeometry(beamShape,{depth:1,bevelEnabled:false,steps:1});beam.translate(0,0,-.5);beam.computeVertexNormals();
 const marker=clusterGeometry(T,[
  part(new T.BoxGeometry(.12,1.07,.10),tr(0,.51,0,1,1,1),.92),
  part(new T.BoxGeometry(.123,.24,.106),tr(0,.86,0,1,1,1),.085),
  part(new T.BoxGeometry(.078,.098,.108),tr(0,.9,0,1,1,1),.99)
 ]);
 const box=new T.BoxGeometry(1,1,1);box.translate(0,.25,0);
 const definitions={
  pine:[pine,lam,['#2d4b38','#527653','#355c48']],
  rock:[rock,lam,['#a8a898','#6a786e','#9f8d76']],
  tuft:[tuft,lam,['#9dac4f','#c7bf64','#6e983d']],
  scrub:[scrub,lam,['#717e36','#657c48','#859854']],
  flower:[flower,lam,['#dab84e','#ddd196','#be9f41']],
  rail:[beam,plain,['#adb7b9','#c4cbce','#adb7b9']],
  post:[box,plain,['#717e7b','#717e7b','#717e7b']],
  marker:[marker,lam,['#fff3d5','#fff3d5','#fff3d5']]
 };
 for(const [kind,array] of Object.entries(props)){

  if(kind==='warning'){
   const textures=new Map();
   for(const [x,y,z,yaw,direction,advance] of array){
    const key=direction+':'+advance;
    if(!textures.has(key)){
     const c=document.createElement('canvas');c.width=c.height=128;
     const ctx=c.getContext('2d');ctx.fillStyle='#98292c';ctx.fillRect(0,0,128,128);ctx.fillStyle='#ffefce';ctx.fillRect(6,6,116,116);
     ctx.save();ctx.translate(64,64);ctx.scale(direction,1);ctx.translate(-64,-64);
     ctx.strokeStyle='#98292c';ctx.lineWidth=18;ctx.lineJoin='round';ctx.lineCap='square';ctx.beginPath();if(advance===2){ctx.lineWidth=13;ctx.moveTo(42,78);ctx.lineTo(80,62);ctx.lineTo(47,32);ctx.lineTo(77,22);ctx.stroke();ctx.beginPath();ctx.moveTo(62,17);ctx.lineTo(78,21);ctx.lineTo(72,36);ctx.stroke();}else{ctx.moveTo(48,31);ctx.lineTo(85,64);ctx.lineTo(48,97);ctx.stroke();}ctx.restore();
     if(advance){ctx.fillStyle='#843234';ctx.fillRect(5,96,118,26);ctx.fillStyle='#fff9e8';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText('SLOW',64,116);}
     const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;textures.set(key,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    }
    const tall=advance?2.37:1.5;const pole=new T.Mesh(new T.CylinderGeometry(.045,.055,tall,7),new T.MeshLambertMaterial({color:'#777d79'}));pole.name="Alpine curve warning";pole.position.set(x,y+tall*.47,z);world.add(pole);
    const size=advance?2.13:1.15,face=new T.Mesh(new T.PlaneGeometry(size,size*.83),textures.get(key));
    face.name="Alpine curve warning";face.position.set(x,y+(advance?2.24:1.52),z);face.rotation.y=yaw+Math.PI;world.add(face);
   }
   continue;
  }

  if(kind==='earthwork'){
   const v=[],ix=[];
   for(let i=0;i<array.length;i++){
    const [sign,...positions]=array[i];v.push(...positions);
    if(i&&array[i-1][0]===sign)for(let q=0;q<3;q++){
     const j=i*4+q;ix.push(j-4,j,j-3,j-3,j,j+1);
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();
   const piece=new T.Mesh(g,mats.land);piece.name='Graded shoulder and embankment';world.add(piece);continue;
  }
  if(kind==='shade'){
   const v=[],ix=[],op=[];
   array.forEach((row,i)=>{
    v.push(...row);op.push(0,0,0,0,.235,0,0,0,0);
    for(const q of [0,1,3,4]){const j=i*9+q;ix.push(j,j+3,j+1,j+1,j+3,j+4);}
   });
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('alpha',new T.Float32BufferAttribute(op,1));g.setIndex(ix);
   const shadow=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:'attribute float alpha;varying float A;void main(){vec4 v=modelViewMatrix*vec4(position,1.);A=alpha*(1.-smoothstep(75.,415.,-v.z));gl_Position=projectionMatrix*v;}',fragmentShader:'varying float A;void main(){gl_FragColor=vec4(.074,.10,.08,A);}'});
   const m=new T.Mesh(g,shadow);m.name='Soft contact shadows';world.add(m);continue;
  }
  const [geometry,mat,palette]=definitions[kind];
  const tiles=new Map();
  for(const q of array){const key=Math.floor(q[0]/260)+','+Math.floor(q[2]/200);if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(q);}
  for(const tile of tiles.values()){
   const m=new T.InstancedMesh(geometry,mat,tile.length);m.name='Alpine '+kind;
   tile.forEach(([x,y,z,a,b,c,r,t],i)=>{
    m.setMatrixAt(i,tr(x,y,z,a,b,c,kind==='rail'?-t:0,r,0));
    m.setColorAt(i,new T.Color(palette[Math.min(2,Math.floor((kind==='rail'?.45:t)*3))]));
   });m.computeBoundingSphere();world.add(m);
  }
 }
}
