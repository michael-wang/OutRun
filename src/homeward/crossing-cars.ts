import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {type Afterglow} from './afterglow';
import {reflectionLayer} from './shower';

// Five close passes. Bodies, glass, rubber and lamps share one opaque draw per vehicle.
// Finish ids: 0 matte, 1 painted, 2 tinted glass, 3 self-lit.
export function coachFinish(look:Afterglow){
 const material=new T.MeshLambertMaterial({vertexColors:true});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,look.uniforms);
  shader.vertexShader='attribute float finish; varying float coat;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n coat=finish;');
  shader.fragmentShader=look.radiance+'\nuniform vec3 westSun; varying float coat;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 V=normalize(vViewPosition);
   vec3 D=inverseTransformDirection(reflect(-V,normal),viewMatrix);
   vec3 c=mix(vec3(.035,.018,.041),horizonLight(D,westSun),smoothstep(-.145,.065,D.y));
   ${look.journey?`
   float lit=journey.x+journey.y;
   if(lit>0.)c=mix(c,chapterSky(D,westSun)*vec3(.65,.73,.84),lit);
   if(harbourLight>0.)c=mix(c,summer(D)*vec3(.71,.84,.89),harbourLight);`:''}
   float edge=pow(1.-max(0.,dot(V,normal)),3.);
   if(coat>2.5)outgoingLight=diffuseColor.rgb*1.6;
   else if(coat>1.5)outgoingLight=outgoingLight*.48+c*(.18+.49*edge);
   else if(coat>.5)outgoingLight+=c*(.052+.29*edge);
   #include <opaque_fragment>`);
 };
 return material;
}
export function coachwork(look:Afterglow){
 const material=coachFinish(look);
 return (kind:'car'|'van'|'bus',paint:number)=>{
  const pieces:T.BufferGeometry[]=[];
  const black=0x161622,rubber=0x24232a,metal=0xbcbabe,ink=0x172336,glass=0x243452;
  const bus=kind==='bus',van=kind==='van',small=kind==='car';
  const w=bus?1.23:van?.94:.91,l=bus?5.3:van?2.48:2.25;
  const h=bus?3.11:van?2.22:1.42,belt=bus?1.42:van?1.09:.86;
  const trim=paint===0xedce88?0x227277:0xe55438,body=van?0xfff0ce:paint;
  function add(g:T.BufferGeometry,c:number,coat:number,x:number,y:number,z:number,tilt=0,roll=0){
   const data=g.index?g.toNonIndexed():g;
   data.rotateX(tilt);data.rotateZ(roll);data.translate(x,y,z);
   const n=data.getAttribute('position').count,rgb=new Float32Array(3*n),color=new T.Color(c);
   for(let i=0;i<n;i++)color.toArray(rgb,i*3);
   data.setAttribute('color',new T.BufferAttribute(rgb,3));
   data.setAttribute('finish',new T.BufferAttribute(new Float32Array(n).fill(coat),1));
   pieces.push(data);
  }
  function panel(c:number,x:number,y:number,z:number,a:number,b:number,d:number,r=0,f=0,tilt=0,roll=0){
   add(r?new RoundedBoxGeometry(a,b,d,1,r):new T.BoxGeometry(a,b,d),c,f,x,y,z,tilt,roll);
  }
  const roofLength=small?2.58:l*2-.37,mid=small?.17:.06;
  const roofWidth=w*2-(small?.24:.10);
  panel(black,0,.32,0,2*w-.2,.23,l*2-.22,.1);
  panel(body,0,(belt+.25)/2,0,w*2,belt-.17,l*2,.16,1);
  panel(body,0,belt-.055,0,w*2-.028,.24,l*2-.025,.11,1);
  panel(ink,0,(h+belt)/2,mid,roofWidth,h-belt,roofLength,.18,1);
  panel(glass,0,(h+belt)/2,mid,roofWidth+.02,h-belt-.12,roofLength+.035,.14,2);
  panel(body,0,h-.025,mid,roofWidth-.015,.146,roofLength,.073,1);
  // Windscreen and sloping fastback.
  if(small){
   panel(glass,0,1.1,-1.29,1.48,.115,.9,.055,2,-.66);
   panel(glass,0,1.1,1.59,1.51,.112,.85,.052,2,.64);
   panel(body,0,.956,1.99,1.78,.10,.42,.047,1);
  }else{
   panel(body,0,(belt+h)/2,l-.12,w*2-.02,h-belt+.1,.25,.115,1);
   panel(ink,0,(belt+h)/2,l+.012,w*2-.22,h-belt-.16,.071,.034);
   panel(glass,0,(belt+h)/2,l+.052,w*2-.31,h-belt-.25,.029,.014,2,-.022);
   panel(trim,0,.82,l-.012,w*2-.06,.19,.06,0,1);
   panel(0xff3422,0,h-.127,l+.069,.58,.056,.022,0,3);
   panel(black,0,belt+.163,l+.078,.81,.027,.031,0,0,0,.086);
   panel(metal,0,h+.08,-.25,1.15,.15,bus?3.8:1.64,.063);
   for(let i=-2;i<=2;i++)panel(black,i*.16,h+.12,.58,.081,.06,.035);
  }
  panel(black,0,.338,l-.024,w*2,.168,.23,.068);
  panel(metal,0,.44,l+.051,w*1.86,.049,.05,.021,1);
  panel(ink,0,.625,l+.013,.68,.24,.044,.022);
  panel(0xe5e2d3,0,.63,l+.04,.45,.152,.023,0,1);
  for(let i=-3;i<=3;i++)panel(black,i*.052,.63,l+.054,.026,.052+.028*(i%2),.01);
  panel(metal,0,.805,l+.045,.145,.054,.047,.021,1);
  for(const t of [-1,1]){
   const x=t*(w-.21);
   panel(ink,x,.684,l-.002,.369,.199,.102,.049);
   for(const y of [.658,.728])panel(0xff3023,x,y,l+.054,.306,.04,.023,0,3);
   if(!small)panel(0xff4928,t*(w-.086),1.15,l+.018,.076,.75,.05,.018,3);
   panel(0xffebc0,x,.72,-l,.32,.12,.08,.033,3);
   panel(ink,t*(w+.065),belt+.177,-roofLength*.35,.25,.17,.179,.063,1);
   panel(black,t*w,.31,0,.026,.124,l*2-.47);
   if(!small){
    panel(trim,t*w,.818,0,.023,.19,2*l-.22,0,1);
    panel(0xffb135,t*w,.671,0,.024,.065,2*l-.22,0,1);
   }
   const panes=bus?7:van?3:2;
   for(let j=0;j<=panes;j++){
    const z=mid+(roofLength-.28)*(j/panes-.5);
    panel(j===0||j===panes?body:black,t*roofWidth/2,(h+belt)/2,z,.051,h-belt-.029,j===0||j===panes?.17:.079,.021,1);
    if(j<2&&!bus)panel(metal,t*(w+.018),belt-.092,z+.24,.046,.047,.188,.02,1);
   }
   for(const dir of [-1,1]){
    const z=l*(dir<0?-.648:.617),r=bus?.49:.342;
    function disc(c:number,x:number,d:number,len:number,f:number){
     add(new T.CylinderGeometry(d,d,len,20),c,f,t*x,r,z,0,Math.PI/2);
    }
    disc(black,w-.024,r+.049,.112,0);disc(rubber,w-.054,r,.211,0);
    disc(metal,w+.057,r*.668,.041,1);disc(ink,w+.081,r*.51,.018,0);
    disc(metal,w+.108,r*.21,.025,1);
    for(let a=0;a<Math.PI-.01;a+=Math.PI/5)panel(metal,t*(w+.096),r,z,.02,r*1.14,.039,0,1,a);
   }
  }
  const obj=new T.Group(),mesh=new T.Mesh(mergeGeometries(pieces),material);
  mesh.castShadow=mesh.receiveShadow=true;mesh.layers.enable(reflectionLayer);obj.add(mesh);
  return obj;
 };
}
