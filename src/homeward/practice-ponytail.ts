// Player identity follows the boarding order. The team exits in reverse.
export const ponytailPlayer=4;
export const chestnut=0x472731;
type Oval=(color:number,x:number,y:number,z:number,w:number,h:number,d:number,tilt?:number,roll?:number)=>void;

// Both the seated mesh and the animated cast face +Z. A high tie at the
// back of the cap lets the tip sweep to the side opposite the bat sleeve.
export function ponytail(oval:Oval,sway:number,lift:number,seated=false){
 const scale=seated ? .9 : 1;
 for(const s of [-1,1]){
  oval(chestnut,.155*s,-.011,.067,.066*scale,.202*scale,.091,-.28,.125*s);
  oval(chestnut,.123*s,.047,.126,.095*scale,.074,.061,0,-.58*s);
 }
 oval(chestnut,-.042,.077,-.163*scale,.133,.122,.151);
 oval(0xff8526,-.07,.093,-.218*scale,.137,.128,.075,.31,.28);
 oval(0xffdb56,-.075,.099,-.232*scale,.137,.126,.05,.31,.28);
 // Follow the curve with overlapping, tapered locks. The seated tail curls
 // higher against the headrest. The moving tip lags the base of the ponytail.
 const segments=8,drop=(seated ? .168 : .244)-lift;
 let x=-.08,y=.101,z=-.242*scale;
 for(let i=1;i<=segments;i++){
  const t=i/segments,k=t*t;
  const u=-.08-.203*t+sway*k;
  const v=.101+.085*Math.sin(t*Math.PI*1.65)-drop*k;
  const w=-.242*scale-(.158+.31*lift)*Math.sin(t*2.18);
  const dx=u-x,dy=v-y,dz=w-z,r=.096+.056*Math.sin(t*Math.PI)-.058*k;
  oval(chestnut,(x+u)/2,(y+v)/2,(z+w)/2,r,Math.hypot(dx,dy,dz)+r*1.04,r,
       Math.atan2(dz,dy),-Math.atan2(dx,Math.hypot(dy,dz)));
  x=u;y=v;z=w;
 }
}
