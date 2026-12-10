import * as T from 'three';

const families=[
 {test:/^Forest floor/,target:0x787552,blend:.48,scale:12.8},
 {test:/^Moss bank/,target:0x819758,blend:.28,scale:16.6},
 {test:/^Glacial gravel/,target:0x96907a,blend:.29,scale:13.1},
 {test:/^Dark slate/,target:0x696760,blend:.31,scale:14.7},
 {test:/^Weathered rock/,target:0x9a8d76,blend:.31,scale:15.2},
] as const;
const wave=(x:number)=>.5+.5*Math.sin(x);
function tileNoise(x:number,y:number,n:number,salt:number){
 const hash=(u:number,v:number)=>{
  let k=Math.imul(((u%n)+n)%n,73856093)^Math.imul(((v%n)+n)%n,19349663)^salt;
  k=Math.imul(k^(k>>>16),0x45d9f3b);k=Math.imul(k^(k>>>16),0x45d9f3b);
  return ((k^(k>>>16))>>>0)/4294967296;
 };
 const a=Math.floor(x*n),b=Math.floor(y*n),dx=x*n-a,dy=y*n-b;
 const f=dx*dx*(3-2*dx),g=dy*dy*(3-2*dy);
 return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b),hash(a+1,b),f),T.MathUtils.lerp(hash(a,b+1),hash(a+1,b+1),f),g);
}

/** One mipmapped forest-floor tile shared across near terrain classes. The
 * GLB remains the source of terrain, no geometry/placement or race changes.
 * Draft: compare it alone, apart from the approved post-gallery AP03 scene. */
export function dressCedarGroundTexture(cedar:T.Object3D){
 const terrain=cedar.getObjectByName('Terrain');if(!terrain)return;
 const n=128, texels=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n;
  const blend=tileNoise(u,v,5,723),aggregate=tileNoise(u,v,13,321),grit=tileNoise(u,v,47,913);
  const speckle=T.MathUtils.smoothstep(1-grit,.76,.96);
  const lum=.88+.09*blend+.053*aggregate-.11*speckle;
  const warm=.014+.018*blend;
  const k=(j*n+i)*4;texels[k]=255*lum;texels[k+1]=255*(lum-warm*.69);texels[k+2]=255*(lum-warm*.98);texels[k+3]=255;
 }
 const t=new T.DataTexture(texels,n,n,T.RGBAFormat);
 t.name='Wild Ridge | needle duff and moss surface';t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;
 let mounted=0;
 const warmed=new T.Color(),tone=new T.Color();
 terrain.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return;
  const f=families.find(x=>x.test.test(o.material.name));if(!f)return;
  const g=o.geometry,pos=g.attributes.position,uv=new Float32Array(pos.count*2),rgb=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   uv[2*i]=(x+.28*y+.09*z)/f.scale;
   uv[2*i+1]=(z+.42*y-.16*x)/f.scale;
   const coarse=(.56*wave(x*.034+z*.027)+.44*wave(z*.046-y*.021))*.16;
   warmed.setRGB(.95+coarse,.95+coarse,.90+coarse);
   rgb.set([warmed.r,warmed.g,warmed.b],i*3);
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(rgb,3));
  const m=o.material.clone();m.vertexColors=true;m.map=t;m.roughness=.99;
  m.color.lerp(tone.setHex(f.target),f.blend);o.material=m;mounted++;
 });
 if(!mounted)t.dispose();
}
