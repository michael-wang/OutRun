import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {RivalPaint} from './rival';

export const falconPaints={red:0xf32118,silver:0xbcc9d5} as const;
type P=[number,number,number];
const box=(x:number,y:number,z:number,w:number,h:number,d:number)=>new T.BoxGeometry(w,h,d).translate(x,y,z);
function ribbon(rows:P[][]){
 const g=new T.BufferGeometry(),indices:number[]=[],n=rows[0].length;
 g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
 for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){
  const k=i*n+j;
  indices.push(k-n-1,k-1,k,k-n-1,k,k-n);
 }
 g.setIndex(indices);g.computeVertexNormals();return g;
}
const strip=(points:P[],height:number)=>ribbon(points.map(([x,y,z])=>[[x,y,z],[x,y+height,z]]));
const pipe=(points:P[],radius:number)=>new T.TubeGeometry(
 new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),points.length*4,radius,6);
const metal=(color:number,roughness=.36,metalness=.27)=>
 new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});

// Falcon GT. Local -Z is the nose. Stations describe half-width, shoulder and
// bonnet heights. The lower edge of the flank follows the two wheel openings.
const stations=[
 [-2.38,.81,.42,.49],[-2.2,1.01,.56,.59],[-1.94,1.086,.76,.66],
 [-1.43,1.105,.894,.73],[-1.02,1.07,.827,.774],[-.58,1.023,.774,.80],
 [.06,1.012,.778,.809],[.77,1.102,.864,.837],[1.44,1.15,.991,.854],
 [1.96,1.117,.923,.867],[2.27,1.034,.891,.878],[2.36,.933,.863,.864],
];
const axles=[-1.43,1.44];
function section(z:number){
 const i=stations.findIndex(row=>row[0]>=z);
 if(i<=0)return stations[i<0?stations.length-1:0];
 const a=stations[i-1],b=stations[i],p=stations[Math.max(0,i-2)],q=stations[Math.min(i+1,stations.length-1)];
 const d=b[0]-a[0],t=(z-a[0])/d;
 return a.map((v,j)=>T.MathUtils.lerp(v,b[j],t*t*(3-2*t))+
  d*t*(1-t)*((1-t)*(b[j]-p[j])/(b[0]-p[0])-t*(q[j]-v)/(q[0]-a[0])));
}

export function falcon(){
 const root=new T.Group();root.name='隼 GT';
 const paint=metal(falconPaints.silver,.23,.32),glass=metal(0x0d1f2b,.16,.42);
 const carbon=metal(0x171d26,.54,.17),alloy=metal(0xc7c2b5,.26,.56);
 const rear=new T.MeshBasicMaterial({color:0xff3025,side:T.DoubleSide});
 const led=new T.MeshBasicMaterial({color:0xe4fbff,side:T.DoubleSide});
 // A sky band in the lacquer travels over the arch as the viewing angle changes.
 // Both finishes share the same neutral clear coat and tinted shadow fill.
 for(const mat of [paint,glass]){
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float grazing=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    vec3 skylight=mix(vec3(.96,.94,.87),vec3(.24,.48,.77),smoothstep(.08,.6,ray.y));
    outgoingLight+=skylight*(.041+.39*grazing)*smoothstep(-.055,.075,ray.y);
    outgoingLight+=vec3(.14,.13,.11)*exp(-55.*abs(ray.y-.12));
    #include <opaque_fragment>`);
  };
 }
 type Parts=T.BufferGeometry[];
 const shell:Parts=[],windows:Parts=[],dark:Parts=[],bright:Parts=[],tails:Parts=[],lights:Parts=[];
 function batch(name:string,parts:Parts,material:T.Material){
  for(const g of parts)g.deleteAttribute('uv');
  const mesh=new T.Mesh(mergeGeometries(parts)!,material);
  for(const g of parts)g.dispose();
  mesh.name=name;root.add(mesh);return mesh;
 }
 const sections=Array.from({length:121},(_,i)=>section(-2.38+4.74*i/120));
 for(const axle of axles)for(const sign of [-1,1]){
  for(const dz of [.425,.426,.43])sections.push(section(axle+sign*dz));
 }
 sections.sort((a,b)=>a[0]-b[0]);
 const rows=sections.map(([z,w,b,h]):P[]=>{
  const offset=Math.min(...axles.map(a=>Math.abs(z-a)));
  const low=offset<=.425?.391+Math.sqrt(.425**2-offset**2):.185;
  return [[0,h,z],[w*.53,h-.022,z],[w*.71,h+(b-h)*.54,z],
   [w*.84,b+.008,z],[w*.935,b-.011,z],[w*.987,b-.052,z],[w,Math.max(low,b-.116),z],
   [w-.012,T.MathUtils.lerp(low,b,.34),z],[w-.048,low,z]];
 });
 // End caps follow the shoulder contours. Carve out the belt around each wheel.
 for(const side of [-1,1]){
  const mirror=([x,y,z]:P):P=>[side*x,y,z];
  shell.push(ribbon(rows.map(row=>row.map(mirror))));
  for(const end of [rows[0],rows.at(-1)!]){
   shell.push(ribbon(end.map(p=>[mirror(p),mirror([0,.19,p[2]])])));
  }
  for(const axle of axles){
   const arch=Array.from({length:33},(_,i):P[]=>{
    const a=i*Math.PI/32,z=axle+.425*Math.cos(a),w=section(z)[1],y=.391+.425*Math.sin(a);
    return [[side*(w-.044),y,z],[side*(w-.31),y,z]];
   });
   dark.push(ribbon(arch));
   shell.push(pipe(arch.map(a=>a[0]),.017));
  }
  // Flush rockers, upward-cut side intake, mirror on a black stalk.
  dark.push(strip([[side*1.038,.145,-.995],[side*1.029,.135,.36],[side*1.08,.162,.97]],.082));
  dark.push(ribbon([[[side*1.016,.28,-.41],[side*1.016,.292,-.41]],
   [[side*1.053,.25,.44],[side*1.068,.633,.44]],[[side*1.095,.33,.755],[side*1.11,.737,.755]]]));
  shell.push(pipe([[side*1.02,.292,-.46],[side*1.07,.235,.445],[side*1.113,.365,.79]],.022));
  bright.push(box(side*1.047,.73,.325,.019,.023,.158));
  dark.push(pipe([[side*.85,.828,-.631],[side*1.107,.976,-.554]],.025));
  shell.push(new T.SphereGeometry(1,12,8).scale(.147,.057,.079).translate(side*1.118,.986,-.568));
  // Black canopy with a continuous header, falling into the finned engine cover.
  const canopy=[
   [-1.16,.61,.75,.736],[-.975,.819,.834,.768],[-.63,.88,1.058,.78],
   [-.23,.88,1.251,.788],[.035,.865,1.305,.794],[.51,.85,1.287,.81],
   [.79,.813,1.215,.835],[1.18,.764,1.055,.874],[1.65,.675,.859,.845],
  ].map(([z,w,top,base]):P[]=>[[0,top,z],[.64*w,top-.021,z],[.803*w,top-.066,z],[w,base,z]]);
  windows.push(ribbon(canopy.map(row=>row.map(mirror))));
  shell.push(pipe(canopy.slice(1).map(row=>mirror(row[2])),.032));
  shell.push(ribbon([[[.68,1.208,.58],[.846,.814,.57]],[[.624,1.16,.81],[.93,.901,.99]],
   [[.61,1.008,1.26],[.988,.981,1.44]],[[.602,.873,1.87],[.91,.93,1.872]]].map(row=>row.map(p=>mirror(p as P)))));
  // Thin twin front blades and the boomerang light signature on the tail.
  const nose:P[]=[[.418,.397,-2.391],[.755,.397,-2.391],[.819,.405,-2.379],[.951,.46,-2.30],[1.02,.51,-2.205],[1.07,.61,-2.064],[1.093,.691,-1.94]];
  dark.push(strip(nose.map(mirror),.067));
  lights.push(strip(nose.map(([x,y,z])=>mirror([x+.008,y+.019,z-.009])),.03));
  dark.push(strip([[.135,.213,-2.395],[.79,.217,-2.395],[.917,.234,-2.323],[1.02,.252,-2.2]].map(p=>mirror(p as P)),.128));
  for(let i=0;i<4;i++)bright.push(box(side*(.58+i*.052),.28,-2.403,.012,.102,.009));
  dark.push(strip([[0,.127,-2.41],[.84,.137,-2.41],[1.042,.15,-2.21]].map(p=>mirror(p as P)),.059));
  const tail:P[]=[[0,.531,2.368],[.73,.52,2.368],[.933,.576,2.368],[1.05,.602,2.28],[1.092,.625,2.2],[1.125,.655,1.961]];
  dark.push(strip(tail.map(mirror),.245));
  tails.push(strip([[.088,.694,2.38],[.73,.703,2.38],[.933,.767,2.38],[1.063,.79,2.28],[1.102,.81,2.2],[1.133,.846,1.96]].map(p=>mirror(p as P)),.046));
  tails.push(strip([[.57,.577,2.381],[.772,.597,2.381],[.93,.763,2.381]].map(p=>mirror(p as P)),.036));
  dark.push(strip([[0,.151,2.378],[.645,.159,2.378],[.736,.21,2.378],[.945,.206,2.378]].map(p=>mirror(p as P)),.234));
  for(const [radius,depth,parts] of [[.1,2.408,bright],[.084,2.416,dark]] as const){
   parts.push(new T.CylinderGeometry(radius,radius,.096,20).rotateX(Math.PI/2).translate(side*.821,.346,depth));
  }
  dark.push(box(side*.657,.918,2.179,.045,.128,.13));
 }
 // Floating aerofoil, centre brake lamp, vertical diffuser and stepped louvres.
 shell.push(ribbon([-1.07,-.83,-.53,0,.53,.83,1.07].map(x=>{
  const y=.968+.071*x*x;
  return [[x,y,2.079],[x,y+.043,2.307],[x,y+.011,2.314],[x,y-.019,2.097]];
 })));
 for(let i=0;i<5;i++)dark.push(box(0,1.052-i*.043,1.227+i*.103,1.205,.028,.079));
 for(let i=0;i<6;i++)dark.push(box(0,.207+i*.026,-2.39,.39,.017,.014));
 dark.push(box(0,.218,2.327,1.436,.21,.127),box(0,.232,0,1.64,.185,4.54));
 for(let i=-3;i<=3;i++)dark.push(box(.211*i,.211,2.314,.029,.199,.264));
 bright.push(box(0,.477,2.388,.355,.134,.015));
 dark.push(box(0,.477,2.397,.339,.117,.012));
 for(const side of [-1,1])bright.push(pipe([[0,.443,2.406],[.041*side,.485,2.406],[.127*side,.506,2.406]],.009));
 tails.push(box(0,.962,2.323,.502,.022,.018));
 batch('Body',shell,paint);batch('Canopy',windows,glass);batch('Carbon',dark,carbon);
 batch('Satin',bright,alloy);batch('Tail',tails,rear);batch('Daylight',lights,led);

 // One vertex-coloured wheel mesh shared at all four corners.
 const parts:Parts=[];
 function wheelPart(g:T.BufferGeometry,color:number){
  g.deleteAttribute('uv');
  const c=new T.Color(color),rgb=new Float32Array(g.getAttribute('position').count*3);
  for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
  g.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(g);
 }
 const disc=(r:number,w:number,x:number,c:number)=>wheelPart(new T.CylinderGeometry(r,r,w,40).rotateZ(Math.PI/2).translate(x,0,0),c);
 disc(.39,.273,0,0x16181a);disc(.319,.023,.137,0x272b30);disc(.241,.025,.143,0x5c6066);
 disc(.073,.047,.161,0xb38b53);
 wheelPart(new T.TorusGeometry(.301,.013,6,40).rotateY(Math.PI/2).translate(.156,0,0),0xcbd2d6);
 for(let i=0;i<5;i++)for(const side of [-1,1]){
  wheelPart(box(.164,.17,side*.034,.024,.268,.026).rotateX(i*Math.PI*.4+side*.155),0xdedcdc);
 }
 const rim=new T.Mesh(mergeGeometries(parts)!,new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.25}));
 for(const g of parts)g.dispose();
 const wheels:T.Mesh[]=[];
 for(const axle of axles)for(const side of [-1,1]){
  const wheel=rim.clone();wheel.position.set(side*(axle<0?.922:.966),.39,axle);
  wheel.scale.x=side;wheels.push(wheel);root.add(wheel);
 }
 const shadow=new T.Mesh(new T.CircleGeometry(1,28),new T.MeshBasicMaterial({color:0x080b12,opacity:.57,transparent:true,depthWrite:false}));
 shadow.scale.set(1.25,2.61,1);shadow.rotation.x=-Math.PI/2;shadow.position.y=-.01;
 root.add(shadow);
 function finish(color:RivalPaint){
  paint.color.setHex(falconPaints[color]);paint.emissive.copy(paint.color).multiplyScalar(.14);
 }
 function roll(distance:number,braking:boolean){
  for(const wheel of wheels)wheel.rotation.x=-distance/.39;
  rear.color.setHex(braking?0xff6855:0xff1f13);
 }
 return {root,finish,roll};
}
