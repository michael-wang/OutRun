import * as THREE from 'three';
import {gravelRutAt} from './coast-gravel-rut';
import {coastPuddleAt} from './coast-farm-puddles';
import type {RoadMeshData} from './road-chunk';
import {coastSurfaceAt,COAST_GRAVEL_EDGE_REACH,COAST_ROAD_SURFACES,type CoastRoadSurface} from './coast-surface-profile';

const tones=['#a6a69b','#8b8b81','#747f86','#77756d','#ab9480'].map(v=>new THREE.Color(v));
function stoneGeometry(){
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

export type PreparedGravelBand={
 from:number;to:number;exposedWet:number;matrices:Float32Array;colors:Float32Array;
 sphere:[number,number,number,number];
};

/** Decorative only: project onto the *rendered asphalt triangles*, not a second
 * track sampler. The instances never become part of the tire/traffic raycast. */
export class CoastGravelStones {
 // Asphalt ribbons are packed into one draw. Its existing range metadata keeps
 // the left shoulder, right shoulder and main carriageway disjoint.
 buildRoad({positions,uvs,indices,rayRanges}:Pick<RoadMeshData,'positions'|'uvs'|'indices'|'rayRanges'>,
  sections:readonly CoastRoadSurface[]=COAST_ROAD_SURFACES){
  const batches:THREE.InstancedMesh[]=[];
  for(const range of rayRanges??[]){
   const first=indices[range.offset],stride=indices[range.offset+2]-first;
   if(stride<2)continue;
   const end=first+stride*(range.count/(6*(stride-1))+1);
   if(uvs[first*2]>=0||uvs[(first+stride-1)*2]<=0)continue;
   const batchIntervals=16;
   // Overlap one vertex row, not a quad, so instance ownership never doubles.
   for(let begin=first;begin+stride<end;begin+=batchIntervals*stride){
    const finish=Math.min(end,begin+(batchIntervals+1)*stride);
    const stones=this.build(positions.subarray(begin*3,finish*3),uvs.subarray(begin*2,finish*2),sections,stride);
    if(stones)batches.push(stones);
   }
  }
  return batches;
 }
 /** No WebGL calls: the road Worker transfers the deterministic instance buffers. */
 prepareRoad(road:Parameters<CoastGravelStones['buildRoad']>[0],sections:readonly CoastRoadSurface[]=COAST_ROAD_SURFACES):PreparedGravelBand[]{
  return this.buildRoad(road,sections).map(mesh=>{
   const sphere=mesh.boundingSphere!, {from,to}=mesh.userData.gravelBand;
   const band:PreparedGravelBand={from,to,exposedWet:mesh.userData.exposedWet,
    matrices:mesh.instanceMatrix.array as Float32Array,colors:mesh.instanceColor!.array as Float32Array,
    sphere:[sphere.center.x,sphere.center.y,sphere.center.z,sphere.radius]};
   mesh.dispose();return band;
  });
 }
 attachBand(band:PreparedGravelBand){
  const mesh=new THREE.InstancedMesh(this.shape,this.material,band.matrices.length/16);
  mesh.name='coast-gravel-pebbles';mesh.userData.gravelBand={from:band.from,to:band.to};
  mesh.userData.exposedWet=band.exposedWet;
  mesh.instanceMatrix=new THREE.InstancedBufferAttribute(band.matrices,16);
  mesh.instanceColor=new THREE.InstancedBufferAttribute(band.colors,3);
  const [x,y,z,r]=band.sphere;
  mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(x,y,z),r);
  return mesh;
 }
 private readonly shape=stoneGeometry();
 private readonly material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.97});
 build(positions:Float32Array,uv:Float32Array,sections:readonly CoastRoadSurface[]=COAST_ROAD_SURFACES,stride=2){
  if(uv.length<stride*4||positions.length!==uv.length*1.5||uv[0]>=0||uv[(stride-1)*2]<=0)return;
  const first=4*uv[1],last=4*uv[uv.length-1];
  if(!sections.some(s=>s.material==='gravel'&&s.start<last+COAST_GRAVEL_EDGE_REACH&&s.end>first-COAST_GRAVEL_EDGE_REACH))return;
  const stones:{x:number;y:number;z:number;r:number;h:number;yaw:number;shape:number;tone:number;tint:number}[]=[];
  const at=(row:number,i:number)=>positions[row*3+i];
  const step=.48;
  let exposedWet=0;
  // Fixed station lattice with jitter; chunk length and build order cannot change
  // the seed of a pebble. Each transition thins naturally into asphalt.
  for(let row=0;row+stride<uv.length/2;row+=stride){
   const from=4*uv[2*row+1],to=4*uv[2*(row+stride)+1],edge=(row+stride-1)*2,width=4*(uv[edge]-uv[2*row]);
   for(let j=Math.floor(from/step);j*step<to;j++){
    for(let k=0;k<Math.floor(width/step);k++){
     let seed=(Math.imul(j,374761393)+Math.imul(k,668265263))|0;
     seed=Math.imul(seed^(seed>>>13),1274126177);
     const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
     const d=j*step+(.22+.64*rnd())*step;
     if(d<from||d>=to)continue;
     const u=(k+.22+.62*rnd())*step/width,v=(d-from)/(to-from);
     const lateral=4*uv[row*2]+u*width;
     const gravel=coastSurfaceAt(d,sections,lateral).gravel;
     if(gravel<=0||u<.012||u>.988)continue;
     const wet=coastPuddleAt(d,lateral);
     const rut=gravelRutAt(d,lateral);
     const cluster=.55+.24*Math.sin(d*.24+lateral*.83)+.13*Math.sin(d*.79-lateral*1.43);
     if(rnd()>gravel*(cluster*(1-.72*rut.track)+.23*rut.lip)*(1-.72*wet))continue;
     // Use the same diagonal as prepareRoadChunk/append: [a,b,c], [b,d,c].
     const across=u*(stride-1),column=Math.min(stride-2,Math.floor(across)),q=across-column,a=row+column;
     const coordinate=(i:number)=>q+v<=1
      ?at(a,i)*(1-q-v)+at(a+1,i)*q+at(a+stride,i)*v
      :at(a+1,i)*(1-v)+at(a+stride,i)*(1-q)+at(a+stride+1,i)*(q+v-1);
     const size=rnd(),r=size<.67?.032+rnd()*.036:size<.95?.063+rnd()*.046:.102+rnd()*.035;
     if(wet>.55&&r<.055)continue; // The small grains are under water.
     if(wet>.55)exposedWet++;
     stones.push({x:coordinate(0),y:coordinate(1)-.003-wet*.012,z:coordinate(2),r,h:r*(.39+.40*rnd()),
      yaw:rnd()*Math.PI*2,shape:.68+.48*rnd(),tone:Math.floor(rnd()*tones.length),tint:(.76+.29*rnd())*(1-wet*.27)});
    }
   }
  }
  if(!stones.length)return;
  const mesh=new THREE.InstancedMesh(this.shape,this.material,stones.length);
  mesh.name='coast-gravel-pebbles';
  mesh.userData.gravelBand={from:first,to:last};
  mesh.userData.exposedWet=exposedWet;
  const pose=new THREE.Object3D(),color=new THREE.Color();
  stones.forEach((s,i)=>{
   pose.position.set(s.x,s.y,s.z);pose.rotation.set(.04,s.yaw,.045);
   pose.scale.set(s.r,s.h,s.r*s.shape);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
   mesh.setColorAt(i,color.copy(tones[s.tone]).multiplyScalar(s.tint));
  });
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true;mesh.computeBoundingSphere();
  return mesh;
 }
 dispose(){this.shape.dispose();this.material.dispose();}
}
