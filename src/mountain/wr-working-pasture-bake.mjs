
import * as T from 'three';
import {artGroundKey} from './wr-r9-art-ground';
function keyFor(ranch,survey){
 const k=artGroundKey([survey.pavement,survey.shoulders,...survey.land],false);if(!k)return null;
 let h=2166136261;
 function feed(s){for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);}
 feed(JSON.stringify(survey.rows));
 const matrix=new T.Matrix4();
 ranch.traverse(o=>{
  if(!o.isInstancedMesh||!['Alpine rail','Alpine post','Alpine marker'].includes(o.name))return;
  o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;
  feed(JSON.stringify([o.name,o.count,o.matrixWorld.elements,b.min.toArray(),b.max.toArray()]));
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,matrix);feed(JSON.stringify(matrix.elements));}
 });
 return k+'-'+(h>>>0).toString(16);
}
function encode(a){const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),parts=[];for(let i=0;i<bytes.length;i+=8192)parts.push(String.fromCharCode(...bytes.subarray(i,i+8192)));return btoa(parts.join(''));}
function decode(s){return new Float32Array(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);}
function pack(group,stats){
 return {name:group.name,stats,children:group.children.map(m=>{
  const p=m.geometry?.getAttribute('position'),c=m.geometry?.getAttribute('color'),mat=m.material;
  if(!m.isMesh||m.geometry.index||m.children.length||!mat?.isMeshBasicMaterial||!p||!c||p.count!==c.count||p.itemSize!==3||c.itemSize!==3||m.position.lengthSq()||m.scale.x!==1||m.scale.y!==1||m.scale.z!==1||m.quaternion.w!==1)throw Error('unexpected working pasture mesh');
  return {name:m.name,renderOrder:m.renderOrder,material:{vertexColors:mat.vertexColors,side:mat.side,fog:mat.fog,polygonOffset:mat.polygonOffset,polygonOffsetFactor:mat.polygonOffsetFactor,polygonOffsetUnits:mat.polygonOffsetUnits},pos:encode(p.array),col:encode(c.array),vertices:p.count};
 })};
}
export async function mountBakedWorkingPasture(ranch,survey,root,signal,original){
 const trace=name=>{if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-pasture-bake-'+name);};
 trace('key-start');
 const key=keyFor(ranch,survey);if(!key)return original();
 trace('key-ready');
 if(import.meta.env.VITE_WR_WORKING_PASTURE_CAPTURE==='1'){
  const o=original();Object.assign(window,{wrWorkingPastureCapture:{key,mesh:pack(o.group,o.stats)}});return o;
 }
 const group=new T.Group();let disposed=false;
 const dispose=()=>{
  if(disposed)return;disposed=true;
  signal?.removeEventListener('abort',dispose);ranch.removeEventListener('removed',dispose);group.removeEventListener('removed',dispose);group.removeFromParent();
  for(const m of group.children){m.geometry.dispose();m.material.dispose();}
 };
 try{
  if(typeof DecompressionStream!=='function')return original();
  const res=await fetch(root+'working-pasture-v1-'+key+'.wp.gz',{signal});if(!res.ok)return original();
  const payload=new Uint8Array(await res.arrayBuffer());
  trace('packet-received');
  const decoded=payload[0]===31&&payload[1]===139 ? new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))) : new Response(payload);
  const {key:identity,mesh:info}=await decoded.json();
  trace('packet-decoded');
  if(identity!==key||!Array.isArray(info?.children)||info.children.length<1||info.children.length>12)throw Error('invalid working pasture payload');
  ranch.updateWorldMatrix(true,false);group.matrixAutoUpdate=false;group.matrix.copy(ranch.matrixWorld).invert();
  group.name=info.name;group.userData.wp01b=info.stats;
  for(const row of info.children){
   const p=decode(row.pos),c=decode(row.col);
   if(p.length!==row.vertices*3||p.length!==c.length||!p.length||p.length%9)throw Error('invalid working pasture vertex count');
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.computeBoundingSphere();
   const m=new T.Mesh(g,new T.MeshBasicMaterial(row.material));m.name=row.name;m.renderOrder=row.renderOrder;group.add(m);
  }
  if(import.meta.env.VITE_WR_MOBILE_VERIFY==='1'){
   const o=original();const expected=pack(o.group,o.stats);o.dispose();
   if(JSON.stringify(pack(group,info.stats))!==JSON.stringify(expected))throw Error('WP01B full mesh bake differs');
  }
  signal?.throwIfAborted();ranch.add(group);group.addEventListener('removed',dispose);ranch.addEventListener('removed',dispose);signal?.addEventListener('abort',dispose,{once:true});
  if(import.meta.env.VITE_WR_MOBILE_TIMING==='1')performance.mark('wr-working-pasture-prebuilt-'+String(group.children.length));
  return {group,stats:info.stats,dispose};
 }catch(e){dispose();signal?.throwIfAborted();if(import.meta.env.VITE_WR_MOBILE_VERIFY==='1')throw e;return original();}
}
