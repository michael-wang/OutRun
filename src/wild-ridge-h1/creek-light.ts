import * as T from 'three';
import {cloudField,hillMist} from './clouds';
import type {Daybreak} from './daybreak';
import {shingle} from './river-shingle';
import {currentAt,riverBed,streamAxis} from './ford';
import type {Land} from './land';

// Bake the sheltered tongues downstream of the wet boulders once. Texels
// are half a metre square, oriented along the river. Moving ripples in
// the surface shader break their edges without moving the source.
export function whitewater(){
 const w=2048,h=256,pixels=new Uint8Array(w*h);
 const map=new T.DataTexture(pixels,w,h,T.RedFormat);
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 function wake(s:number,x:number,r:number){
  if(r<.51)return;
  const [u,v]=currentAt(s,x),cx=w*.5+2*u,cy=h*.5+2*v;
  const width=.52+.73*r;
  for(let j=Math.max(0,Math.floor(cy-4*width));j<Math.min(h,cy+4*width);j++){
   for(let i=Math.max(0,Math.floor(cx-10*width));i<Math.min(w,cx+2*width);i++){
    const d=(cx-i-.5)*.5/width,t=(cy-j-.5)*.5/width;
    const lip=1-T.MathUtils.smoothstep(Math.hypot(d,t),.48,1.18);
    const edge=Math.abs(Math.abs(t+.18*Math.sin(d*1.48+s))-.5-.12*d);
    const trail=(1-T.MathUtils.smoothstep(edge,.06,.61))*(1-T.MathUtils.smoothstep(d,.34,4.83));
    const a=Math.max(lip,trail*T.MathUtils.smoothstep(d,-.51,.13));
    pixels[j*w+i]=Math.max(pixels[j*w+i],Math.round(a*255));
   }
  }
 }
 return {map,wake};
}

// The authored creek attribute follows the bend of the actual channel,
// including the westward turn at the outlet. Its third component is the
// contact value from riverBed. The surface stays on the driveable mesh.
export function creekLight(light:Daybreak,grain:T.Texture,wakes:T.Texture){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{
   seconds:{value:0},grainMap:{value:grain},pebbles:{value:shingle()},wakes:{value:wakes},
   weather:{value:light.weather},sunDirection:{value:light.sun}
  },
  vertexShader:`
   attribute vec3 flow;
   attribute vec4 shelf;
   centroid varying vec3 creek;
   centroid varying vec4 bar;
   centroid varying vec3 bank;
   void main(){
    creek=flow;bar=shelf;bank=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   centroid varying vec3 creek;
   centroid varying vec4 bar;
   centroid varying vec3 bank;
   uniform float seconds;
   uniform sampler2D pebbles;
   uniform sampler2D wakes;
   uniform sampler2D grainMap;
   ${cloudField}
   ${hillMist}
   void main(){
    vec3 eye=normalize(cameraPosition-bank);
    float dist=distance(cameraPosition,bank);
    vec2 uv=mat2(.84,.54,-.54,.84)*bank.xz;
    vec4 cloud=texture2D(grainMap,uv*.0091);
    vec4 mottled=texture2D(grainMap,uv*.085);
    float grit=texture2D(grainMap,uv*.294).b;
    float outer=smoothstep(-2.,3.,bar.x);
    float shoal=1.-smoothstep(0.,7.,abs(bar.y));
    float cover=smoothstep(.12,.94,creek.z);
    float surf=smoothstep(.014,.226,creek.z);
    float pools=smoothstep(.01,.4,bar.x);
    float rapids=max(smoothstep(4812.,4930.,bar.z),1.-smoothstep(4290.,4343.,bar.z))*pools;
    // Wave fronts advance down station, with a faster broken thread down
    // the centre. Two nested scales keep the glints long across the flow.
    float bend=creek.y*.28+1.36*cloud.r;
    vec2 current=vec2(creek.x+seconds*(2.66+1.33*rapids),creek.y);
    vec4 rolls=texture2D(grainMap,current*vec2(.081,.027)+.15*cloud.rg);
    vec4 tips=texture2D(grainMap,(current+vec2(.94*seconds,.061*seconds))*vec2(.226,.143)+.044*rolls.gr);
    vec2 slope=vec2(rolls.g+tips.r-1.,rolls.r+tips.g-1.);
    float near=1.-smoothstep(20.,116.,dist);
    vec2 shift=surf*near*slope*.16;
    // Two sizes of cobble mingle with fine silt. No parallel strips or
    // lane assignments. The troughs reflect the sky even on damp gravel.
    vec4 stones=texture2D(pebbles,(uv+shift)*.124);
    vec4 chips=texture2D(pebbles,(uv.yx-shift)*vec2(.307,.325));
    float bars=sin(.17*uv.x+.048*uv.y+4.4*cloud.r+.64*mottled.r);
    float packed=smoothstep(.28,.79,cloud.r+.25*bars+.16*outer);
    vec4 pebble=mix(chips,stones,.21+.76*packed);
    float fall=smoothstep(.46,.77,cloud.g+.29*shoal+.28*outer);
    float film=max(fall*.55,smoothstep(.0007,.086,creek.z));
    vec3 sand=mix(vec3(.43,.358,.261),vec3(.218,.226,.206),packed);
    vec3 gravel=mix(sand,pebble.rgb,.41+.44*packed);
    gravel+=vec3(.088,.082,.074)*pebble.a;
    gravel*=(.76+.52*mottled.g+.51*(grit-.5)+.26*bars)*(.97-.45*film);
    gravel*=mix(vec3(.79,.84,.94),vec3(1.32,1.146,.95),weather.y);
    gravel*=mix(1.,.62,outer);
    float az=dot(normalize(sunDirection.xz),normalize(-eye.xz));
    float sun=pow(max(az,0.),13.)*weather.y;
    float bounce=.16+.84*pow(1.-max(eye.y,0.),4.);
    gravel+=vec3(.123,.091,.058)*sun*bounce*(.5+film)*smoothstep(.32,.68,mottled.g);
    // Shallow, transparent water over the gravel fan, darker pools in the
    // side channels. The sky reflection breaks up in the faster parts.
    float depth=clamp(.52*cover+.46*pools+.42*(cloud.g-.5)-.21*pebble.w,0.,1.);
    vec3 clear=mix(vec3(.077,.326,.29),vec3(.012,.112,.146),depth);
    vec3 submerged=pebble.rgb*vec3(.53,1.03,.93)+vec3(.024,.13,.136);
    vec3 water=mix(submerged,clear,.26+.72*depth);
    float ripple=slope.x*.42+slope.y*.14+.38*(rolls.r-.5);
    float wavePhase=3.6*current.x+2.4*sin(bend)+18.35*rolls.r+2.17*sin(current.y*2.6);
    float band=sin(wavePhase)*.47+clamp((tips.g+rolls.g-1.)*1.6,-.76,.76);
    float waves=1.-smoothstep(.21,1.39,fwidth(current.x)+fwidth(current.y));
    float fresnel=pow(clamp(1.-abs(eye.y+ripple*waves),0.,1.),3.4);
    vec3 reflected=mix(vec3(.044,.129,.156),vec3(.339,.572,.657),smoothstep(.32,.73,rolls.g+.14*band*waves));
    float sunPath=sun*pow(max(0.,1.-abs(eye.y-sunDirection.y+.52*ripple*waves)),7.);
    reflected=mix(reflected,vec3(.91,.85,.66),sunPath*.68);
    water=mix(water,reflected,.16+.51*fresnel);
    float catchLight=smoothstep(.60,.78,tips.r+.21*(rolls.g-.5)+.12*band);
    water+=vec3(1.,.84,.56)*sunPath*(.096+1.47*catchLight*waves);
    float standing=smoothstep(.56,.82,.5*rolls.r+.5*tips.g+.147*band);
    float crest=smoothstep(.45,.82,tips.g+.36*(rolls.g-.5));
    float foam=standing*(.15+.74*rapids+.38*shoal)+crest*(.12+.64*rapids);
    foam*=.37+.63*smoothstep(.26,.65,cloud.g);
    float wake=texture2D(wakes,.5+(creek.xy+slope*1.36)/vec2(1024.,128.)).r;
    float boiling=wake*(.54+.43*crest+.17*band*waves);
    float chute=smoothstep(4910.,4947.,bar.z);
    float streak=smoothstep(.39,.67,rolls.g*.65+.35*cloud.r+.13*band*waves);
    float froth=waves*foam+.24*rapids+boiling;
    froth=mix(froth,froth*(.31+.63*streak)+.09,chute);
    water=mix(water,vec3(.78,.915,.897),clamp(froth,0.,.96));
    // A thin, broken wet line. The dark to blue transition stays pinned to
    // the same 0.12 threshold as the tyre contact and the cockpit readout.
    float plumes=smoothstep(.41,.69,cloud.r+.123*mottled.g);
    water=mix(water,vec3(.278,.725,.734),smoothstep(88.,370.,dist)*.47);
    gravel*=1.-.28*(1.-smoothstep(.1,3.3,abs(bar.y)))*plumes;
    // The high line stays on pale, exposed stones. Let threads of the
    // same moving current run between them and reunite at the bank.
    float braid=smoothstep(.13,.78,bar.w*(1.+.72*(mottled.g-.5)));
    float along=smoothstep(.7,.97,bar.w);
    float tops=smoothstep(.21,.51,stones.a+.14*(mottled.g-.5))*near;
    float lace=smoothstep(.38,.72,.64*rolls.g+.36*tips.r+.16*band*waves);
    vec3 riffle=mix(water,vec3(.052,.34,.37),.62);
    riffle=mix(riffle,vec3(.74,.946,.923),.09+.56*lace);
    gravel=mix(gravel,stones.rgb*vec3(1.18,1.08,.97),tops*braid);
    float exposed=mix(1.,.86,along)*tops;
    gravel=mix(gravel,riffle,braid*(1.-exposed)*mix(.70,1.,along));
    // The last few exposed pebbles break up the lip of the deeper flow.
    surf*=1.-.72*tops*(1.-smoothstep(.035,.46,creek.z));
    vec3 tone=mix(gravel,water,surf);
    float rim=(1.-smoothstep(.07,.16,abs(creek.z-.13)))*smoothstep(.39,.74,rolls.g);
    tone+=vec3(.19,.23,.2)*rim*waves*smoothstep(.01,.08,creek.z);
    gl_FragColor=vec4(tone,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb=ridgeAir(gl_FragColor.rgb,bank);
   }`
 });
}

// Short puffs of spindrift seated at two rock steps, well outside the ford.
// They follow the same clock as the water when paused or in reduced motion.
export function fallMist(scene:T.Scene,land:Land,stream:T.ShaderMaterial){
 const positions:number[]=[],uv:number[]=[],index:number[]=[];
 for(const [s,r] of [[4934,11],[4944,6],[4954,4.8]]){
  const {v}=riverBed(land,s,streamAxis(s));
  for(let i=0;i<5;i++){
   const k=i*2.4+s;
   const x=v.x+Math.sin(k)*.5*r,y=v.y+(.18+.22*Math.cos(k*3))*r,z=v.z+.32*r*Math.cos(k);
   const n=positions.length/3;
   for(const b of [-1,1])for(const a of [-1,1]){
    positions.push(x+a*r*Math.cos(k),y+(.72*b+.19*a)*r,z+a*r*Math.sin(k));
    uv.push(a,b);
   }
   index.push(n,n+1,n+2,n+1,n+3,n+2);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
 const m=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{seconds:stream.uniforms.seconds,grainMap:stream.uniforms.grainMap},
  vertexShader:`
   varying vec2 patchUV;
   varying vec3 place;
   void main(){
    patchUV=uv;place=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 patchUV;
   varying vec3 place;
   uniform float seconds;
   uniform sampler2D grainMap;
   void main(){
    vec2 q=vec2(place.z+.47*place.x,place.y)-vec2(-.27,.79)*seconds;
    vec4 plume=texture2D(grainMap,q*.052);
    float w=1.-smoothstep(.05,.91,dot(patchUV,patchUV));
    float thin=1.-smoothstep(214.,524.,distance(cameraPosition,place));
    gl_FragColor=vec4(.658,.82,.91,.208*w*thin*smoothstep(.18,.69,plume.g+.13*plume.r));
    #include <colorspace_fragment>
   }`
 });
 m.forceSinglePass=true;scene.add(new T.Mesh(g,m));
}
