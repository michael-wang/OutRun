// Original, tileable neutral pigment and joint map. Run with Node from any cwd.
import {deflateSync} from 'node:zlib';
import {writeFileSync} from 'node:fs';
const size=256,raw=Buffer.alloc((1+3*size)*size);
const frac=n=>n-Math.floor(n);
const hash=(x,y)=>frac(Math.sin(x*83.17+y*19.73+21.1)*17413.19);
const wrap=(x,n)=>(x%n+n)%n;
function field(u,v,n){
 const x=Math.floor(u*n),y=Math.floor(v*n);
 const q=(i,j)=>hash(wrap(x+i,n),wrap(y+j,n)),ease=t=>t*t*(3-2*t);
 const a=ease(frac(u*n)),b=ease(frac(v*n));
 return (q(0,0)*(1-a)+q(1,0)*a)*(1-b)+(q(0,1)*(1-a)+q(1,1)*a)*b;
}
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const u=x/size,v=y/size,warp=field(u,v,4)-.5;
 const stain=field(u+warp*.04,v,9),grain=field(u,v,53);
 const layers=Math.sin(Math.PI*2*(v*2+u+warp*.34))*.55+Math.sin(Math.PI*2*(v*7+u*3+warp*.8))*.25;
 const spacing=frac(u*5+v*2+field(u,v,7)*.49);
 const joints=Math.max(0,1-Math.min(spacing,1-spacing)*20)*Math.max(0,stain-.28)*39;
 const warm=field(u,v,3),i=y*(1+3*size)+1+3*x;
 const tone=199+layers*19+(stain-.5)*44+(grain-.5)*25+(hash(x,y)-.5)*15-joints;
 raw[i]=Math.min(255,tone+warm*11);raw[i+1]=tone+4;raw[i+2]=tone+4-warm*7;
}
const crc=bytes=>{let v=0xffffffff;for(const b of bytes){v^=b;for(let k=0;k<8;k++)v=(v>>>1)^((v&1)?0xedb88320:0);}return (v^0xffffffff)>>>0;};
function chunk(name,data){const body=Buffer.concat([Buffer.from(name),data]),out=Buffer.alloc(body.length+8);out.writeUInt32BE(data.length);body.copy(out,4);out.writeUInt32BE(crc(body),body.length+4);return out;}
const header=Buffer.alloc(13);header.writeUInt32BE(size);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
writeFileSync(new URL('../public/assets/coast-nature/sediment-grain.png',import.meta.url),Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
