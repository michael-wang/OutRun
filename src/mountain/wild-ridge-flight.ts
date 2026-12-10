import * as T from 'three';

type P=readonly [number,number,number];
const shade=new T.Color();
const positions:number[]=[],colors:number[]=[];
function face(a:P,b:P,c:P,col:number){
 shade.setHex(col);
 for(const p of [a,b,c]){positions.push(...p);colors.push(shade.r,shade.g,shade.b);}
}

// Mountain raptor silhouette: rounded breast, narrow pale throat, separated
// primaries and forked tail. +Z is the direction of travel.
for(const sign of [-1,1]){
 const p=(x:number,y:number,z:number):P=>[x*sign,y,z];
 const back=p(0,.093,.19), breast=p(0,-.108,.17), shoulder=p(.137,.025,.17);
 const tailRoot=p(.074,.008,-.29), fork=p(.14,-.025,-.53), notch=p(0,.005,-.42);
 const head=p(.055,.071,.404),beak=p(0,.039,.50),neck=p(0,.104,.389);
 face(back,shoulder,head,0x6c5941);face(head,shoulder,breast,0xab956f);
 face(neck,head,back,0x8d795b);face(neck,beak,head,0x9d875c);face(head,beak,breast,0x706957);
 face(back,tailRoot,shoulder,0x534332);face(shoulder,tailRoot,breast,0x73614e);
 face(back,notch,tailRoot,0x624f3d);face(notch,fork,tailRoot,0x483e34);
 const wingRoot=p(.108,.066,.18), elbow=p(.39,.12,.16), sleeve=p(.64,.10,.052);
 const armpit=p(.34,.048,-.25), coverts=p(.60,.047,-.23);
 face(back,elbow,wingRoot,0x826d51);face(wingRoot,elbow,armpit,0x736045);
 face(wingRoot,armpit,tailRoot,0x675441);
 face(elbow,sleeve,coverts,0x68553e);face(elbow,coverts,armpit,0x78654d);
 const edges=[p(.68,.083,.048),p(.83,.061,.028),p(.93,.034,-.044),p(1.03,.006,-.13),p(1.01,-.018,-.218),p(.95,-.022,-.255),p(.87,-.029,-.288),p(.77,-.031,-.315),p(.67,-.034,-.327)];
 for(let i=0;i<edges.length-1;i++)face(i<3?sleeve:coverts,edges[i],edges[i+1],i<2?0x534434:i%2?0x3e332b:0x4a3b31);
 face(sleeve,edges[2],coverts,0x503e30);
 face(coverts,edges.at(-1)!,armpit,0x554638);
}
export const ridgeKite={positions:new Float32Array(positions),colors:new Float32Array(colors)};

const smooth=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};

/** Deliberate flap bursts, not a looped idle at constant RPM. Phases are
 * periodic within a burst; easing returns the wrist to its loaded glide. */
export function ridgeWingPose(time:number,i:number,reducedMotion=false){
 const burst=(time+i*.27)%(2.85+(i%3)*.32);
 const engaged=smooth(burst/.17)*smooth((1.26+(i%2)*.21-burst)/.28);
 const phase=time*(13.0+(i%4)*1.08)+i*.93;
 const wave=Math.sin(phase);
 const amplitude=reducedMotion?.26:1;
 const bend=.11+amplitude*engaged*(wave*.63-.04);
 const wrist=.09+amplitude*engaged*(Math.sin(phase-.42)*.19-.03);
 const sweep=.025+amplitude*engaged*(.042+.108*Math.max(0,-wave));
 return [bend,wrist,sweep] as const;
}
