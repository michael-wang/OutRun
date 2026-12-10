// Non-colliding race furniture / roadside civil engineering. Road sampler owns all placement.
export function installD3Details(T, world,{point,sample,stationAtZ,finish,edge},race){
 const root=new T.Group();root.name='Alpine D3 | Roadside details';world.add(root);
 const standard=(color)=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
 const dark=standard('#474d43'),concrete=standard('#8c8a76');
 const paint=[new T.MeshLambertMaterial({color:'#dfd9c7',polygonOffset:true,polygonOffsetFactor:-4}),new T.MeshLambertMaterial({color:'#303639',polygonOffset:true,polygonOffsetFactor:-4})];
 function ribbon(position,ids,mat,label){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));g.setIndex(ids);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,mat);m.name=label;root.add(m);return m;
 }
 function quad(pos,ids,a,b,c,d){
  const i=pos.length/3;pos.push(...a,...b,...c,...d);ids.push(i,i+1,i+2,i,i+2,i+3);
 }
 function stripe(s,name){
  const half=Math.min(sample(s).leftHalf,sample(s).rightHalf),w=2*half/16,buf=[[[],[]],[[],[]]];
  for(let j=0;j<3;j++)for(let i=0;i<16;i++){
   const z=s+j*.29-.46,u=w*i-half;const [p,k]=buf[(i+j)%2];
   quad(p,k,point(z,u,.034),point(z,u+w,.034),point(z+.29,u+w,.034),point(z+.29,u,.034));
  }
  for(const [i,[p,k]] of buf.entries())ribbon(p,k,paint[i],name);
 }
 if(race)stripe(finish,'Finish paint on existing asphalt');
 // Short scuppers at rock cuts, not a continuous ditch on the valley side.
 for(const [a,b] of [[405,443],[523,569],[1360,1391],[1497,1540]]){
  const start=stationAtZ(a),end=stationAtZ(b),floor=[],floorI=[],lip=[],lipI=[];
  for(let s=start;s+2.1<end;s+=2.1){
    const r=sample(s),u=Math.max(r.rightHalf,edge)+.24;
    const inner=(t)=>point(t,u,-.045),deep=(t)=>point(t,u+.25,-.073),outer=(t)=>point(t,u+.48,-.036);
    quad(floor,floorI,inner(s),deep(s),deep(s+2.1),inner(s+2.1));
    quad(floor,floorI,deep(s),outer(s),outer(s+2.1),deep(s+2.1));
    quad(lip,lipI,outer(s),point(s,u+.55,.006),point(s+2.1,u+.55,.006),outer(s+2.1));
  }
  if(floorI.length){ribbon(floor,floorI,dark,'Open drainage in rock cut');ribbon(lip,lipI,concrete,'Drain edge');}
 }
 return root;
}
