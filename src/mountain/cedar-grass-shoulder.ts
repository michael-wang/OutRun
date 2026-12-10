// Local trial on the outside of the post-gallery left-hand sweep.
export const CEDAR_GRASS_FROM=5818, CEDAR_GRASS_FULL=5852, CEDAR_GRASS_LAST=5928, CEDAR_GRASS_END=5966;
export const CEDAR_GRASS_EXTRA=1.50;
export const CEDAR_GRASS_BANDS=[
 [CEDAR_GRASS_FROM,CEDAR_GRASS_FULL,CEDAR_GRASS_LAST,CEDAR_GRASS_END,1.50],
 [6298,6330,6404,6444,1.45],
] as const;
export const cedarGrassEnabled=(import.meta.env.DEV||import.meta.env.PROD)&&(import.meta.env.VITE_SHOULDER_LAB==='1'||(import.meta.env.PROD||import.meta.env.VITE_WR_R13_BEATS==='1'));
function ease(t:number){const x=Math.min(1,Math.max(0,t));return x*x*(3-2*x);}
export function cedarGrassExtra(z:number,side:number){
 if(!cedarGrassEnabled||side<=0)return 0;
 for(const [from,full,last,end,extra] of CEDAR_GRASS_BANDS)if(z>=from&&z<=end)return extra*ease((z-from)/(full-from))*ease((end-z)/(end-last));
 return 0;
}
export function cedarGrassInner(z:number){return z>=6298&&z<=6444?.12:.42;}
export function cedarGrassContact(z:number,lateral:number,pavedHalf:number){
 const ext=cedarGrassExtra(z,lateral);
 return ext>0?ease(ext/.28)*ease((lateral-pavedHalf-cedarGrassInner(z))/(z>=6298&&z<=6444?.27:.38)):0;
}
