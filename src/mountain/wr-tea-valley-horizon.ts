import * as T from 'three';

// World-space landform, not a billboard. The basin is well outboard of the
// Tea hairpin and sits below its asphalt; all accepted route geometry stays native.
export function mountTeaValleyHorizon(world:T.Object3D){
 const group=new T.Group();group.name='Tea ravine | continuous distant watershed';
 const countX=46,countZ=45,x0=-2580,x1=-910,z0=2980,z1=4930;
 const points:number[]=[],colors:number[]=[],indices:number[]=[];
 const lerp=T.MathUtils.lerp, smooth=T.MathUtils.smoothstep;
 const deep=new T.Color(0x546b68),light=new T.Color(0x89977a),far=new T.Color(0x728c93);
 const shade=new T.Color();
 const gauss=(x:number,z:number,cx:number,cz:number,wx:number,wz:number,h:number)=>{
  const u=(x-cx+.34*(z-cz))/wx,v=(z-cz)/wz;return h*Math.exp(-u*u-v*v);
 };
 for(let j=0;j<=countZ;j++)for(let i=0;i<=countX;i++){
  const x=lerp(x0,x1,i/countX),z=lerp(z0,z1,j/countZ);
  const valleyCenter=-1265-.43*(z-z0)+65*Math.sin((z-z0)*.004);
  const r=Math.abs(x-valleyCenter);
  const coarse=gauss(x,z,-1230,3520,255,530,130)+gauss(x,z,-1850,3960,430,700,280)+gauss(x,z,-2290,4460,600,490,325);
  const cut=110*Math.exp(-(r*r)/(153*153));
  const ripple=18*Math.sin(x*.013+z*.004)*Math.sin(z*.010)-12*Math.sin(x*.028-z*.023);
  const edge=smooth(i,0,4)*smooth(countX-i,0,5)*smooth(j,0,6)*smooth(countZ-j,0,6);
  const h=lerp(-68,-12+coarse-cut+ripple,edge);
  points.push(x,h,z);
  shade.copy(deep).lerp(light,smooth(h,45,225)*.62).lerp(far,smooth(z,3570,4910)*.52);
  shade.multiplyScalar(.95+.07*Math.sin(x*.019+z*.011));colors.push(shade.r,shade.g,shade.b);
  if(i===countX||j===countZ)continue;
  const a=j*(countX+1)+i,b=a+countX+1;indices.push(a,b,a+1,a+1,b,b+1);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,fog:true}));
 mesh.name='Tea drainage basin | slopes and distant ridges';group.add(mesh);world.add(group);
}
