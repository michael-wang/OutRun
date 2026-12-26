// Byte generators shared by the loading worker and the synchronous path.
// Keep the same seed and traversal order on both paths.
export const cloudsSide=2048,grainSide=512,shingleSide=1024;

export function cloudBytes(){
 // The negative side includes the valley west of the origin. Leave
 // additional space to the east for the smallest cloud folds.
 const side=cloudsSide,values=new Uint8Array(side*side);
 const xs=new Float32Array(side),zs=new Float32Array(side);
 const f=Math.fround,fract=(a:number)=>a-Math.floor(a),bias=f(33.33);
 // Match the highp shader's single-precision hash, including at negative cells.
 for(let i=0;i<side;i++){
  xs[i]=fract(f((i-512)*f(.1031)));
  zs[i]=fract(f((i-512)*f(.0973)));
 }
 for(let j=0;j<side;j++){
  const y=fract(f((j-512)*f(.1030)));
  for(let i=0;i<side;i++){
   const x=xs[i],z=zs[i];
   const d=f(f(f(x*f(y+bias))+f(y*f(z+bias)))+f(z*f(x+bias)));
   values[j*side+i]=Math.round(255*fract(f(f(f(x+d)+f(y+d))*f(z+d))));
  }
 }
 return values;
}

export function grainBytes(){
 const n=grainSide,bytes=new Uint8Array(n*n*4);
 let seed=4387;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const layers=[4,8,16,32,64,128,256].map(size=>{
  const values=Float32Array.from({length:size*size},random);
  const at=(x:number,y:number)=>values[(y%size)*size+(x%size)];
  return (i:number,j:number)=>{
   const u=i*size/n,v=j*size/n,x=Math.floor(u),y=Math.floor(v);
   let a=u-x,b=v-y;a*=a*(3-2*a);b*=b*(3-2*b);
   return (1-b)*((1-a)*at(x,y)+a*at(x+1,y))+b*((1-a)*at(x,y+1)+a*at(x+1,y+1));
  };
 });
 const [coarse,large,patch,leaf,fleck,grain,dust]=layers;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=4*(y*n+x),a=coarse(x,y),b=large(x,y),c=patch(x,y),d=leaf(x,y),e=fleck(x,y),f=grain(x,y),g=dust(x,y);
  bytes[k]=255*(.32*a+.26*b+.18*c+.13*d+.07*e+.04*f);
  bytes[k+1]=255*(.31*c+.23*d+.19*e+.15*f+.12*g);
  bytes[k+2]=255*(.18*g+.22*f+.60*random());
  const split=patch(8*x+18*a+4*c+3*e,y)*.65+fleck(4*x+11*a+5*b,y)*.35;
  bytes[k+3]=255*split;
 }
 return bytes;
}

export function shingleBytes(){
 const n=shingleSide,mask=n-1,rgba=new Uint8Array(n*n*4);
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
 return rgba;
}

export function ridgePixels(){
 return {cloud:cloudBytes(),grain:grainBytes(),pebbles:shingleBytes()};
}
export type RidgePixels=ReturnType<typeof ridgePixels>;
