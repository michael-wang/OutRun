const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,k)=>{const t=Math.max(0,Math.min(1,(k-a)/(b-a)));return t*t*(3-2*t);};
// A narrow roadside saddle outside the drivable/guardrail envelope. The road geometry is never changed.
export function summitPatch(positions,rows){
 let modified=0,maxChange=0,minDist=Infinity;
 const rr=rows.filter(r=>r.z>=620&&r.z<=825);
 for(let i=0;i<positions.length;i+=3){
  const x=positions[i], y=positions[i+1],z=positions[i+2];
  if(z<641||z>820||x< -856||x> -684)continue;
  let sq=1e15,u=0,k=0;
  for(let j=0;j<rr.length-1;j++){
   const a=rr[j],b=rr[j+1],dx=b.x-a.x,dz=b.z-a.z;
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
   const d=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2;
   if(d<sq){sq=d;u=t;k=j;}
  }
  const a=rr[k],b=rr[k+1],az=mix(a.z,b.z,u), ax=mix(a.x,b.x,u),ay=mix(a.y,b.y,u);
  if(x<=ax||sq<=10.25**2||sq>59**2)continue;
  // A low grass berm gives way to a shallow raised viewing shelf with a downslope outer tie-in.
  const m=Math.sqrt(sq), f=smooth(10.25,15.9,m)*(1-smooth(40,58,m))*smooth(651,680,az)*(1-smooth(755,804,az));
  if(f<1e-6)continue;
  const shelf=458.5-.147*(az-688) + .008*(m-23), near=ay+.10+(m-10)*.11;
  const goal=mix(near,shelf,smooth(15,20.0,m));
  const dy=Math.max(-7,Math.min(6,goal-y))*f;
  if(Math.abs(dy)<1e-5)continue;
  positions[i+1]=y+dy;modified++;minDist=Math.min(minDist,m);maxChange=Math.max(maxChange,Math.abs(dy));
 }
 return {modified,minDist,maxChange};
}
export function refineSummit(data,{point,at,dist,structure,round}){
 data.lookout=[];data.signposts=[];
 const park=structure('lookout',699,-26,11.3,30);
 const terrace=structure('lookout',727,-23.7,12.0,26);
 const ridgeEnd=structure('lookout',773,-18.7,8.1,16); if(!park||!terrace||!ridgeEnd)throw Error('Summit bay lost roadway clearance');
 const marker=(z,l,label,w)=>{const p=point(z,l);const r=at(z);if(dist(p[0],p[2])<10.0)throw Error('Summit marker clearance');return {p:p.map(round),yaw:-r.heading-.33,label,w};};
 data.signposts.push(marker(673,-16.5,'pass',6.6),marker(717,-14.8,'park',4.8));
 data.walk=[];for(let z=705;z<=717;z+=1.8){
  const p=point(z,-22),q=point(z,-25.5);p[1]+=.13;q[1]+=.13;
  data.walk.push([...p,...q].map(round));
 }
 data.walkLedge=[];
 for(let z=748;z<=776;z+=1.5){
  const p=point(z,-21.3),q=point(z,-24.1);p[1]+=.12;q[1]+=.12;
  data.walkLedge.push([...p,...q].map(round));
 }
 // Keep the view of the human activity open; do not touch the downstream forest belt.
 const pocket=point(712,-23);
 for(const kind of ['tree','sedge','dwarf','slate'])data[kind]=data[kind].filter(p=>Math.hypot(p[0]-pocket[0],p[2]-pocket[2])>(kind==='tree'?34:19));
}
