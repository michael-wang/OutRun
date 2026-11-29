import {allowsBeachLeisure} from './coast-folds';
import {kentingStation} from './kenting-installation';
import {beach2} from './beach2-profile';
import {BEACH2_COVE_PARTIES} from './beach2-composition-layout';
import {floatGLSL} from './coast-water-surface';
import * as THREE from 'three';
import {COAST_MARKET_BEACHES,coastBeachX} from './coast-layout';
import {COAST_SEA_LEVEL,COAST_SHORE_OFFSET} from './scenery-cross-section';

export const CRAWL_PARTS_PER_SWIMMER=9;

type BeachSample=(d:number)=>{position:THREE.Vector3;right:THREE.Vector3};

/** Each swim area has one culled draw. Body parts and marker buoys share a
 * low-poly sphere. The whole stroke follows the same breaker as the water. */
export function addCoastSwimmers(scene:THREE.Scene,sample:BeachSample,
 uniforms:Record<string,THREE.IUniform>){
 const material=new THREE.ShaderMaterial({
  uniforms,vertexShader:`
   ${floatGLSL}
   attribute vec3 lane;
   attribute float piece;
   varying vec3 tint;
   // These are joint endpoints, not separate spinning capsules. Every limb
   // starts at its preceding joint and rolls with the same body.
   vec3 segment(vec3 a,vec3 b,vec3 unit){
    vec3 axis=normalize(b-a);
    vec3 crossDirection=normalize(cross(axis,vec3(1.0,0.0,0.0)));
    vec3 front=cross(crossDirection,axis);
    return (a+b)*.5+front*unit.x+crossDirection*unit.y+axis*unit.z*length(b-a)*.56;
   }
   void main(){
    vec2 along=lane.xy,across=vec2(-along.y,along.x);
    float lap=uTime*.14+lane.z;
    float stroke=uTime*(3.25+.77*fract(lane.z*.41))+lane.z*1.57;
    vec2 direction=normalize(along*cos(lap)*4.5-across*sin(lap)*1.4);
    vec2 side=vec2(-direction.y,direction.x);
    vec3 origin=instanceMatrix[3].xyz;
    vec3 local=mat3(instanceMatrix)*position;
    if(piece<8.5){
      origin.xz+=along*sin(lap)*4.5+across*cos(lap)*1.4;
      float breathe=pow(max(0.0,sin(stroke*.5+.8)),5.0);
      if(piece==1.0||piece==2.0){
        local+=vec3(.042*breathe,(piece==1.0?.095:.201)+.054*breathe,.59);
      }
      if(piece>=3.0&&piece<=6.0){
        bool upper=piece<=4.0;
        float handSide=mod(piece,2.0)<.5?1.0:-1.0;
        float arm=stroke+(handSide>0.0?3.14159265:0.0);
        float sinArm=sin(arm),cosArm=cos(arm);
        float recovery=max(0.0,-sinArm);
        vec3 shoulder=vec3(handSide*.208,.025,.29);
        vec3 hand=vec3(handSide*(.22+.13*recovery),-.055-.215*sinArm,.24+.60*cosArm);
        vec3 elbow=mix(shoulder,hand,.49)+vec3(handSide*.078,.16*recovery-.10*max(0.0,sinArm),-.032);
        local=segment(upper?shoulder:elbow,upper?elbow:hand,local);
      }
      if(piece>=7.0){
        float leg=piece==7.0?-1.0:1.0;
        float kick=.075*sin(stroke*3.0+(leg>0.0?3.14159265:0.0));
        local=segment(vec3(leg*.103,-.11,-.44),vec3(leg*.14,-.23+kick,-.98),local);
      }
      float roll=.22*sin(stroke);
      local.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*local.xy;
    }
    origin+=floatDelta(origin.xz);
    vec3 p=origin+vec3(0.0,local.y,0.0);
    p.xz+=local.z*direction+local.x*side;
    tint=instanceColor*(.78+.22*normal.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.0);
   }`,
  fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`,
 });
 type Lane={station:number;offshore:number;phase:number;lift:number};
 function addArea(strokes:Lane[],markers:number[],name:string){
  const geometry=new THREE.SphereGeometry(1,8,6);
  const lanes:number[]=[],pieces:number[]=[];
  const count=strokes.length*CRAWL_PARTS_PER_SWIMMER+markers.length,mesh=new THREE.InstancedMesh(geometry,material,count);
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  function part(d:number,offshore:number,phase:number,type:number,height:number,
   width:number,rise:number,length:number,paint:string){
   const frame=sample(d),p=frame.position.clone().addScaledVector(frame.right,coastBeachX(COAST_SHORE_OFFSET,d)-offshore);
   matrix.makeScale(width,rise,length).setPosition(p.x,COAST_SEA_LEVEL+height,p.z);
   mesh.setMatrixAt(pieces.length,matrix);mesh.setColorAt(pieces.length,color.set(paint));
   pieces.push(type);lanes.push(-frame.right.z,frame.right.x,phase);
  }
  for(const [i,{station:d,offshore,phase,lift}] of strokes.entries()){
   const skin=i%2?'#b97953':'#e1ab83',cap=i%2?'#ffd643':'#ee723e';
   const y=.095+lift;
   part(d,offshore,phase,0,y,.25,.13,.57,i%3?'#26959d':'#c94c47');
   part(d,offshore,phase,1,y,.124,.143,.164,skin);
   part(d,offshore,phase,2,y,.143,.086,.171,cap);
   for(let arm=3;arm<=6;arm++)part(d,offshore,phase,arm,y,arm<=4?.072:.054,arm<=4?.069:.054,1,skin);
   for(const leg of [7,8])part(d,offshore,phase,leg,y,.067,.058,1,skin);
  }
  for(const [i,d] of markers.entries())part(d,23,i,9,.24,.46,.52,.46,'#ff823c');
  geometry.setAttribute('lane',new THREE.InstancedBufferAttribute(new Float32Array(lanes),3));
  geometry.setAttribute('piece',new THREE.InstancedBufferAttribute(new Float32Array(pieces),1));
  mesh.computeBoundingSphere();mesh.boundingSphere!.radius+=6;
  mesh.name=name;scene.add(mesh);
 }
 function addMarketLanes(centre:number){
  if(!allowsBeachLeisure(centre))return;
  const strokes=Array.from({length:8},(_,i)=>({station:centre-110+i*13,offshore:8+(i%3)*3,phase:i*2.4,lift:0}));
  const markers=Array.from({length:5},(_,i)=>centre-125+i*32);
  addArea(strokes,markers,'coast-swim-area');
 }
 const [townMarket,kentingMarket]=COAST_MARKET_BEACHES;
 addMarketLanes(townMarket);
 if(!beach2()){addMarketLanes(kentingMarket);return;}
 // The cove belongs to Kenting. Its two animated strokes have no cape marker row.
 const strokes:Lane[]=[];
 for(const party of BEACH2_COVE_PARTIES)for(const [s,offshore,activity] of party){
  if(activity==='stroke')strokes.push({station:kentingStation(s),offshore,phase:1.1+strokes.length*2.4,lift:.075});
 }
 addArea(strokes,[],'cove-crawl-lanes');
}
