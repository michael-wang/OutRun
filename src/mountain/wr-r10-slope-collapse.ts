import * as T from 'three';

/** The lodged rock's contact is unchanged. All collapse motion stays outside
 * the existing legal shoulder and is sourced from surveyed terrain. */
export function mountCedarSlopeCollapse(root:T.Group,seat:(s:number,side:number,extra:number)=>T.Vector3,at:number){
 const host=new T.Group();host.name='R10 Cedar slope collapse';host.visible=false;
 const paths:{points:T.Vector3[]; scale:T.Vector3;delay:number}[]=[];
 for(let i=0;i<8;i++){
  const heavy=i<5, distance=10.7+(i%5)*1.58, toe=3.25+(i%3)*.32;
  const direction=(i%2===0?1:-1)*(1+i%3*.86);
  const size=heavy?1.26+(i%3)*.24:.42+(i%3)*.11;
  const points:T.Vector3[]=[];
  try{
   for(let j=0;j<=10;j++){
    const t=j/10,offset=T.MathUtils.lerp(distance,toe,t);
    const p=seat(at+(i-3.5)*1.34+direction*t+Math.sin(t*Math.PI)*1.25,-1,offset);
    p.y+=size*(.63+Math.sin(t*Math.PI*2)*.17*Math.sin(t*Math.PI));points.push(p);
   }
  }catch{continue;}
  if(points[0].y-points[10].y<2.2)continue;
  paths.push({points,scale:new T.Vector3(size*1.16,size*.69,size*.84),delay:(i%4)*.20});
 }
 if(!paths.length)return;
 const body=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:0xa58e72,roughness:.97,flatShading:true}),paths.length);
 body.name='R10 detached angular slabs';body.frustumCulled=false;
 const cloudMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute float strength; varying vec2 st; varying float a;
  void main(){st=uv;a=strength;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st; varying float a;
  void main(){vec2 q=(st-.5)*2.;float rim=dot(q,q);float n=sin(q.x*12.+q.y*5.)*sin(q.y*9.-q.x*8.);float dust=(1.-smoothstep(.10,1.,rim+.12*n))*a;if(dust<.007)discard;gl_FragColor=vec4(.46,.392,.297,dust);}`
 });
 const hazeG=new T.PlaneGeometry(1,1),clouds=paths.length*2;
 const strength=new T.InstancedBufferAttribute(new Float32Array(clouds),1);hazeG.setAttribute('strength',strength);
 const haze=new T.InstancedMesh(hazeG,cloudMat,clouds);haze.name='R10 slope-side dust pulses';haze.frustumCulled=false;
 host.add(body,haze);root.add(host);
 const pose=new T.Object3D();let born=Infinity,prev=-Infinity;
 return (s:number,time:number,reduced:boolean)=>{
  if(time<prev||s<at-180)born=Infinity;
  prev=time;if(s>=at-103&&s<=at+7)born=Math.min(time,born);
  host.visible=s>=at-128&&s<=at+35;
  if(!host.visible)return;
  const age=Math.max(0,time-born);
  paths.forEach(({points,scale,delay},i)=>{
   const t=T.MathUtils.clamp((age-delay)/(1.22+i*.07),0,1),k=T.MathUtils.smoothstep(t,.0,1.)*10,j=Math.min(9,k|0);
   pose.position.lerpVectors(points[j],points[j+1],k-j);
   if(!reduced)pose.position.y+=Math.abs(Math.sin(t*12.6))*.53*Math.sin(t*Math.PI);
   pose.rotation.set((i+.3)*.67+t*4.2,i*.73+t*.88,t*3.1);
   pose.scale.copy(scale);pose.updateMatrix();body.setMatrixAt(i,pose.matrix);
   for(let p=0;p<2;p++){
    const da=T.MathUtils.clamp((age-delay-.31-p*.28)/2.28,0,1),base=points[p?9:5];
    const mass=(1-da)*T.MathUtils.smoothstep(da,0,.14)*(reduced?.34:.63);
    strength.setX(i*2+p,mass);
    pose.position.copy(base);
    pose.position.y+=1.2+da*(reduced?.92:2.65);
    pose.rotation.set(0,i*.97+p*1.65,0);
    const span=2.9+da*5.5;pose.scale.set(span,span*.87,1);pose.updateMatrix();
    haze.setMatrixAt(i*2+p,pose.matrix);
   }
  });
  body.instanceMatrix.needsUpdate=true;haze.instanceMatrix.needsUpdate=true;strength.needsUpdate=true;
 };
}
