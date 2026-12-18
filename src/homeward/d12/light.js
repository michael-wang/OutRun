import {touring} from '../../touring.ts'
import {Vector3,Vector4,MathUtils} from 'three'

// Homeward's direct light, environment and tree shadows are left in the standard shader.
// Only the soft fill and rim are art-directed. Normals follow morphing and skinning.
export function clothing(material){
 const time=new Vector4(),sun=new Vector3(0,1,0),lantern=new Vector3()
 material.customProgramCacheKey=()=> 'swallow-4d-cabin-1'
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{caSky:{value:time},caSun:{value:sun},caLamp:{value:lantern}})
  shader.vertexShader='attribute vec4 _cabin; varying vec4 caSurface;\n'+
   shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n caSurface=_cabin;')
  shader.fragmentShader='varying vec4 caSurface; uniform vec4 caSky; uniform vec3 caSun,caLamp;\n'+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float kind=floor(caSurface.x*255.+.5);
     bool hair=kind<2.5, silk=kind==4., skin=kind==3.;
     float gilt=float(kind==1.), jewel=float(kind==6.);
     float rain=caSky.x, hour=caSky.y, portLight=caSky.z;
     float occ=caSurface.y*caSurface.w;
     roughnessFactor=caSurface.z-(hair?.085:.025)*rain;
    `)
    .replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     metalnessFactor=.52*jewel;
    `)
    .replace('#include <opaque_fragment>',`
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     vec3 V=normalize(vViewPosition);
     float horizon=.5+.5*N.y;
     float edge=1.-clamp(dot(normal,V),0.,1.);
     float fres=edge*edge;
     float towards=dot(N,caSun);
     float lightSide=smoothstep(-.32,.9,towards);
     float warm=hour*(1.-portLight)*(1.-rain);
     vec3 day=mix(vec3(.93,.95,1.07),vec3(1.,.76,.56),warm);
     vec3 sky=mix(day,vec3(.51,.72,1.19),rain);
     sky=mix(sky,vec3(.44,.49,.91),portLight);
     vec3 bounced=mix(vec3(.27,.22,.22),sky*(.43+.13*horizon),horizon);
     vec3 rim=mix(sky,vec3(1.,.61,.22),warm);
     float sheen=(hair?.19:(silk?.139:(skin?.047:.078)))+jewel*.47;
     float border=fres*(.43+.57*horizon);
     float fibre=hair?pow(max(0.,1.-abs(N.y-.37)),6.):0.;
     vec3 albedo=diffuseColor.rgb;
     vec3 under=albedo*(bounced+day*.19*lightSide*(1.-rain)*(1.-portLight));
     vec3 reflection=sky*(sheen*fibre*.43+.025*horizon*horizon)+rim*sheen*border;
     vec3 honey=mix(vec3(.58,.24,.11),vec3(1.,.51,.12),gilt);
     float backlit=smoothstep(-.76,.28,towards);
     vec3 glow=honey*warm*backlit*(border*(.16+.69*gilt)+.085*gilt*horizon);
     vec3 city=caLamp*(albedo*(.35+.64*horizon)+border*(hair?.42:.22)+jewel*.28);
     if(kind==8.)reflection*=.19;
     if(kind==5.)reflection*=.45;
     if(skin)under+=vec3(.062,.021,.011)*lightSide;
     outgoingLight=(outgoingLight+under+reflection+glow+city)*(1.-occ);
     #include <opaque_fragment>`)
 }
 return (direction,look,cloud,bulbs)=>{
   sun.copy(direction);lantern.copy(bulbs)
   time.set(Math.max(look?.storm.value||0,cloud.rain*.87),look?.dusk.value||0,look?.journey.value.w||0,cloud.wet)
 }
}

// Mirror both lamp centres across the banked road. Project from the real moving camera,
// then broaden the two highlights along the reflection direction using the road grain.
export function twinSunset(mat,shell){
 const left=new Vector4(),right=new Vector4(),axis=new Vector4()
 const rear=new Vector3(),up=new Vector3(),pos=new Vector3(),eye=new Vector3(),projected=new Vector3()
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey,signature=key.call(mat)
 mat.customProgramCacheKey=()=>signature+'-twin-sunset-1'
 mat.onBeforeCompile=function(shader,renderer){
   before.call(this,shader,renderer)
   Object.assign(shader.uniforms,{tlLeft:{value:left},tlRight:{value:right},tlAxis:{value:axis}})
   if(!shader.uniforms.grit||!shader.uniforms.film)throw Error('Unavailable wet-road material')
   shader.fragmentShader=`
    uniform vec4 tlLeft,tlRight,tlAxis;
    float tlPrint(vec2 ground, vec4 lamp,vec2 gritMix){
      vec2 delta=ground-lamp.xy;
      vec2 along=lamp.zw-lamp.xy;
      float len=max(.001,length(along));
      along/=len;
      float z=dot(delta,along);
      float cutoff=smoothstep(-.36,.06,dot(delta,tlAxis.xy));
      float x=dot(delta,vec2(-along.y,along.x))+.076*gritMix.x;
      float width=.137+.072*abs(z-len);
      float dx=x/width;
      float dz=(z-len+.23*gritMix.y)/(.56+.59*len);
      float core=1./(1.+dx*dx+dz*dz);
      float spill=1./(1.+x*x*20.+z*z*2.4);
      return cutoff*(core*core+.21*spill*spill);
    }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(film>.001 && tlAxis.z>.001){
      vec2 ground=vRoadWorld.xz;
      vec2 away=ground-.5*(tlLeft.xy+tlRight.xy);
      float radius2=dot(away,away);
      if(radius2<14.){
        vec2 ripple=texture2D(grit,vec2(vRoad.y,vRoad.x-16000.)*vec2(.54,1.12)).rg-.5;
        float shine=tlPrint(ground,tlLeft,ripple)+tlPrint(ground,tlRight,ripple);
        float scatter=clamp(.85+1.5*ripple.y+.53*ripple.x,.23,1.6);
        float glow=shine*scatter*tlAxis.z*smoothstep(0.,.64,film)*(1.-smoothstep(6.,14.,radius2));
        outgoingLight+=vec3(.79,.018,.005)*glow+vec3(.37,.065,.004)*glow*glow;
      }
    }
    #include <opaque_fragment>`)
 }
 mat.needsUpdate=true
 function project(out,x,height){
   pos.set(x,touring?.555:.651,touring?1.86:2.359).applyMatrix4(shell.matrixWorld).sub(shell.parent.position)
   const h=pos.dot(up)+.05
   projected.copy(pos).addScaledVector(up,-h)
   pos.copy(projected).add(shell.parent.position)
   projected.lerp(eye,h/(height+h)).add(shell.parent.position)
   out.set(pos.x,pos.z,projected.x,projected.z)
 }
 function update(camera,p,grade,brake,wet){
   axis.z=0
   if(wet<.001)return
   const c=Math.cos(p.h),s=Math.sin(p.h)
   up.set(-p.bank*c-grade*s,1,-p.bank*s+grade*c).normalize()
   shell.updateWorldMatrix(true,false)
   rear.set(0,0,1).transformDirection(shell.matrixWorld)
   eye.subVectors(camera.position,shell.parent.position)
   const height=Math.max(.01,eye.dot(up)+.05)
   eye.addScaledVector(up,-height)
   const facing=MathUtils.smoothstep(eye.dot(rear)/Math.max(.01,eye.length()),.02,.76)
   if(!facing)return
   axis.set(rear.x,rear.z,facing*(brake>.22?2.36:1),0)
   const offset=touring?.77:.792
   project(left,-offset,height);project(right,offset,height)
 }
 return {update,inspect:()=>({left:left.toArray(),right:right.toArray(),axis:axis.toArray()}),
  dispose(){mat.onBeforeCompile=before;mat.customProgramCacheKey=key;mat.needsUpdate=true}}
}
