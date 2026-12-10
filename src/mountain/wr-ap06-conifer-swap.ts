import {wildRidgeLocalQuery} from './wr-local-query';
import * as T from 'three';
import {bypassAt,point,r8Art,sample} from './canyon-road';
import {cedarCompanion} from './wr-r8-landscape';
import {loadGroundHeight} from './wr-load-ground-index';
import tree from '../generated/roadside-trees.json';
import audited from '../../content/stages/mountain/wr-production-canopy-audited.json';
import stock from '../../content/stages/mountain/wr-ap06-conifer-swap.json';
import extendedStock from '../../content/stages/mountain/wr-ap06-conifer-swap-extended.json';
import approachStock from '../../content/stages/mountain/wr-ap06-conifer-swap-approach.json';
import closeoutStock from '../../content/stages/mountain/wr-ap08-conifer-swap-closeouts.json';
import focusedStock from '../../content/stages/mountain/wr-ap07-conifer-swap-focused.json';

type Zone='cedar'|'crest';
/** The baked face ranges refer to full, rooted trees in the native GLBs.
 * Do not change or hide the distant forest materials. */
export async function mountConiferReplacements(cedar:T.Object3D,crest:T.Object3D,selection=1,only?:Zone,overridePlan?: (typeof stock)[Zone]){
 const planByRegion:typeof stock=selection===6?audited:selection===5?closeoutStock:selection===4?focusedStock:selection===3?approachStock:selection===2?extendedStock:stock;
 const stems=tree.RoadPine.parts;
 const textures=await Promise.all(stems.map(p=>new T.TextureLoader().loadAsync(import.meta.env.BASE_URL+'assets/coast-nature/'+p.texture))).catch(()=>null);
 if(!textures)return;
 for(const t of textures){t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;}
 const mats=textures.map((map,i)=>new T.MeshLambertMaterial({
  map,color:i?0xb0baa5:0xa49c8f,alphaTest:i?.48:0,side:i?T.DoubleSide:T.FrontSide,
 }));
 for(const [region,site] of [['cedar',cedar],['crest',crest]] as const){
  if(only&&only!==region)continue;
  const plan=overridePlan??planByRegion[region],meshes:Array<[T.Mesh,T.BufferGeometry]>=[];let valid=true;
  for(const [name,spec] of Object.entries(plan.edits)){
   const o=site.getObjectByName(name);
   if(!(o instanceof T.Mesh)||o.geometry.attributes.position.count!==spec.vertices||
      (o.geometry.index?.count??o.geometry.attributes.position.count)!==spec.count){valid=false;break;}
   const g=o.geometry.clone(),ix=g.index,kept:number[]=[],skip=new Set(spec.remove);
   for(let i=0;i<spec.count;i+=3)if(!skip.has(i/3))for(let t=0;t<3;t++)kept.push(ix?ix.getX(i+t):i+t);
   g.setIndex(kept);g.clearGroups();meshes.push([o,g]);
  }
  if(!valid){for(const [,g] of meshes)g.dispose();continue;}
  let planting=plan.planting;
  if(r8Art&&region==='cedar'&&overridePlan){
   site.updateWorldMatrix(true,true);
   const soil:T.Mesh[]=[];
   site.getObjectByName('Terrain')?.traverse(o=>{if(o instanceof T.Mesh&&o.material.visible&&
    /forest floor|moss bank|weathered rock/i.test(o.material.name))soil.push(o);});
   const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,18);
   const ground=(x:number,y:number,z:number)=>{ray.ray.origin.set(x,y+9,z);return loadGroundHeight(ray,soil);};
   const young:typeof planting=[];
   for(const host of planting){
    if(host.s<7450||host.s>7800||young.length>=28||('foliageOnly' in host&&host.foliageOnly))continue;
    const foot=cedarCompanion(host,site.position,ground);
    if(!foot||planting.some(q=>Math.hypot(q.x-foot.x,q.z-foot.z)<2.8)||
       young.some(q=>Math.hypot(q.x-foot.x,q.z-foot.z)<3.6))continue;
    young.push({...host,...foot,height:host.height*.68,span:host.span*.76,yaw:host.yaw+1.4});
   }
   // R7 survey: the right bank at 7480 is 12 m below the race, then
   // rises to the bench at 7615. The cool inside bank dips again at 7720.
   // Add a few separate age groups along those folds, retaining the scar gap.
   const natural=planting.find(t=>t.s>7450&&t.s<7800&&!('foliageOnly' in t&&t.foliageOnly));
   if(!natural)throw Error('Missing deep Cedar root exemplar');
   const clusters=[[7484,1,24],[7542,-1,20],[7624,1,18],[7718,-1,20],[7755,1,21]];
   let planted=0;
   for(const [station,side,offset] of clusters)for(let i=0;i<7;i++){
    const a=i*2.399+station*.12;
    const s=station+2.5*Math.sqrt(i)*Math.cos(a)*2.5;
    const u=side*(offset+2.8*Math.sqrt(i)*Math.sin(a));
    const [x,base,z]=point(s,u),row=sample(s),civil=bypassAt(z);
    const h=11+4.6*(1+Math.sin(a*1.71))+.23*(Math.abs(u)-15),span=7.2+.18*h;
    if(Math.abs(u)<Math.max(row.leftHalf,row.rightHalf)+row.shoulder+span*.38+1.7||
       Math.hypot(x-civil.x,z-civil.z)<14+span*.38)continue;
    const lx=x-site.position.x,lz=z-site.position.z;
    if(planting.some(q=>Math.hypot(q.x-lx,q.z-lz)<3.6)||young.some(q=>Math.hypot(q.x-lx,q.z-lz)<3.6))continue;
    ray.ray.origin.set(x,base+33,z);ray.far=68;
    const y=loadGroundHeight(ray,soil);
    if(y===undefined||Math.abs(y-base)>22)continue;
    const left=ground(x-2,y,z),right=ground(x+2,y,z);
    if(left===undefined||right===undefined||Math.abs(left-right)>3.2)continue;
    young.push({...natural,x:lx,y:y-site.position.y-.16,z:lz,s,clear:Math.abs(u)-row.half,
      height:h,span,yaw:a,tint:.24+.17*Math.sin(a)});planted++;
   }
   if(planted<7)throw Error('Too few seated trees along deep Cedar folds');
   site.userData.r8DeepPines=young.length;site.userData.r8FoldTrees=planted;
   planting=planting.concat(young);
  }
  const next:T.InstancedMesh[]=[];
  for(const [i,p] of stems.entries()){
   const g=variant(p,region,i===1,selection>=4);
   const plants=region==='cedar' && selection===6 && i===0 ? planting.filter(t=>!('foliageOnly' in t && t.foliageOnly===true)) : planting;
   const layer=new T.InstancedMesh(g,mats[i],plants.length),rep=new T.Object3D(),tone=new T.Color();
   layer.name='AP06 | '+(region==='cedar'?'clear-stem forest conifer':'wind-shaped ridge conifer')+(i?' foliage':' bark');
   for(const [j,t] of plants.entries()){
    rep.position.set(t.x,t.y,t.z);rep.rotation.set(0,t.yaw,0);rep.scale.set(t.span,t.height,t.span);rep.updateMatrix();layer.setMatrixAt(j,rep.matrix);
    const d=.82+.20*t.tint;layer.setColorAt(j,tone.setRGB(d,(i?1.05:1)*d,(region==='crest'?.91:.95)*d));
   }
   layer.computeBoundingSphere();next.push(layer);
  }
  for(const [old,g] of meshes){old.geometry=g;}
  site.add(...next);
  if(import.meta.env.DEV && region==='cedar' && selection===6 &&
     wildRidgeLocalQuery().get('wrCrown')==='1'){
    try { await (await import('./cedar-crown.mjs')).addCrowns(site,mats[1],plan); }
    catch(e){ console.warn('WR Cedar crowns skipped',e); }
  }
  if(overridePlan)console.info("WR final "+region+" stock "+JSON.stringify({trees:plan.planting.length,streams:meshes.length}));
  if(selection===6)console.info('WR canopy baked '+JSON.stringify({region,trees:plan.planting.length,meshes:meshes.length}));
 }
}
function variant(part:typeof tree.RoadPine.parts[number],region:Zone,needles:boolean,crownClusters:boolean){
 const p=part.position.slice();
 for(let i=0;i<p.length;i+=3){
  const y=p[i+1],x=p[i],z=p[i+2];
  if(region==='cedar'){
   const fit=needles?.71+.29*T.MathUtils.smoothstep(y,.25,.84)+(crownClusters?.14*Math.exp(-((y-.66)**2)/.033):0):.90;
   p[i]=x*fit+.035*y*y;p[i+2]=z*fit;
   if(needles)p[i+1]=.19+.81*y+(crownClusters?.04*Math.sin(y*18)*T.MathUtils.smoothstep(y,.37,.6):0);
  }else{
   const leeward=.126*y*y;
   p[i]=Math.max(-.5,Math.min(.50,x*(x<0?.68:1.0)+leeward));
   p[i+2]=z*(needles?.85:.91);
   if(needles)p[i+1]=.08+.84*y+.065*x;
   else p[i+1]*=.94;
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2));geo.setIndex(part.index);geo.computeVertexNormals();
 geo.computeBoundingSphere();
 return geo;
}