import * as T from 'three';
import { halfForSide, integration, point, sample, stationAtZ } from './canyon-road';
import { ridgePolish } from './wild-ridge-habitat';

type Dress = {from:number;to:number;spacing:number;side:number;style:'tea'|'forest'|'bridge'};
const nameOf=(o:T.Object3D)=>String(o.userData.name??o.name).replaceAll('_',' ');
const colors={tea:{base:0x918477,head:0xd7c680},forest:{base:0x535f49,head:0xded9a1},bridge:{base:0x4a4a4c,head:0xf2b55c}} as const;

export function dressRegionalEdges(world:T.Object3D) {
 if(!integration||!ridgePolish())return;
 const [,,ford,cedar,crest]=integration.regions;
 const tea=integration.regions[1];
 // Express each authored cluster relative to its own region. Leave the
 // tea hairpin signs, Ford gates, bridgedeck and sealed ranch untouched.
 const specs:Dress[]=[
  {from:tea.entryZ+122,to:tea.entryZ+230,spacing:11,side:1,style:'tea'},
  {from:tea.entryZ+536,to:tea.entryZ+648,spacing:15,side:-1,style:'tea'},
  {from:cedar.entryZ+164,to:cedar.entryZ+340,spacing:15,side:1,style:'forest'},
  {from:cedar.entryZ+960,to:cedar.entryZ+1140,spacing:17,side:-1,style:'forest'},
  {from:crest.entryZ+380,to:crest.entryZ+518,spacing:13,side:1,style:'bridge'},
  {from:crest.entryZ+380,to:crest.entryZ+518,spacing:13,side:-1,style:'bridge'},
 ];
 const root=new T.Group();root.name='Wild Ridge | regional road edge rhythm';world.add(root);
 const b=new T.BoxGeometry(1,1,1),m=new T.MeshLambertMaterial({vertexColors:false});
 const a=new T.Object3D(),c=new T.Color();
 const components=specs.reduce((sum,s)=>sum+(Math.floor((s.to-s.from)/s.spacing)+1)*2,0);
 const batch=new T.InstancedMesh(b,m,components);
 let i=0;
 for(const {from,to,spacing,side,style} of specs)for(let z=from;z<=to;z+=spacing){
  const d=stationAtZ(z),p=sample(d),u=side*(halfForSide(p,side)+p.shoulder+.32);
  const height=style==='tea'?.48:style==='forest'?.70:.57;
  const width=style==='tea'?.28:.13;
  a.position.set(...point(d,u,height*.42));a.rotation.set(0,-p.heading,0);
  a.scale.set(width,height,width*(style==='tea'?1.2:.72));a.updateMatrix();
  batch.setMatrixAt(i,a.matrix);batch.setColorAt(i++,c.setHex(colors[style].base));
  a.position.set(...point(d,u,height*.76));a.scale.set(width*1.028,.105,width*(style==='tea'?1.21:.74));a.updateMatrix();
  batch.setMatrixAt(i,a.matrix);batch.setColorAt(i++,c.setHex(colors[style].head));
 }
 batch.count=i;batch.name='Terrace stone markers / cedar delineators / crest amber approach'; root.add(batch);
 const targets=[
  {id:'tea',shoulder:0xd3b08b,rail:0xb7a692},
  {id:'cedar',shoulder:0xa5ac98,rail:0xa9aaa1},
  {id:'crest',shoulder:0xbcc7cb,rail:0xc4c9d4},
 ] as const;
 for(const set of targets){
  const section=world.getObjectByName('Wild Ridge '+set.id);
  section?.traverse(o=>{
   if(!(o instanceof T.Mesh)||Array.isArray(o.material)||!(o.material instanceof T.MeshStandardMaterial))return;
   const n=nameOf(o),tint=/^Shoulders/i.test(n)?set.shoulder:/^Guardrail/i.test(n)?set.rail:null;
   if(tint===null)return;
   const copy=o.material.clone();
   copy.color.lerp(c.setHex(tint),set.id==='tea'?.29:.22);
   if(/^Shoulders/i.test(n))copy.roughness=.97;
   o.material=copy;
  });
 }
 const fordSection=world.getObjectByName('Wild Ridge '+ford.id);
 // Visually separate worn damp shoulder from the three crossing channels
 // by adjusting only the worn off-road surface materials, not its normals.
 fordSection?.traverse(o=>{
  if(!(o instanceof T.Mesh)||!/^Worn race track/i.test(nameOf(o)))return;
  const list=Array.isArray(o.material)?o.material:[o.material];
  const next=list.map(mat=>{
   if(!(mat instanceof T.MeshStandardMaterial)||!/^Damp gravel|^Gravel/.test(mat.name))return mat;
   const copy=mat.clone();copy.roughness=mat.name==='Gravel'?.97:.87;
   copy.color.lerp(c.setHex(mat.name==='Gravel'?0xba916b:0x866f53),.16);return copy;
  });
  o.material=Array.isArray(o.material)?next:next[0];
 });
}
