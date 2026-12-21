import * as T from 'three';

// One quad per drop. Fine rain only needs a translucent rim and sky glint.
// The splash group also refracts a small local copy of the scene below the HUD.
const patch=128, rainLimit=24, splashCount=7;
const drops=/* glsl */`
 uniform vec2 offset,screen;
 uniform float age,radius,side,variation,clock,rain,compact;
 varying vec2 cap;
 varying vec4 drop;
 float hash(float n){return fract(sin(n)*4375.5453);}
 void main(){
  float i=float(gl_InstanceID);
  float j=i-ceil(rain);
  vec2 p;
  float r,hit,alpha,seed;
  if(j<0.){
   // Staggered lifetimes. Attach briefly, then lift outwards in the airflow.
   float t=clock*(.53+.51*hash(i+31.))+hash(i+5.);
   float a=fract(t);
   seed=hash(3.1*i+floor(t)*53.4);
   float x=hash(71.+seed*63.);
   float y=hash(14.+seed*91.);
   float slip=smoothstep(.24,.99,a);
   float dir=mod(i,2.)*2.-1.;
   // Leave the road clear. A touch speedometer can be on either side.
   float dx=.16+.304*x;
   float h=.38+.427*y;
   if(compact>.5 && dx>.205 && dx<.407){
    // Split the area over the dial between the outer margin and the sky.
    if(y<.36){
     dx=.41+.05*x;
     h=.39+y;
    }else{
     h=.728+(dx<.245?.225:.109)*(y-.36);
    }
   }
   p=screen*vec2(.5+dir*(dx+.026*slip),h+.071*slip-.015*a);
   r=min(9.,screen.y*(.0058+.0056*seed))*(1.-.42*slip);
   hit=exp(-a*27.);
   alpha=clamp(rain-i,0.,1.)*smoothstep(.0,.025,a)*(1.-smoothstep(.65,1.,a));
   drop=vec4(hit,alpha,seed,0.);
  }else{
   // A larger leading drop with scattered satellites, all inside one copy.
   float a=max(0.,age-.012*j);
   seed=hash(17.*variation+5.3*j);
   float theta=2.4*j+variation*6.28;
   float spread=smoothstep(.0,.09,a);
   vec2 delta=vec2(side*cos(theta),.67*sin(theta))*(j==0.?0.:1.3+.47*j);
   p=offset+64.+delta*radius*(.6+.4*spread);
   r=radius*(j==0.?1.:.28+.43*seed);
   hit=exp(-a*14.);
   alpha=step(.012*j,age)*(1.-smoothstep(.55,.94,age));
   drop=vec4(hit,alpha,seed,r);
  }
  cap=position.xy*2.5;
  gl_Position=vec4(2.*(p+cap*r)/screen-1.,0.,1.);
 }`;
const beadShader=/* glsl */`
 uniform sampler2D road;
 uniform vec2 offset;
 varying vec2 cap;
 varying vec4 drop;
 void main(){
  float hit=drop.x,seed=drop.z;
  vec2 q=cap;
  if(dot(q,q)>6.25)discard;
  q.x+=.124*sin(q.y*2.7+seed*6.28)+.15*q.y*sign(seed-.5);
  q.y+=.089*sin(q.x*3.4+.5)+.14*q.x*q.x;
  q.y*=.96+.12*seed+.19*q.y*seed;
  q*=vec2(1.-hit*.36,1.+hit*.34)/(1.+hit*.16);
  q.x+=hit*.067*sin(q.y*12.);
  float d=dot(q,q);
  if(d>1.08)discard;
  float rim=smoothstep(.30,.93,d);
  float arc=exp(-24.*dot(q-vec2(-.22,.59),q-vec2(-.22,.59)));
  float glint=exp(-128.*dot(q-vec2(.29,.67),q-vec2(.29,.67)));
  float bounce=exp(-33.*dot(q-vec2(.12,-.55),q-vec2(.12,-.55)));
  float opacity=(1.-smoothstep(.73,1.08,d))*drop.y;
  vec3 glass;
  if(drop.w>0.){
   float z=sqrt(max(.01,1.-d));
   vec2 uv=(gl_FragCoord.xy-offset)/128.;
   vec2 bend=(q*(.52+z*1.24)+vec2(.0,.14))*drop.w/128.;
   vec3 scene=mix(texture2D(road,uv-bend).rgb,texture2D(road,uv-bend*.81).rgb,.41);
   glass=scene*(.81-.54*rim)+vec3(.61,.82,1.)*(.11+.35*arc+.59*bounce);
   opacity*=.92+.07*hit;
  }else{
   // Broader highlights survive downsampling against dark storm clouds.
   float sky=sqrt(arc),reflection=sqrt(bounce);
   glass=vec3(.21,.32,.44)*(1.-.86*rim)+vec3(.68,.88,1.)*(.91*sky+.96*reflection);
   opacity*=min(.95,.19+.54*rim+.59*max(sky,reflection));
  }
  glass+=vec3(1.,.98,.94)*(glint+.55*rim*smoothstep(.33,.79,q.y)+.46*hit*rim);
  gl_FragColor=vec4(glass,opacity);
 }`;

export function lensSplash(compact:boolean){
 const low=new T.Vector2(),high=new T.Vector2(),offset=new T.Vector2(),screen=new T.Vector2();
 const road=new T.FramebufferTexture(patch,patch);
 road.minFilter=road.magFilter=T.LinearFilter;
 const uniforms={road:{value:road},offset:{value:offset},screen:{value:screen},
  radius:{value:1},age:{value:0},variation:{value:0},side:{value:1},
  clock:{value:0},rain:{value:0},compact:{value:compact?1:0}};
 const geometry=new T.InstancedBufferGeometry();
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
 geometry.instanceCount=0;
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,uniforms,
  vertexShader:drops,fragmentShader:beadShader
 }));
 mesh.name='Homeward · water on lens';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=1000;
 let impact=false,next=0,born=-10,energy=0,hits=0,seed=0,side=1;
 mesh.onBeforeRender=renderer=>{
  renderer.getDrawingBufferSize(screen);
  const {x:w,y:h}=screen;
  if(!impact)return;
  const age=uniforms.age.value;
  const flow=T.MathUtils.smoothstep(age,.22,.87);
  const r=Math.min(12,h*(.012+.0048*seed),w*.015);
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
  next=energy=hits=0;born=-10;mesh.visible=impact=false;geometry.instanceCount=0;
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
 function update(time:number,dt:number,active:boolean,rain=0){
  energy*=Math.exp(-dt*4);
  if(!active){born=-10;energy=0;}
  const age=time-born;
  impact=age>=0&&age<.94;
  // Match the shader's ceil(rain) at fractional density boundaries.
  const fine=active?Math.fround(rainLimit*T.MathUtils.clamp(rain,0,1)):0;
  uniforms.clock.value=time;uniforms.rain.value=fine;
  geometry.instanceCount=Math.ceil(fine)+(impact?splashCount:0);
  mesh.visible=geometry.instanceCount>0;
  uniforms.age.value=age;uniforms.side.value=side;uniforms.variation.value=seed;
 }
 return {mesh,clear,hit,update,inspect:()=>({hits,lens:impact?side:0})};
}
