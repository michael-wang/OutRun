
import type {Mesh} from 'three';
import {artGroundKey} from './wr-r9-art-ground';
type Height=number|null;
type Probe=(x:number,z:number,meshes:Mesh[])=>Height;
type Row=[number,number,Height];
type Sets=[Row[],Row[]];
const stripes=24;
export async function upperFordProbeBake(sets:[Mesh[],Mesh[]],signal:AbortSignal,cast:Probe):Promise<Probe>{
 const capture=import.meta.env.VITE_WR_UPPER_FORD_GROUND_CAPTURE==='1';
 if(!capture&&import.meta.env.VITE_WR_UPPER_FORD_GROUND_BAKE!=='1')return cast;
 const stamp=(n:string)=>{if(import.meta.env.VITE_WR_UPPER_FORD_PHASE_TIMING==='1')performance.mark('wr-upper-ford-detail-probe-'+n);};
 stamp('keys-start');
 const keys=sets.map(set=>artGroundKey(set,false));
 stamp('keys-ready');
 if(keys.some(k=>k===null))return cast;
 const indexOf=(meshes:Mesh[])=>meshes===sets[0]?0:meshes===sets[1]?1:-1;
 if(capture){
  const rows:Sets=[[],[]];Object.assign(window,{wrUpperFordGroundCapture:{keys,rows}});
  return (x,z,meshes)=>{const i=indexOf(meshes),y=cast(x,z,meshes);if(i>=0)rows[i as 0|1].push([x,z,y]);return y;};
 }
 try{
  const base=import.meta.env.BASE_URL+'runtime/wild-ridge-integrated/';
  const name=String(keys[0])+'_'+String(keys[1]);
  const response=await fetch(base+'upper-ford-ground-v1-'+name+'.bin',{signal});
  if(!response.ok)return cast;
  const data=new DataView(await response.arrayBuffer());stamp('payload-ready');
  const header=12;
  if(data.byteLength<header||data.getUint32(0,true)!==0x31474657)return cast;
  const n=[data.getUint32(4,true),data.getUint32(8,true)],at=[0,0],start=[header,header+n[0]*stripes];
  if(data.byteLength!==header+(n[0]+n[1])*stripes||n[0]+n[1]===0)return cast;
  let valid=true;
  return (x,z,meshes)=>{
   const i=indexOf(meshes);
   if(!valid||i<0)return cast(x,z,meshes);
   const row=at[i]++,p=start[i]+row*stripes;
   if(row>=n[i]||!Object.is(data.getFloat64(p,true),x)||!Object.is(data.getFloat64(p+8,true),z)){valid=false;return cast(x,z,meshes);}
   const y=data.getFloat64(p+16,true),result=Number.isNaN(y)?null:y;
   if(result!==null&&!Number.isFinite(result)){valid=false;return cast(x,z,meshes);}
   if(import.meta.env.VITE_WR_MOBILE_VERIFY==='1'&&!Object.is(cast(x,z,meshes),result))throw Error('WR upper Ford prebuilt height differs');
   if(import.meta.env.VITE_WR_MOBILE_TIMING==='1'&&at[0]===n[0]&&at[1]===n[1])performance.mark('wr-upper-ford-ground-baked-'+String(n[0]+n[1]));
   return result;
  };
 }catch(error){
  signal.throwIfAborted();console.warn('WR upper Ford prebuilt probe unavailable',error);return cast;
 }
}
