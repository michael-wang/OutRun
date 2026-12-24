import * as T from 'three';
import {cloudField} from './clouds';
import type {Daybreak} from './daybreak';
import {bridgePoint,windowAt} from './land';

// A thin bank of droplets hangs downwind of the falls, beyond the deck.
// The viewer and the sun determine the spectrum. The rock, trees, cables
// and even the landings use the normal depth buffer in front of the arch.
export const showerAcross=-58;
// Compress the apparent radius a few degrees to keep the crest below the
// turn cue from the chase rig. Both feet still follow the antisolar point.
export const bowRadius=37.35;
export const bowLight=(s:number)=>windowAt(s,7930,8340,217);

export function mountainShower(scene:T.Scene,light:Daybreak){
 const xyz:number[]=[],field:number[]=[];
 for(const y of [-185,580])for(const x of [-1310,365]){
  xyz.push(...bridgePoint(x,showerAcross,y).toArray());field.push(x,y);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geometry.setAttribute('field',new T.Float32BufferAttribute(field,2));
 geometry.setIndex([0,1,2,1,3,2]);
 const veil={value:0};
 const material=new T.ShaderMaterial({
  depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{sunDirection:{value:light.sun},weather:{value:light.weather},veil},
  vertexShader:`
   attribute vec2 field;
   varying vec2 bank;
   varying vec3 sight;
   void main(){
    bank=field;sight=position-cameraPosition;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
  fragmentShader:cloudField+`
   varying vec2 bank;
   varying vec3 sight;
   uniform float veil;
   void main(){
    float radius=degrees(acos(clamp(dot(normalize(sight),-sunDirection),-1.,1.)));
    float r=(radius-${bowRadius})*1.39;
    float edge=smoothstep(-1280.,-570.,bank.x)*(1.-smoothstep(134.,355.,bank.x))
      *smoothstep(-172.,-12.,bank.y)*(1.-smoothstep(340.,558.,bank.y));
    float rain=billows(bank*vec2(.0067,.0082));
    float water=edge*veil*weather.y*clamp(.91+.41*rain,.48,1.);
    // Overlap the spectral lobes. Red is on the outside, with a soft
    // luminous interior. Let the blue sky and cloud texture show through.
    vec3 band=vec3(1.18,.85,.94)*exp(-pow(abs(r-vec3(1.22,.06,-1.12))/vec3(.98,.98,.83),vec3(2.)));
    band+=vec3(.39,.048,.17)*exp(-pow(abs(r+1.68)*1.57,2.));
    float ridge=1.-smoothstep(1.13,2.62,abs(r));
    float inside=(1.-smoothstep(-1.,.35,r))*exp(-abs(r)*.126);
    float glow=(.054+.07*inside+.11*exp(-.15*r*r))*water;
    float strength=.425*ridge*water*(1.-.18*smoothstep(130.,300.,bank.y));
    float alpha=glow+strength;
    vec3 colour=(glow*vec3(.92,.97,1.)+strength*band)/max(alpha,.0001);
    gl_FragColor=vec4(colour,alpha);
    #include <colorspace_fragment>
   }`
 });
 const sheet=new T.Mesh(geometry,material);
 sheet.name='風口・雨幕';sheet.renderOrder=1;scene.add(sheet);
 return (s:number)=>{
  veil.value=bowLight(s);sheet.visible=veil.value>0;
 };
}
