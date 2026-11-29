import {MathUtils} from 'three';
import type {createTrack} from './track';

type Sample=ReturnType<typeof createTrack>['sample'];
/** A constant-width road normal self-intersects beyond the radius of an inside bend.
 * Farther inland use the mean road normal over a wider interval. Terrain and planted
 * silhouettes must use the same projection. The travelling road frame is untouched. */
export function inlandPoint(sample:Sample,d:number,offset:number,p:ReturnType<Sample>){
 const v=p.position.clone().addScaledVector(p.right,offset);
 if(offset<=52)return v;
 const smooth=MathUtils.smoothstep;
 const inside=smooth(d,6300,6470)*(1-smooth(d,6730,7010))+smooth(d,7830,8140)*(1-smooth(d,8410,8700));
 const mix=Math.max(inside*smooth(offset,52,94),smooth(offset,130,235));
 if(mix===0)return v;
 const w=offset*1.55,lo=sample(d-w),hi=sample(d+w);
 // The open track clamps outside its endpoints. Extend the tangent so the outer
 // slope retains its width on approach to the finish instead of curling upward.
 const lead=Math.max(0,d+w-hi.challenge.start-hi.challenge.offset);
 const trail=Math.max(0,lo.challenge.start+lo.challenge.offset-d+w);
 const dx=hi.position.x-lo.position.x+lead*hi.tangent.x+trail*lo.tangent.x;
 const dz=hi.position.z-lo.position.z+lead*hi.tangent.z+trail*lo.tangent.z;
 v.x+=offset*mix*(-dz/(2*w)-p.right.x);
 v.z+=offset*mix*(dx/(2*w)-p.right.z);
 return v;
}
