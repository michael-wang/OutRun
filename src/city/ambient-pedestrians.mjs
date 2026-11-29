import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {openMouth,roadsideEdge} from './junctions.mjs';

// Light, intentionally irregular groups for otherwise quiet sidewalks; leave
// waterfront bridge stretches and the finish plaza to their own populations.
const walks=[
 [55,208,-1],[92,216,1],[346,635,1],[411,705,-1],[764,1040,-1],[785,1048,1],
 [1220,1367,-1],[1288,1548,1],[1565,1840,-1],[1720,2070,1],[1885,2145,-1],
 [2240,2515,-1],[2325,2580,1],[2810,3125,1],[2910,3280,-1],[3330,3590,1],
 [3385,3670,-1],[3950,4145,1],[3875,4100,-1],
 [5755,6045,-1],[6065,6345,-1],[6230,6502,1],
 [6580,6810,-1],[6600,6855,1],[6875,6980,1]
];
const spacing=[49,73,32,83,57,39];
export const CITY_AMBIENT_PEDESTRIAN_LIMIT=14;
const nearAhead=175,nearBehind=32;
const colors=[0xd9c0b5,0xa4c8d1,0xdbc6a5,0xacc4ac,0xcaa9b6,0xd6cfd0];
export function cityAmbientPedestrians(){
 const placements=[];
 for(const [index,[from,to,side]] of walks.entries()){
  for(let n=0,at=from;at<=to;at+=spacing[(n+index)%spacing.length],n++){
   if([-5,0,5].some(d=>openMouth(at+d,side)))continue;
   placements.push({at,side,across:1.06+(n+index)%4*.37,style:(n+index)%colors.length,
    phase:index*1.73+n*2.61,walking:(n+index)%3!==0});
   if((n+index)%5===2&&at+3<to&&!openMouth(at+3,side))
    placements.push({at:at+3,side,across:2.69,style:(n+index+2)%colors.length,phase:n+index*.3,walking:false});
  }
 }
 return placements.sort((a,b)=>a.at-b.at);
}

function figure(walking){
 const ball=new T.SphereGeometry(1,7,5),body=new T.CapsuleGeometry(1,.45,2,6);
 const shapes=[];
 const a=new T.Vector3(),b=new T.Vector3(),centre=new T.Vector3(),up=new T.Vector3(0,1,0),axis=new T.Vector3();
 const q=new T.Quaternion(),scale=new T.Vector3(),matrix=new T.Matrix4(),c=new T.Color();
 const add=(source,x,y,z,w,h,d,tint,rotation=new T.Quaternion())=>{
  const g=source.clone().deleteAttribute('uv');
  g.applyMatrix4(matrix.compose(centre.set(x,y,z),rotation,scale.set(w,h,d)));
  const rgb=new Float32Array(g.getAttribute('position').count*3);
  c.setHex(tint);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));shapes.push(g);
 };
 const joint=(from,to,w,d,tint)=>{
  a.fromArray(from);b.fromArray(to);axis.subVectors(b,a);const len=axis.length();
  q.setFromUnitVectors(up,axis.normalize());a.lerp(b,.5);
  add(body,a.x,a.y,a.z,w,(len+w*.65)/2.45,d,tint,q);
 };
 add(body,0,1.10,0,.23,.24,.133,0xf4efe8);
 add(ball,0,.88,0,.196,.13,.122,0x555961);
 add(ball,0,1.55,.012,.104,.132,.101,0xd8a07c);
 add(ball,0,1.605,-.035,.109,.094,.103,0x40352e);
 for(const side of [-1,1]){
  const step=walking?side*.23:side*.025;
  joint([side*.09,.91,0],[side*.101,.48,step*.47],.079,.070,0x505a66);
  joint([side*.101,.49,step*.47],[side*.121,.11,step],.065,.063,0x505a66);
  add(ball,side*.121,.077,step+.054,.073,.071,.122,0x33363d);
  joint([side*.193,1.27,0],[side*.237,.89,-step*.70],.063,.060,0xf4efe8);
  add(ball,side*.241,.866,-step*.70,.051,.069,.050,0xd8a07c);
 }
 const merged=mergeGeometries(shapes);
 for(const shape of shapes)shape.dispose();
 ball.dispose();body.dispose();
 return merged;
}

export function addCityAmbientPedestrians({scene,physicalPos,grade,pose}){
 const placements=cityAmbientPedestrians(),material=new T.MeshLambertMaterial({vertexColors:true});
 const batches=[false,true].map(walking=>{
  const batch=new T.InstancedMesh(figure(walking),material,CITY_AMBIENT_PEDESTRIAN_LIMIT);
  batch.name=walking?'city-sidewalk-walkers':'city-sidewalk-neighbors';
  batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(batch);
  return batch;
 });
 const model=new T.Object3D(),tint=new T.Color();
 function update(playerAt,time){
  let low=0,high=placements.length;
  while(low<high){const mid=(low+high)>>1;if(placements[mid].at<playerAt-nearBehind)low=mid+1;else high=mid;}
  for(const batch of batches)batch.count=0;
  let active=0;
  for(let i=low;i<placements.length&&active<CITY_AMBIENT_PEDESTRIAN_LIMIT;i++){
   const p=placements[i];if(p.at>playerAt+nearAhead)break;
   const swing=time*.23+p.phase;
   const at=p.at+(p.walking?4*Math.sin(swing):0),direction=Math.cos(swing);
   const striding=p.walking?Math.abs(direction)*.022*Math.abs(Math.sin(time*5.2+p.phase)):0;
   model.position.fromArray(physicalPos(at,p.side*(roadsideEdge(at,p.side)+p.across),grade(at)+.24+striding));
   const turn=Math.max(0,Math.min(1,(.18-direction)/.36));
   model.rotation.set(0,pose(at)[2]+(p.walking?Math.PI*turn:p.side*Math.PI*.44+p.phase%1),0);
   model.scale.setScalar(.93+(i%5)*.052);model.updateMatrix();
   const batch=batches[Number(p.walking)],count=batch.count++;
   batch.setMatrixAt(count,model.matrix);batch.setColorAt(count,tint.setHex(colors[p.style]));active++;
  }
  for(const batch of batches)if(batch.count){batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;}
 }
 return update;
}
