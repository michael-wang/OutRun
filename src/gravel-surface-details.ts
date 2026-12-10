import * as THREE from 'three';

export function stoneGeometry(){
 // Shared chiseled pebble: buried skirt, uneven shoulder and off-centre crown.
 const outline=[[-.95,-.25],[-.58,-.84],[.39,-.91],[.96,-.18],[.69,.73],[-.41,.92]];
 const verts=[...outline.map(([x,z])=>[x,-.30,z]),
  ...outline.map(([x,z],i)=>[x*.78+.08,.19+[.12,.27,.44,.09,.33,.21][i],z*.70-.09]),[.07,.89,.06]];
 const positions:number[]=[],colors:number[]=[];
 const triangle=(a:number,b:number,c:number)=>{
  for(const i of [a,b,c]){positions.push(...verts[i]);const shade=i<6?.48:i===12?1.08:.92;colors.push(shade,shade,shade);}
 };
 for(let a=0;a<6;a++){
  const b=(a+1)%6;
  triangle(a,a+6,b);triangle(b,a+6,b+6);triangle(a+6,12,b+6);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 g.computeVertexNormals();return g;
}

export const farmBasinEdgeGLSL=`float farmPuddleEdge(vec2 p,vec2 center,vec2 radii,float k,vec3 profile,float phase){
 float u=(p.x-center.x)/radii.x,t=clamp(u,-1.,1.);
 float v=((p.y-center.y-(p.x-center.x)*k)/radii.y-profile.z*.52*sin(t*3.1416))/(1.+profile.y*t+profile.z*(.5-t*t));
 float e=pow(abs(u),profile.x)+abs(v)+.045*sin(u*11.8+v*4.1+phase)*min(1.,length(vec2(u,v))*2.)+.024*sin(u*29.3-v*6.7);
 return e;
}`;
