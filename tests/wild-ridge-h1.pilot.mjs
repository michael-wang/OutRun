// Test-only standard controller. Samples come from the route, never from the renderer.
// No position, time, or speed writes. The full-throttle comparator uses identical steering.
export function pilot(s,m,K,flat=false,pace=1){
 const k=K[Math.round(s+m.speed*.17)]||0;
 let cap=96;
 for(let i=0;i<240;i+=5){
  const q=s+i,f=q>4200&&q<5000?.70:1;
  const c=Math.abs(K[Math.round(q)]||0);
  const target=c>.006&&f===1?pace:1;
  cap=Math.min(cap,Math.sqrt((c<.0035?23:c<.0055?37:49)*f*f*target*target/c+2*20*Math.max(0,i-18)));
 }
 const u=m.speed**2*k/((17+m.slideBlend*37)*(s>4200&&s<5000?.78:1))-2.8*m.heading-.063*m.lateral;
 const axis=Math.sign(u)*(.055+.945*Math.min(1,Math.abs(u))**(1/1.28));
 const brake=!flat&&m.speed>cap+.5?1:0,gas=flat||m.speed<cap-1?1:0;
 return {brake,gas,axis};
}

// Test a driver who uses the width. Pre-position outside each sharp entry,
// aim across the inside, then unwind. Only change the controller's target
// and let the standard vehicle dynamics determine the actual trajectory.
export function racingPilot(turns,isSharp){
 const target=new Float64Array(12200);
 function ease(a,b,s){
  const t=Math.max(0,Math.min(1,(s-a)/(b-a)));
  return t*t*(3-2*t);
 }
 for(const [center,length,angle] of turns){
  if(!isSharp(length,angle))continue;
  const q=center-length/2;
  for(let s=Math.floor(q)-320;s<center+length/2+120;s++){
   const outside=ease(q-320,q-182,s)*(1-ease(q-188,q-50,s));
   const inside=ease(q-148,center-42,s)*(1-ease(center-32,center+length/2+36,s));
   target[s]+=Math.sign(angle)*(6*inside-7*outside);
  }
 }
 return (s,m,K,flat=false)=>{
  const lateral=m.lateral-target[Math.round(s)];
  return pilot(s,{...m,lateral},K,flat,1.2);
 };
}
