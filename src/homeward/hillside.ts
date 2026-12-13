import * as T from 'three';
import type {Camphor} from './camphor';

// Tiny, layered needle sprays. The cutout is baked once and then folded into
// several non-coplanar fans. No per-frame look-at or alpha-sorted forest.
function needles(){
 const c=document.createElement('canvas');c.width=256;c.height=512;
 const ctx=c.getContext('2d')!;
 let seed=15252;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 ctx.fillStyle='#433c37';ctx.fillRect(125,55,7,432);
 const tones=['#102d35','#144941','#256046','#386e43','#5d9046','#99b44c','#e2d873'];
 for(let j=0;j<74;j++){
  const t=j/74;
  const y=416-400*t,x=128+5*Math.sin(t*11);
  const w=(j%2===0?-1:1)*(42+72*r())*(1-t)**.62;
  const fall=10+(1-t)*(25+42*r());
  for(let i=0;i<=29;i++){
   const a=i/29,xx=x+a*w,yy=y+fall*(1.3*a-.65*a*a)-9*a**6;
   const l=(1-a*.83)*(.52+.75*r())*(24-14*t);
   const value=Math.floor(Math.min(4,t*1.4+.9*a+r()*1.6+(w<0?.51:0)));
   ctx.fillStyle=tones[value];ctx.beginPath();ctx.ellipse(xx,yy,l*.64,l,w*.009,0,Math.PI*2);ctx.fill();
   for(let h=0;h<7;h++){
    const dx=(r()-.5)*l*1.7,dy=r()*l;
    ctx.fillStyle=tones[Math.min(6,value+(h===0?2:1))];
    ctx.beginPath();ctx.ellipse(xx+dx,yy-dy,1.04,2+r()*l*.47,dx*.045,0,Math.PI*2);ctx.fill();
   }
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;return map;
}
function fir(fans:number){
 const p:number[]=[],t:number[]=[],tint:number[]=[],ids:number[]=[];
 for(let f=0;f<fans;f++){
  const a=f*2.4,k=p.length/3;
  for(let y=0;y<4;y++)for(let x=0;x<3;x++){
   const d=(x-1)*.63,b=(1-y/3)*(x===1?-.045:.15);
   p.push(Math.cos(a)*d-Math.sin(a)*b+.064*y/3,y*.353-.54,Math.sin(a)*d+Math.cos(a)*b);
   t.push(x*.5,y/3);tint.push(.52+.28*y,.67+.27*y,.92+.13*y);
   const i=k+3*y+x;
   if(y!==3&&x!==2)ids.push(i,i+1,i+3,i+3,i+1,i+4);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(t,2));g.setIndex(ids);return g;
}

// The baked row is the footprint, including slope and gaps for workers.
// Chamfer its profile and paint the shoots at the crest of the hedge.
function hedge(lod:boolean){
 const g=new T.BoxGeometry(1,1,1,lod?2:6,1,lod?1:8);
 const p=g.attributes.position,c=new T.Color(),rgb:number[]=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const raised=.91-x*x*1.64+.085*Math.sin(z*42+x*29);
  p.setY(i,y>0?raised-.31:y-.1);
  c.setHex(y<0?0x183829:Math.abs(x)>.4?0x4e862c:0xb4cc45).multiplyScalar(1+.2*Math.sin(x*7+22*z)).toArray(rgb,i*3);
 }
 g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g;
}

function frond(){
 const p:number[]=[],c:number[]=[],tint=new T.Color();
 const vertex=(x:number,y:number,z:number,color:number)=>{p.push(x,y,z);tint.setHex(color).toArray(c,c.length)};
 for(let i=0;i<24;i++){
  const x=i/24-.5,u=i/24;
  const y=2.45*(.24-x*x)-x*.54;
  for(const sign of [-1,1]){
   vertex(x,y+.13,0,0x8eac41);vertex(x+.065,y-.012,0,0xc3d958);
   vertex(x+.12,y-.57-.25*Math.sin(93*x),sign*(.09+.66*Math.sin(u*Math.PI)),i%2?0x115040:0x38652d);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(c,3));return g;
}
// One small clump per instance, shared across the six level paddies.
function rice(n:number){
 const p:number[]=[],rgb:number[]=[];
 for(let i=0;i<n;i++){
  const z=(i+.5)/n-.5,x=.33*Math.sin(i*17);
  for(const t of [-1,1]){
   const y=.46+.16*Math.sin(i*14+t),w=.16+.41/n;
   p.push(x-w,-.53,z,x+w,-.53,z,x+t*.29,y,z+t*.12);
   rgb.push(.14,.32,.09,.36,.45,.024,.92+y*.82,.85+y*.38,.64);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));return g;
}
const tea=new Set([0x6d8737,0x8b9c37,0x778d38,0x728333]);
const stone=new Set([0x72655a,0x645d58,0x7c7365,0x695d58,0x8a7864,0x716d5b,0x8c7b65,0x706858]);
function basalt(level:number){
 const g=new T.IcosahedronGeometry(.548,level),p=g.attributes.position;
 const rgb:number[]=[],c=new T.Color();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
  const grain=Math.sin(17*x+8*z-6*y)+.6*Math.cos(y*31+x*7);
  const r=1+.09*grain;
  p.setXYZ(i,x*r+.08*y,Math.min(.48,y*r)+x*.08,z*r);
  c.setHex(y>.34?0xa29a55:0x685967).lerp(new T.Color(0xfab685),.27+.21*grain).multiplyScalar(.58+(y+.5)*.72);
  c.toArray(rgb,3*i);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g;
}
export function hillside(trees:Camphor,compact:boolean,grit:T.Texture){
 const cedar=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,map:needles(),alphaTest:.43});
 const plants=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
 const crop=new T.MeshLambertMaterial({vertexColors:true});
 const rock=new T.MeshLambertMaterial({vertexColors:true});
 for(const material of [crop,rock]){
  material.onBeforeCompile=shader=>{
   shader.uniforms.soil={value:grit};
   shader.vertexShader='varying vec3 groundPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    groundPos=(instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>`);
   shader.fragmentShader='uniform sampler2D soil; varying vec3 groundPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 p=groundPos.xz+groundPos.y*vec2(.33,1.15);
    vec3 g=texture2D(soil,p*.119).rgb;
    outgoingLight*=.55+.49*g.b+.37*g.g+.26*g.r;
    #include <opaque_fragment>`);
  };
 }
 const near=[fir(compact?3:4),hedge(compact),frond(),basalt(1),rice(compact?14:24)];
 const far=[fir(2),hedge(true),near[2].clone(),basalt(0),rice(5)];
 return {
  near,far,materials:[cedar,crop,plants,rock,plants],
  type(v:ArrayLike<number>,i:number){
   const id=v[i],c=v[i+1],w=v[i+5],h=v[i+6],green=(c>>8)&255;
   if(id===0&&(c===0xe9b839||c===0x82b348))return 16;
   if(id===0&&tea.has(c)&&h<2)return 13;
   if(id===2&&stone.has(c)&&w>2)return 15;
   if(id===2&&(c===0x6b893f||c===0x49733c||c===0x658440||c===0x527344||c===0x719348||c===0x456a42||c===0x587832))return 14;
   if(green<=(c>>16)||green<=(c&255))return;
   if(id===3&&h>3)return 12;
   if(id===6&&w>1.9&&v[i+2]< -1500)return 10;
   if(id===2&&w>2&&h>1.2)return w>6.5?9:10;
  },
  stain(col:T.Color,id:number,x:number,z:number,rgb:number){
   if(id===16)return col.setHex(rgb);
   const variation=.5+.5*Math.sin(x*7+z*4);
   if(id===12)return col.setRGB(.72+.79*variation,.72+.44*variation,.96+.09*variation);
   if(id===13&&rgb===0x728333)return col.setRGB(.37+.3*variation,.62+.21*variation,.82);
   if(id===13)return col.setRGB(.8+.44*variation,.9+.2*variation,.88+.43*variation);
   return col.setScalar(.84+.35*variation);
  },
  dusk(amount:number){
   for(const m of [cedar,trees.leaf,plants])m.color.setRGB(1-.82*amount,1-.87*amount,1-.61*amount);
  }
 };
}
export type Hillside=ReturnType<typeof hillside>;
