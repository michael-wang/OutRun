import type * as T from 'three';
import {artGroundKey} from './wr-r9-art-ground';
import {loadGroundHeight} from './wr-load-ground-index';
import baked from '../../content/stages/mountain/wr-h3-ground-bake.json';

type Id='support'|'pavement'|'soil'|'ranchRoll'|'ranchStone'|'ap03Tea'|'ap03Cedar'|'ap03Crest'|`forest-${number}`;
type Row=[number,number,number,number|null];
type Sheet={key:string|null;rows:(number|null)[][]};
type Capture=Window&{wrH3GroundCapture?:Partial<Record<Id,Sheet>>};

export function h3GroundProbe(id:Id,targets:T.Mesh[],far=85,original?:(ray:T.Raycaster)=>number|undefined,onKey?:(key:string|null)=>void){
 const cast=original??((ray:T.Raycaster)=>loadGroundHeight(ray,targets));
 if(import.meta.env.VITE_WR_H3_GROUND_CAPTURE!=='1'&&import.meta.env.VITE_WR_H3_GROUND_BAKE!=='1')return cast;
 const key=artGroundKey(targets,false);onKey?.(key);
 const standard=(r:T.Raycaster)=>r.near===0&&r.far===far&&r.layers.mask===1&&r.ray.direction.x===0&&r.ray.direction.y===-1&&r.ray.direction.z===0;
 if(import.meta.env.VITE_WR_H3_GROUND_CAPTURE==='1'){
  const win=window as Capture;
  const sheet:Sheet={key,rows:[]};(win.wrH3GroundCapture??={})[id]=sheet;
  return (r:T.Raycaster)=>{
   const y=cast(r),{x,y:oy,z}=r.ray.origin;
   if(!standard(r)){sheet.key=null;return y;}
   sheet.rows.push([x,oy,z,y??null]);return y;
  };
 }
 const sheet=(baked as Partial<Record<Id,Sheet>>)[id];
 if(!key||!sheet||sheet.key!==key)return cast;
 let i=0;
 return (r:T.Raycaster)=>{
  const row=sheet.rows[i++],{x,y,z}=r.ray.origin;
  if(!row||row.length!==4||(row[3]!==null&&!Number.isFinite(row[3]))||!standard(r)||row[0]!==x||row[1]!==y||row[2]!==z){i=sheet.rows.length;return cast(r);}
  if(import.meta.env.VITE_WR_MOBILE_VERIFY==='1'&&(cast(r)??null)!==row[3])throw Error('WR H3 '+id+' ground bake differs');
  if(import.meta.env.VITE_WR_MOBILE_TIMING==='1'&&i===sheet.rows.length)performance.mark('wr-h3-bake-'+id+'-'+i);
  return row[3]??undefined;
 };
}
