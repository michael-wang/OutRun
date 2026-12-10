
import * as T from 'three';
export async function mountRegionalCrest(world:T.Group,crest:T.Group,signal:AbortSignal){
 const base=import.meta.env.BASE_URL;
 const res=await fetch(base+'runtime/wild-ridge-integrated/crest-cp4-stock-v1.json.gz',{signal});
 if(!res.ok)throw Error('Crest foliage package '+res.status);
 const raw=new Uint8Array(await res.arrayBuffer());
 const response=raw[0]===31&&raw[1]===139?new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))):new Response(raw);
 const p=await response.json();signal.throwIfAborted();
 if(p.version!==1||p.cuts.length!==12||p.slope.length!==4||p.stock.length!==2)throw Error('Invalid Crest foliage package');
 const cuts:{node:T.Mesh;before:T.BufferGeometry;after:number[]}[]=[];
 for(const {name,before,after} of p.cuts){
  const node=crest.getObjectByName(name);
  if(!(node instanceof T.Mesh)||!node.geometry.index||node.geometry.index.count!==before.length||!before.every((n:number,i:number)=>node.geometry.index!.getX(i)===n))throw Error('Crest foliage face order changed: '+name);
  cuts.push({node,before:node.geometry,after});
 }
 const loader=new T.TextureLoader(),maps=new Map<string,T.Texture>();
 for(const map of new Set<string>([...p.slope,...p.stock].flatMap(l=>l.map?[l.map]:[]))){
  const t=await loader.loadAsync(base+'assets/coast-nature/'+map);
  if(signal.aborted){t.dispose();for(const m of maps.values())m.dispose();signal.throwIfAborted();}
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;maps.set(map,t);
 }
 const slope=new T.Group();slope.name='CP4 slope';const stock=new T.Group();stock.name='Crest prepared conifers';
 const wind={value:0};
 try{
  for(const [root,layers] of [[slope,p.slope],[stock,p.stock]] as const){
   for(const l of layers){
    if(l.values.length!==16*l.count||(l.colors&&l.colors.length!==3*l.count))throw Error('Bad Crest foliage layer '+l.name);
    const geo=new T.BufferGeometryLoader().parse(l.geometry);
    const grass=new T.MeshLambertMaterial({...l.material,map:l.map?maps.get(l.map):null});
    if(l.name==='CP4 wind grass'){
 grass.onBeforeCompile=shader=>{
  shader.uniforms.cp4Clock=wind;shader.vertexShader='uniform float cp4Clock;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',`#include <project_vertex>
   vec2 base=instanceMatrix[3].xz;
   float phase=dot(base,vec2(.061,.033));
   float bend=(.060*sin(cp4Clock*1.62+phase)+.027*sin(cp4Clock*.87+phase*.47))*position.y*position.y;
   bend*=1.-smoothstep(36.,110.,-mvPosition.z);
   mvPosition.xyz+=mat3(viewMatrix)*vec3(bend,0.,.41*bend);
   gl_Position=projectionMatrix*mvPosition;`);
 };
 grass.customProgramCacheKey=()=>'wr-cp4-grass-1';

    }
    const m=new T.InstancedMesh(geo,grass,l.count);m.name=l.name;m.instanceMatrix.array.set(l.values);
    if(l.colors)m.instanceColor=new T.InstancedBufferAttribute(Float32Array.from(l.colors),3);
    m.computeBoundingSphere();if(root===slope&&m.boundingSphere)m.boundingSphere.radius+=.15;
    root.add(m);
   }
  }
 }catch(error){for(const m of maps.values())m.dispose();for(const root of [slope,stock])root.traverse(n=>{if(n instanceof T.Mesh){n.geometry.dispose();(n.material as T.Material).dispose();}});throw error;}
 const replacements=cuts.map(({node,before,after})=>{const afterGeo=before.clone();afterGeo.setIndex(after);afterGeo.clearGroups();return {node,before,afterGeo};});
 signal.throwIfAborted();
 for(const x of replacements)x.node.geometry=x.afterGeo;
 const dispose=()=>{
  for(const x of replacements){if(x.node.geometry===x.afterGeo)x.node.geometry=x.before;x.afterGeo.dispose();}
  for(const root of [slope,stock]){root.removeFromParent();root.traverse(n=>{if(n instanceof T.Mesh){n.geometry.dispose();(n.material as T.Material).dispose();if(n instanceof T.InstancedMesh)n.dispose();}});}
  for(const m of maps.values())m.dispose();
 };
 signal.addEventListener('abort',dispose,{once:true});
 world.add(slope);crest.add(stock);return (t:number)=>{wind.value=t;};
}
