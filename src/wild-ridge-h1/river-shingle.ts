import * as T from 'three';

// Original, seamless beds of gravel. Build from coarse sand to overlapping
// polished stones. Alpha stores relief so shallow water can reveal the tops.
export function shingle(){
 const n=1024,mask=n-1,rgba=new Uint8Array(n*n*4);
 let seed=55341;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {floor,min,max,sin,cos,sqrt}=Math;
 for(let i=0;i<rgba.length;i+=4){
  const grain=68+102*rand();
  rgba[i]=grain;rgba[i+1]=grain*.96;rgba[i+2]=grain*.86;rgba[i+3]=29*rand();
 }
 const colours=[0x878379,0x606768,0x797f83,0xc8bbaa,0x9c9380,0x363e42,0xada89d,0x65645d,0xded6c6];
 for(const [count,size] of [[17500,4.1],[5120,7.7],[1160,13.9],[186,21.6]]){
  for(let j=0;j<count;j++){
   const x=floor(n*rand()),y=floor(n*rand()),a=rand()*3.14;
   const c=cos(a),s=sin(a),r=(.66+rand()*.72)*size,w=r*(.39+.59*rand()),extent=Math.ceil(r*1.28);
   const tone=colours[floor(rand()*colours.length)],red=tone>>16,g=tone>>8&255,b=tone&255;
   const bend=(rand()-.5)*.41,tint=.82+rand()*.39,ridge=rand()>.84;
   for(let v=-extent;v<=extent;v++)for(let u=-extent;u<=extent;u++){
    const m=(u*c+v*s)/r,k=(-u*s+v*c)/w+bend*m*m;
    const d=m*m+k*k+.34*bend*k*m;
    if(d>1.52)continue;
    const i=4*(((y+v&mask)*n)+(x+u&mask));
    if(d>.89){
     const shade=1-.53*max(0,1.5-d)*(.96+.83*v/r);
     for(let l=0;l<3;l++)rgba[i+l]*=shade;
     if(d>1)continue;
    }
    const dome=sqrt(1-d),light=tint*(.48+.53*dome-.27*v/r-.12*u/r)+.15*(rand()-.5);
    const vein=ridge&&Math.abs(k+.37*m+.14*sin(5*m)+.18)<.067?51:0;
    rgba[i]=min(255,red*light+vein);
    rgba[i+1]=min(255,g*light+vein);
    rgba[i+2]=min(255,b*light+vein);
    rgba[i+3]=min(255,27+9.6*dome*r);
   }
  }
 }
 const map=new T.DataTexture(rgba,n,n,T.RGBAFormat);
 map.colorSpace=T.SRGBColorSpace;
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.anisotropy=4;map.generateMipmaps=true;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
 return map;
}
