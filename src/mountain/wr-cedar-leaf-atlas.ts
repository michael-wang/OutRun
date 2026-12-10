import * as T from 'three';

const assetBase=import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/';
const bedName='Cedar exit leaf carpet';
type Bounds=[number,number,number,number];

export function captureCedarLeafAtlas(world:T.Object3D){
 const bed=world.getObjectByName(bedName);
 if(!(bed instanceof T.InstancedMesh))throw Error('Cedar leaf carpet missing');
 bed.updateWorldMatrix(true,true);
 const rows:{p:[number,number,number,number,number,number];color:string;h:number}[]=[];
 let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
 const pose=new T.Matrix4(),m=new T.Matrix4(),v=new T.Vector3(),c=new T.Color();
 bed.traverse(o=>{
  if(!(o instanceof T.InstancedMesh))return;
  const g=o.geometry,p=g.attributes.position,col=g.attributes.color;
  const start=g.drawRange.start,end=Math.min(g.index?.count??p.count,start+g.drawRange.count);
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,pose);m.multiplyMatrices(o.matrixWorld,pose);
   for(let k=start;k+2<end;k+=3){
    const ix=(j:number)=>g.index?.getX(k+j)??k+j,a=ix(0);
    c.setRGB(col.getX(a),col.getY(a),col.getZ(a));
    const row={p:[] as unknown as [number,number,number,number,number,number],color:c.getStyle(),h:0};
    for(let j=0;j<3;j++){
     v.fromBufferAttribute(p,ix(j)).applyMatrix4(m);xmin=Math.min(xmin,v.x);xmax=Math.max(xmax,v.x);zmin=Math.min(zmin,v.z);zmax=Math.max(zmax,v.z);
     row.p.push(v.x,v.z);row.h+=v.y;
    }
    rows.push(row);
   }
  }
 });
 if(!rows.length)throw Error('Empty Cedar leaf atlas');
 const bounds:Bounds=[xmin-1,zmin-1,xmax+1,zmax+1];
 const canvas=document.createElement('canvas');
 const scale=Math.min(16,2048/(bounds[2]-bounds[0]),2048/(bounds[3]-bounds[1]));
 canvas.width=Math.ceil((bounds[2]-bounds[0])*scale);canvas.height=Math.ceil((bounds[3]-bounds[1])*scale);
 const ctx=canvas.getContext('2d')!;
 // Draw in height order so the upper leaf color wins over lower leaves.
 for(const {p,color} of rows.sort((a,b)=>a.h-b.h)){
  ctx.fillStyle=color;
  ctx.beginPath();
  for(let k=0;k<6;k+=2){
   const x=(p[k]-bounds[0])*canvas.width/(bounds[2]-bounds[0]),y=(bounds[3]-p[k+1])*canvas.height/(bounds[3]-bounds[1]);
   if(!k)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();ctx.fill();
 }
 Object.assign(window,{wrLeafAtlasCapture:{bounds,width:canvas.width,height:canvas.height,triangles:rows.length,image:canvas.toDataURL('image/png')}});
}

export async function mountCedarLeafAtlas(world:T.Object3D,signal:AbortSignal){
 const cedar=world.getObjectByName('Wild Ridge cedar'),bed=world.getObjectByName(bedName);
 if(!cedar)return false;
 const response=await fetch(assetBase+'cedar-litter-atlas.v1.json',{signal});
 if(!response.ok)return false;
 const {bounds}=await response.json() as {bounds:Bounds};
 if(bounds.length!==4||!bounds.every(Number.isFinite)||bounds[2]<=bounds[0]||bounds[3]<=bounds[1])return false;
 const slots=['Terrain001_2','Terrain001_3','Shoulders','Pavement'];
 const meshes=slots.map(n=>cedar.getObjectByName(n));
 if(!meshes.every(m=>m instanceof T.Mesh&&(!Array.isArray(m.material)?(m.material instanceof T.MeshStandardMaterial||m.material instanceof T.MeshLambertMaterial):m.material.every(x=>x instanceof T.MeshStandardMaterial||x instanceof T.MeshLambertMaterial))))return false;
 const map=await new T.TextureLoader().loadAsync(assetBase+'cedar-litter-atlas.v1.png');
 if(signal.aborted){map.dispose();signal.throwIfAborted();}
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 for(const child of meshes){
  if(!(child instanceof T.Mesh))continue;
  const patch=(old:T.Material)=>{
   const material=old.clone(),shaderHook=old.onBeforeCompile,shaderKey=old.customProgramCacheKey.bind(old);
   material.onBeforeCompile=(shader,renderer)=>{
    shaderHook.call(material,shader,renderer);
    shader.uniforms.wrLeafAtlasMap={value:map};
    shader.uniforms.wrLeafAtlasFrame={value:new T.Vector4(bounds[0],bounds[1],1/(bounds[2]-bounds[0]),1/(bounds[3]-bounds[1]))};
    shader.vertexShader='varying vec2 wrLeafWorldXZ;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nwrLeafWorldXZ=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader='varying vec2 wrLeafWorldXZ;uniform sampler2D wrLeafAtlasMap;uniform vec4 wrLeafAtlasFrame;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     vec2 wrLeafUV=(wrLeafWorldXZ-wrLeafAtlasFrame.xy)*wrLeafAtlasFrame.zw;
     if(all(greaterThan(wrLeafUV,vec2(0.)))&&all(lessThan(wrLeafUV,vec2(1.)))){
      vec4 leaf=texture2D(wrLeafAtlasMap,wrLeafUV);
      diffuseColor.rgb=mix(diffuseColor.rgb,leaf.rgb,leaf.a);
     }`);
   };
   material.customProgramCacheKey=()=>shaderKey()+'|cedar-leaf-atlas-v1';material.needsUpdate=true;
   return material;
  };
  child.material=Array.isArray(child.material)?child.material.map(patch):patch(child.material);
 }
 // Keep the trigger owner's visibility state. Disable only static draw layers,
 // not the spray system's timing, wheel contacts or near-camera leaf particles.
 bed?.traverse(x=>x.layers.disableAll());
 signal.addEventListener('abort',()=>map.dispose(),{once:true});
 performance.mark('wr-cedar-leaf-atlas');
 return true;
}
