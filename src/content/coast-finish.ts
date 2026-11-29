import {coastFinishCrowd} from '../coast-finish-crowd';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {SceneAnnotation} from '../streamed-scene';
import type {createTrack} from '../track';

/** The race timing station is the centre of both the paint and the gantry. */
export function coastFinish(distance:number,sample:ReturnType<typeof createTrack>['sample'],half:number):SceneAnnotation{
 const paint=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
 const structure=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.77});
 const sign=document.createElement('canvas');sign.width=768;sign.height=100;
 const ctx=sign.getContext('2d')!;
 const panel=ctx.createLinearGradient(0,0,0,100);
 panel.addColorStop(0,'#223f47');panel.addColorStop(1,'#111f2c');
 ctx.fillStyle=panel;ctx.fillRect(0,0,768,100);
 ctx.fillStyle='#e8a863';ctx.fillRect(99,4,570,3);ctx.fillRect(99,93,570,3);
 ctx.fillStyle='#fff2d4';ctx.font='900 64px sans-serif';ctx.textAlign='center';
 ctx.fillText('FINISH',384,61);
 ctx.font='700 14px sans-serif';ctx.fillStyle='#d2d7ce';ctx.fillText('C O A S T    H I G H W A Y',384,84);
 ctx.fillStyle='#fff2d4';
 for(let row=0;row<4;row++)for(let col=0;col<4;col++)if((row+col)%2===0){
  ctx.fillRect(12+col*19,12+row*19,19,19);ctx.fillRect(680+col*19,12+row*19,19,19);
 }
 const texture=new THREE.CanvasTexture(sign);texture.colorSpace=THREE.SRGBColorSpace;
 const banner=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide});
 return {distance,create:()=>{
  const frame=sample(distance),width=half*2,cell=width/20;
  const positions:number[]=[],colors:number[]=[];
  for(let row=0;row<3;row++)for(let col=0;col<20;col++){
   const shade=(row+col)%2===0?.94:.025;
   for(const [dx,dz] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const p=sample(distance+(row+dz-1.5)*cell);
    const vertex=p.position.clone().addScaledVector(p.right,-half+(col+dx)*cell);
    positions.push(vertex.x,vertex.y+.055,vertex.z);colors.push(shade,shade,shade);
   }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const line=new THREE.Mesh(g,paint);line.name='coast-finish-line';
  const parts:THREE.BufferGeometry[]=[];
  const tube=(x:number,y:number,z:number,w:number,h:number,depth:number,hex:number,roll=0)=>{
   const piece=new THREE.BoxGeometry(w,h,depth).rotateZ(roll).translate(x,y,z);
   const rgb=new THREE.Color(hex),count=piece.getAttribute('position').count;
   const data=new Float32Array(count*3);
   for(let i=0;i<count;i++)rgb.toArray(data,i*3);
   piece.setAttribute('color',new THREE.BufferAttribute(data,3));parts.push(piece);
  };
  const postX=half+4;
  for(const side of [-1,1]){
   const x=side*postX;
   tube(x,.07,0,1.05,1.7,1.05,0x8f8877);
   tube(x,4,0,.38,8,.39,0x4a6970);
   tube(x,4,.68,.24,8,.24,0x3b575e);
   for(const y of [1.18,3.8,6.38,8.08])tube(x,y,.34,.30,.15,.92,0x709294);
   tube(x,1.19,-.208,.26,.20,.035,0xe8a863);
   tube(x,7.16,-.208,.26,.20,.035,0xe8a863);
   tube(x-side*.54,7.55,.28,.20,1.59,.19,0x55727a,side*-.94);
  }
  tube(0,8,-.24,width+8.53,2.55,.40,0x324852);
  tube(0,9.29,-.10,width+8.66,.17,.64,0x6b8b91);
  tube(0,6.71,-.10,width+8.66,.17,.64,0x59757d);
  const gantry=new THREE.Mesh(mergeGeometries(parts)!,structure);
  for(const piece of parts)piece.dispose();
  gantry.name='coast-finish-supports';gantry.position.copy(frame.position);gantry.rotation.y=Math.PI-frame.roadHeading;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(width+8.5,2.51),banner);
  board.name='coast-finish-gantry';
  board.position.copy(frame.position).add(new THREE.Vector3(0,8,.035).applyAxisAngle(new THREE.Vector3(0,1,0),gantry.rotation.y));
  board.rotation.y=gantry.rotation.y;
  return [line,gantry,board];
 }};
}

export function coastFinishSupporters(scene:THREE.Scene,finish:number,sample:ReturnType<typeof createTrack>['sample'],halfAt:(d:number)=>number){
 return coastFinishCrowd(scene,finish,sample,halfAt);
}
