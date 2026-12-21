import * as T from 'three';

// One small patch of the current colour buffer, only during an impact. The
// interface is DOM above the canvas, so neither controls nor text are sampled.
const patch=128;
const beadShader=/* glsl */`
 uniform sampler2D road;
 uniform float age, radius, side, variation;
 varying vec2 pixel;
 // Off-axis water cap. The thin dark limb, reflected sky and lower caustic
 // move with the normal, while the refracted scene keeps moving underneath.
 void bead(vec2 center,float r,float phase){
  float a=age-phase;
  if(a<0.)return;
  float hit=exp(-a*14.);
  vec2 q=(pixel-center)/r;
  // Bound the cap before distortion so its far side cannot fold back.
  if(dot(q,q)>6.25)return;
  q.x+=.124*sin(q.y*2.7+phase*43.+variation*4.)+.15*q.y*side;
  q.y+=.089*sin(q.x*3.4+.5)+.14*q.x*q.x;
  q.y*=.96+.12*variation+.19*q.y*variation;
  q*=vec2(1.-hit*.36,1.+hit*.34)/(.99+sin(40.*a)*hit*.32);
  q.x+=hit*.067*sin(q.y*12.);
  float d=dot(q,q);
  if(d>1.08)return;
  float z=sqrt(max(.01,1.-d));
  vec2 uv=.5+pixel/128.;
  vec2 light=vec2(.0,.14);
  vec2 offset=(q*(.52+z*1.24)+light)*r/128.;
  vec3 scene=texture2D(road,uv-offset).rgb;
  scene=mix(scene,texture2D(road,uv-offset*.81).rgb,.41);
  float rim=smoothstep(.30,.93,d);
  float arc=exp(-24.*dot(q-vec2(-.22,.59),q-vec2(-.22,.59)));
  float glint=exp(-128.*dot(q-vec2(.29,.67),q-vec2(.29,.67)));
  float bounce=exp(-33.*dot(q-vec2(.12,-.55),q-vec2(.12,-.55)));
  vec3 glass=scene*(.81-.54*rim)+vec3(.61,.82,1.)*(.11+.35*arc+.59*bounce);
  glass+=vec3(1.,.98,.94)*(glint+.55*rim*smoothstep(.33,.79,q.y)+.46*hit*rim);
  float opacity=(1.-smoothstep(.73,1.08,d))*(.92+.07*hit);
  gl_FragColor=vec4(glass,opacity*(1.-smoothstep(.55,.94,age)));
 }
 void main(){
  gl_FragColor=vec4(0.);
  float slip=smoothstep(.08,.84,age);
  float scatter=.66+.34*smoothstep(.0,.09,age);
  vec2 q=vec2(side,variation<.5?-1.:1.);
  bead(vec2(0.,-slip*.54)*radius,radius,0.);
  bead(q*vec2(1.53,-1.12)*radius*scatter,radius*.42,.022);
  bead(q*vec2(-1.68,.58)*radius*scatter,radius*.32,.037);
  bead(q*vec2(.86,1.93)*radius*scatter,radius*.18,.055);
 }`;

export function lensSplash(compact:boolean){
 const low=new T.Vector2(),high=new T.Vector2(),offset=new T.Vector2(),screen=new T.Vector2();
 const road=new T.FramebufferTexture(patch,patch);
 road.minFilter=road.magFilter=T.LinearFilter;
 const uniforms={road:{value:road},offset:{value:offset},screen:{value:screen},
  radius:{value:1},age:{value:0},variation:{value:0},side:{value:1}};
 const mesh=new T.Mesh(new T.PlaneGeometry(patch,patch),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,uniforms,
  vertexShader:`uniform vec2 offset,screen;varying vec2 pixel;
   void main(){
    pixel=position.xy;
    gl_Position=vec4(2.*(pixel+offset+64.)/screen-1.,0.,1.);
   }`,fragmentShader:beadShader
 }));
 mesh.name='Homeward · water on lens';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=1000;
 let next=0,born=-10,energy=0,hits=0,seed=0,side=1;
 mesh.onBeforeRender=renderer=>{
  renderer.getDrawingBufferSize(screen);
  const {x:w,y:h}=screen;
  const age=uniforms.age.value;
  const flow=T.MathUtils.smoothstep(age,.22,.87);
  const r=Math.min(24,h*(.027+.011*seed),w*.032);
  uniforms.radius.value=r*(1-.48*flow);
  // On touch screens the speedometer sits halfway up either side, above
  // the pedals. Keep the group above both possible dial positions.
  const across=(seed*4.71)%1;
  const dx=compact?.21+.087*across+.044*flow:.235+.126*across+.085*flow;
  const y=compact?.766+.032*seed+.041*flow:.456+.152*seed+.112*flow;
  offset.set(Math.round(w*(.5+side*dx))-64,Math.round(h*y)-64);
  // Resizing in pause can shrink a canvas below the copy area.
  if(w<patch||h<patch){uniforms.radius.value=0;offset.set(-256,-256);return;}
  offset.clamp(low,high.set(w-patch,h-patch));
  renderer.copyFramebufferToTexture(road,offset);
 };
 function clear(){
  next=energy=hits=0;born=-10;mesh.visible=false;
 }
 // Integrate deep water over wheel travel, not the number of frames spent
 // in the puddle. A single event covers the following axle and its rebound.
 function hit(time:number,distance:number,depth:number,speed:number,sign:number,at:number){
  if(time<next||speed<42||depth<.56)return;
  energy+=distance*(depth-.56)*Math.min(1,(speed-42)/28);
  if(energy<1.35)return;
  seed=T.MathUtils.euclideanModulo(Math.sin(Math.floor(at/13)*41.23)*631.4,1);
  side=sign;energy=0;hits++;born=time+.058;next=time+4.1+seed*2.4;
 }
 function update(time:number,dt:number,active:boolean){
  energy*=Math.exp(-dt*4);
  if(!active){born=-10;energy=0;}
  const age=time-born;
  mesh.visible=age>=0&&age<.94;
  uniforms.age.value=age;uniforms.side.value=side;uniforms.variation.value=seed;
 }
 return {mesh,clear,hit,update,inspect:()=>({hits,lens:mesh.visible?side:0})};
}
