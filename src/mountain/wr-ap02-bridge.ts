import * as T from 'three';

const boardName=/^(SuspensionDeck.*(?:timber travel surface|worn transverse boards))$/;
const seeded=(x:number)=>{const f=Math.sin(x*8.283+12.163)*43758.5453;return f-Math.floor(f);};

/** Finish existing render meshes before their material receives bridge motion.
 * Existing coordinates, dynamic uniforms, width, collision and loads stay
 * untouched. UVs use the local rest pose, so the pattern moves with the deck. */
export function dressCrestBridge(root:T.Object3D,h3=false){
 const atlasSize=256, repeatsAcross=13.4, repeatsAlong=10.24;
 const count=16, row=atlasSize/count;
 const bytes=new Uint8Array(atlasSize*atlasSize*4);
 for(let y=0;y<atlasSize;y++)for(let x=0;x<atlasSize;x++){
  const id=Math.floor(y/row), n=y%row;
  const groove=n===0?.82:n===1?.92:n===row-1?.97:1;
  const fine=Math.sin(y*2.1+.65*Math.cos(x*.024))*.018;
  const grain=Math.sin((n*.7+id*.2)+.71*Math.sin(x*.059+id*2.4))*.018;
  const drift=(seeded(id*7)-.5)*.103;
  const grains=(seeded(x*.93+y*31)-.5)*.052;
  const tire=.045*Math.max(0,1-Math.abs(x-atlasSize*.36)/24)+.041*Math.max(0,1-Math.abs(x-atlasSize*.65)/23);
  const cross=x/atlasSize;
  const tracks=Math.exp(-(((cross-.37)/.067)**2))+Math.exp(-(((cross-.65)/.067)**2));
  const wear=h3?tracks*(.12+.035*Math.cos(2*Math.PI*y/atlasSize)) : 0;
  const fade=.93+drift+fine+grain+grains-tire-wear;
  const off=(y*atlasSize+x)*4;
  const value=255*Math.min(1,fade*groove);
  bytes[off]=value;bytes[off+1]=value*.979;bytes[off+2]=value*.949;bytes[off+3]=255;
 }
 const map=new T.DataTexture(bytes,atlasSize,atlasSize,T.RGBAFormat);
 map.name='WR AP02 | quiet weathered deck grain';
 map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;
 map.anisotropy=4;map.needsUpdate=true;
 const tint:Record<string,{color:number;mix:number;roughness:number;metalness:number}>={
  'SuspensionStatic | seated tower shoes and bank anchors':{color:0x7e8172,mix:.40,roughness:.94,metalness:0},
  'SuspensionStatic | twin braced portals':{color:0x425853,mix:.27,roughness:.77,metalness:.12},
  'SuspensionStatic | portal panels':{color:0xd19b43,mix:.60,roughness:.85,metalness:.04},
  'SuspensionDeck | suspended deck framing':{color:0x4a5b54,mix:.29,roughness:.76,metalness:.12},
  'SuspensionDeck | guard wires and safety edges':{color:0x879b90,mix:.42,roughness:.66,metalness:.23},
  'SuspensionCable | hung main ropes':{color:0x434a45,mix:.32,roughness:.71,metalness:.14},
  'SuspensionHanger | load hangers':{color:0x949f91,mix:.31,roughness:.68,metalness:.20},
 };
 let boardCount=0;
 root.traverse(o=>{
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial))return;
    // GLTFLoader sanitizes Object3D.name, but retains the author name in
  // userData. Asset tests also cover the sanitized fallback.
  const name=String(o.userData.name??o.name).replaceAll('_',' ');
  const params=tint[name];
  if(params){
   const m=o.material.clone();m.color.lerp(new T.Color(params.color),params.mix);
   m.roughness=params.roughness;m.metalness=params.metalness;o.material=m;
  }
  if(!boardName.test(name))return;
  const m=o.material.clone(), g=o.geometry, vertices=g.getAttribute('position');
  const uv=new Float32Array(vertices.count*2);
  for(let i=0;i<vertices.count;i++){
   uv[i*2]=(vertices.getX(i)-9.3)/repeatsAcross;
   uv[i*2+1]=vertices.getZ(i)/repeatsAlong;
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));m.map=map;
  // Keep the crossing clear and restrain the greybox's large high-contrast zones.
  m.color.lerp(new T.Color(0x967b5b),name.includes('worn')?.70:.46);m.roughness=.91;
  o.material=m;boardCount++;
 });
 if(!boardCount)map.dispose();
}
