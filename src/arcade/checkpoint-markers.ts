import * as T from 'three';

type Frame={position:T.Vector3;heading:number};
type Options={frame:(at:number,side:number)=>Frame;label?:boolean};

/** Shared roadside checkpoint flags. Each road supplies only the placement. */
export function checkpointMarkers(scene:T.Scene,stations:readonly number[],{frame,label=false}:Options){
 const flag=new T.BufferGeometry(),vertices=[0,0,0, 1.45,.48,0, 1.60,3.1,0, 1.60,3.1,0, .46,4.15,0, 0,4.05,0, 0,4.05,0, 0,0,0, 1.60,3.1,0];
 flag.setAttribute('position',new T.Float32BufferAttribute(vertices,3));flag.computeVertexNormals();
 const mastGeometry=new T.CylinderGeometry(.056,.095,6.5,6);
 const mastMaterial=new T.MeshBasicMaterial({color:0xe8d6b1});
 const swatches=[0xed8556,0x467c78].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide}));
 const stripeGeometry=new T.PlaneGeometry(1.22,.21),stripeMaterial=new T.MeshBasicMaterial({color:0xffe6b0,side:T.DoubleSide});
 const signGeometry=label?new T.PlaneGeometry(1.62,.9):null;
 const groups=stations.map((at,index)=>{
  const group=new T.Group();group.name='arcade-checkpoint-'+(index+1);
  let signMaterial:T.MeshBasicMaterial|undefined;
  if(signGeometry){
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=176;
   const ctx=canvas.getContext('2d')!;
   ctx.fillStyle='#223838';ctx.fillRect(0,0,320,176);
   ctx.fillStyle='#f6c374';ctx.fillRect(0,0,12,176);
   ctx.font='bold 33px system-ui';ctx.fillText('CHECKPOINT',27,52);
   ctx.font='bold 86px system-ui';ctx.fillText(String(index+1).padStart(2,'0'),27,142);
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   signMaterial=new T.MeshBasicMaterial({map});
  }
  for(const side of [-1,1]){
   const post=new T.Group(),pose=frame(at,side);
   post.position.copy(pose.position);post.rotation.y=pose.heading;
   const shaft=new T.Mesh(mastGeometry,mastMaterial);shaft.position.y=3.12;post.add(shaft);
   const vane=new T.Mesh(flag,swatches[side<0?0:1]);vane.scale.x=-side;vane.position.y=2.35;post.add(vane);
   for(const h of [4.27,4.72]){const stripe=new T.Mesh(stripeGeometry,stripeMaterial);stripe.position.set(-side*.75,h,.035);stripe.rotation.z=-side*.19;post.add(stripe);}
   if(signGeometry&&signMaterial){
    const sign=new T.Mesh(signGeometry,signMaterial);
    sign.position.set(-side*.83,3.36,.045);post.add(sign);
   }
   group.add(post);
  }
  scene.add(group);group.visible=false;return {at,group};
 });
 return (distance:number)=>{for(const {at,group} of groups)group.visible=distance>=at-420&&distance<at+55;};
}
