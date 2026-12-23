// Test-only standard controller. Samples come from the route, never from the renderer.
// No position, time, or speed writes. The full-throttle comparator uses identical steering.
export function pilot(s,m,K,flat=false){
 const k=K[Math.round(s+m.speed*.17)]||0;
 let cap=96;
 for(let i=0;i<240;i+=5){
  const q=s+i,f=q>4200&&q<5000?.70:1;
  const c=Math.abs(K[Math.round(q)]||0);
  cap=Math.min(cap,Math.sqrt((c<.0035?23:c<.0055?37:49)*f*f/c+2*20*Math.max(0,i-18)));
 }
 const u=m.speed**2*k/((17+m.slideBlend*37)*(s>4200&&s<5000?.78:1))-2.8*m.heading-.063*m.lateral;
 const axis=Math.sign(u)*(.055+.945*Math.min(1,Math.abs(u))**(1/1.28));
 const brake=!flat&&m.speed>cap+.5?1:0,gas=flat||m.speed<cap-1?1:0;
 return {brake,gas,axis};
}
