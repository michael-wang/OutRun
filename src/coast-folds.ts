// Authored strike and dip, in track metres. The same cross-section is sampled
// by the road worker and by object placement. There are no separate hill meshes.
function ramp(x:number){const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);}
/** Two eroded ribs on the existing Kenting reveal slope. They finish below
 * the old crest and taper into the verge. Both samples use physical metres. */
export function kentingCut(x:number,d:number,face=false){
 const s=d-4350,envelope=ramp(s/67)*ramp((4750-d)/83)*ramp((x-20)/11)*ramp((112-x)/25);
 if(!envelope)return 0;
 const toe=36+.034*s+5.6*Math.sin(s/49),y=x-toe;
 const lower=ramp((y+8)/9)*(1-ramp((y-6)/13));
 const upper=ramp((y-14)/12)*(1-ramp((y-29)/17));
 const gully=ramp(1-Math.abs((s+.64*y)-124)/35);
 const spur=.76+.18*Math.cos((s+.4*y)/44)+.07*Math.sin(s/14);
 if(face)return envelope*(1-.91*gully)*spur*(lower*.91+upper*.76);
 return envelope*(spur*(2.6*lower+2.1*upper)-gully*3.4*ramp((y+4)/15));
}
// Section-specific bedding rises inland and pitches along strike. Elevation and
// exposed stone use the same signed distance to the scarp lip. Low collars
// taper into the road shoulder; drainage notches cut across several beds.
const scarps=[
 {a:325,b:935,toe:43,h:37,run:32,phase:.8},
 {a:1710,b:2310,toe:20,h:64,run:36,phase:2.1},
 {a:2400,b:3060,toe:24,h:48,run:31,phase:4.6},
 {a:3880,b:4600,toe:28,h:79,run:45,phase:1.2},
 {a:8190,b:9020,toe:20,h:76,run:37,phase:3.4},
] as const;
export function coastalFold(x:number,d:number,face=false){
 if(x<=16||x>=310)return 0;
 const f=scarps.find(q=>d>q.a&&d<q.b);if(!f)return 0;
 const s=d-f.a,t=s/(f.b-f.a),phase=f.phase;
 const env=ramp(t/.17)*ramp((1-t)/.23)*ramp((x-16)/11)*ramp((310-x)/88);
 const local=s+.7*x;
 const notch=(at:number,span:number)=>ramp(1-Math.abs(local/(f.b-f.a)-at)/span);
 const incision=1-.82*notch(.45,.115)-.59*notch(.78,.081);
 const toe=f.toe+7*Math.sin(s/76+phase)+4*Math.sin(s/31+phase);
 const u=x-toe, cap=f.h*(.77+.18*Math.cos(local/105+phase)+.09*Math.cos(s/40));
 const tilt=.12*s+2.1*Math.sin(s/64);
 // Plane intersections produce sloping brows interrupted by transverse gullies.
 const jointAxis=s+.61*u;
 const joint=Math.abs(((jointAxis/61+phase+.105*Math.sin(s/83))%1+1)%1-.52);
 const split=Math.max(0,1-joint/.109);
 const plane=u+6*Math.sin(tilt/11+phase)-split*(5+2*Math.cos(s/52));
 const terrace=(lo:number,w:number)=>{
  const v=Math.max(0,Math.min(1,(plane-lo)/w));
  return .69*v+.31*ramp(v);
 };
 const grassDip=1-.38*ramp((u-42)/67);
 // Fractures cross the bedding. A rib narrows and lowers into each side
 // valley instead of sustaining a uniform vertical wall beside the road.
 const drainage=.26+.74*ramp(Math.abs(Math.sin((s+.95*u)/108+phase))/.68);
 const lip=.5+.5*Math.sin((s-.38*u)/23+phase);
 const rock=(terrace(-2,10)*(1-terrace(10,6))+.91*terrace(f.run,9)*(1-terrace(f.run+11,8)));
 if(face)return Math.min(1,env*incision*(rock+.43*terrace(-7,12)*(1-terrace(f.run+20,22)))*(.72+.28*drainage));
 return env*incision*cap*grassDip*drainage*(1-.17*split)*(.94+.09*lip)*(.14*terrace(-13,20)+.35*terrace(-1,10)+.11*terrace(12,24)+.43*terrace(f.run,12)+.15*terrace(f.run+27,35));
}
// A wave-cut bench has low flat treads and short steep risers. Its crest
// follows the same tide line as the offshore mask, including the tidal slots.
export function tidalReach(d:number){
 return Math.max(ramp((d-1230)/150)*ramp((2540-d)/220),
  ramp((d-7970)/120)*ramp((8810-d)/160),.8*ramp((d-230)/90)*ramp((840-d)/150));
}
/** Sandy leisure pockets exclude the intertidal rock bench and its approaches. */
export function allowsBeachLeisure(station:number){
 return tidalReach(station)<.04;
}
// Two sea-facing ribs make up a single tilted promontory. The ridge and
// coastline share the same longitudinal envelope, fading through tidal slots.
function reefNose(d:number){
 const lobe=(centre:number,span:number)=>ramp(1-Math.abs(d-centre)/span);
 return lobe(1865,155)+.62*lobe(2040,73)+.78*lobe(8270,145)+.44*lobe(8440,76);
}
export function strikeShoreWidth(d:number){
 return 26+32*reefNose(d)+11*Math.sin(d/90+.7)+6*Math.sin(d/37)+
  12*ramp(1-Math.abs(Math.sin(d/122)-.24)/.21);
}
export function tidalGround(x:number,d:number,shore:number,dry:number,base:number){
 if(x>=-13||x<=shore)return base;
 const blend=tidalReach(d);if(!blend)return base;
 const t=(x-shore)/(-13-shore),w=Math.sin(d/63)*.047+.022*Math.sin(d/19);
 const notch=ramp(1-Math.abs(Math.sin(d/73+t*.52)-.46)/.23);
 const j=(edge:number,width:number)=>ramp((t-edge-w)/width);
 const shelf=.075*t+.17*j(.08,.09)+.24*j(.33,.10)+.33*j(.57,.105)+.18*j(.79,.15);
 const crown=ramp((t-.13)/.16)*(1-ramp((t-.46)/.30));
 // Bedding sweeps diagonally through the foreshore. Narrow joints cut back to
 // the tread, while thicker cap rock survives on two offset headland noses.
 const strike=(d+.58*x)/35+.11*Math.sin(d/86);
 const joint=Math.abs((strike-Math.floor(strike))-.37);
 const notchDepth=ramp(1-joint/.115);
 const ribPhase=t*5.25+(d-1800)*.0052+.32*Math.sin(d/69);
 const rib=ribPhase-Math.floor(ribPhase);
 const weatheryCap=ramp(rib/.19)*(1-ramp((rib-.52)/.42));
 const ledges=reefNose(d)*ramp(t/.12)*ramp((1-t)/.25);
 const brokenBed=ledges*(weatheryCap*(3.3-1.5*t)-notchDepth*(2.1+1.5*weatheryCap));
 const v=-5+brokenBed+(dry+5)*(shelf*(1-.73*notch)+notch*.73*t*t)
  +reefNose(d)*crown*(6.2-2.6*notch-1.8*notchDepth)*(1+.09*Math.sin(d/23));
 return base+(v-base)*blend*ramp((t)/.045)*ramp((1-t)/.06);
}

/** Foothill noses grow out of the inland slope. Each has an open approach and a gully between faces.
 * Near the beach and harbour the inland shelf stays low enough to protect the seaward sightline. */
const vergeCuts=[
 {from:1740,to:2510,crest:9,run:35,phase:.6},
 {from:3860,to:4640,crest:13,run:38,phase:2.2},
 {from:8150,to:9000,crest:15,run:44,phase:1.3},
];
export function inlandSpur(x:number,d:number,face=false){
 if(x<17||x>=113)return 0;
 const cut=vergeCuts.find(c=>d>c.from&&d<c.to);
 if(!cut)return 0;
 const along=d-cut.from,phase=cut.phase;
 const end=ramp(along/75)*ramp((cut.to-d)/85);
 const toe=21+5*Math.sin(along/89+phase)+3*Math.sin(along/41-phase);
 const u=x-toe,drain=ramp((Math.abs(Math.sin(along/99+phase))-.10)/.61);
 if(face){
  const low=ramp((u+1)/3)*(1-ramp((u-8)/9));
  const shoulder=ramp((u-cut.run*.63)/6)*(1-ramp((u-cut.run*.90)/7));
  return end*drain*Math.max(low,.85*shoulder);
 }
 const tread=.42*ramp(u/6)+.18*ramp((u-10)/17)+.40*ramp((u-cut.run*.74)/10);
 return cut.crest*end*drain*tread*ramp((112-x)/53)*(.76+.24*Math.cos((along+u*.9)/58+phase));
}
