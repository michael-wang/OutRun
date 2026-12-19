import {MathUtils,Mesh,MeshStandardMaterial,Vector4,type Object3D} from 'three';

// Both road shells are in metres, +Z towards the tail. Keep the pattern in
// their local coordinates through steering, body roll and the mirror pass.
const varying='varying vec3 vRainPanel;\n';
const beads=`
 uniform vec4 carRain; // retained film, fresh rain, wind, race clock
 vec3 rainSeed(vec2 tile){
  vec3 a=fract(vec3(tile.xyx)*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.xxy+a.yzz)*a.zyx);
 }
 // Dark refracting rim, sky glint and a brighter lower caustic.
 vec2 lens(vec2 p,float aa){
  float d=length(p);
  float mask=1.-smoothstep(1.-aa,1.+aa,d);
  float light=1.-smoothstep(.06,.39+.63*aa,length(p+vec2(.31,.47)));
  float arc=smoothstep(.13,.78,p.y)*(1.-smoothstep(.74,1.+aa,d));
  return mask*vec2(.87,light*1.24+arc*.91+.025);
 }
 vec2 pearls(vec2 uv,float px){
  vec3 h=rainSeed(floor(uv));
  vec2 p=fract(uv)-.5-(h.xy-.5)*.64;
  float r=.051+.132*h.z*h.z;
  float age=fract(carRain.w*(.24+.42*h.x)+h.y);
  float birth=smoothstep(.0,.13,age)*(1.-smoothstep(.72,1.,age));
  float strength=mix(.38,birth,carRain.y);
  float aa=min(.8,.52*px/r);
  return lens(p/r,aa)*strength*smoothstep(.35,1.1,r/px);
 }
 // Scattered runs with independent release times. A bead leads the thin,
 // meandering track. Reverse the windshield flow as wind wins over gravity.
 vec2 runoff(vec2 uv,float px,float flow){
  uv.y+=fract(floor(uv.x)*.618034);
  vec3 h=rainSeed(floor(uv)+37.);
  float age=fract(carRain.w*(.46+.52*h.y)+h.z);
  float travel=smoothstep(.13,.94,age);
  vec2 p=fract(uv)-.5;
  p.x-=(h.x-.5)*.56+.034*sin(12.*p.y+31.*h.y)+p.y*(h.z-.5)*.23;
  p.y-=(travel-.5)*.70*flow+(h.y-.5)*.08;
  float r=.086+.050*h.y;
  float aa=min(.65,.56*px/r);
  vec2 drop=lens(p*vec2(1.,3.3-1.76*abs(flow))/r,aa);
  float back=-p.y*sign(flow);
  float tail=smoothstep(.0,.055,back)*(1.-smoothstep(.02,.045+.55*travel*abs(flow),back));
  float trail=tail*(1.-smoothstep(.004,.046+px,abs(p.x)))*min(1.,.075/px);
  float strength=smoothstep(.0,.15,age)*(1.-smoothstep(.72,1.,age));
  return (drop+trail*vec2(.56,.44))*strength*smoothstep(.05,.25,h.z);
 }
`;

const glass=`
 vec2 uv=vec2(vRainPanel.x,-vRainPanel.y);
 float px=max(.0001,length(fwidth(uv))*.68);
 vec2 water=pearls(uv*10.5,px*10.5)+pearls(uv*21.+.4,px*21.)*.62;
 water+=runoff(uv*vec2(9.,2.18),px*9.,.9-1.9*carRain.z);
 water*=carRain.x;
 outgoingLight=outgoingLight*(1.-min(.93,water.x))+vec3(.78,.91,1.)*water.y*1.36;
 diffuseColor.a=min(.94,diffuseColor.a+.038*carRain.x+.84*water.x);
`;
const enamel=`
 vec3 p=vRainPanel;
 vec2 uv=vec2(p.x*(1.+.12*abs(p.x)-.14*p.y),.72*p.z-p.y);
 float px=max(.0001,length(fwidth(uv))*.63);
 vec3 eye=normalize(vViewPosition);
 float sky=inverseTransformDirection(reflect(-eye,normal),viewMatrix).y;
 float exposure=smoothstep(.28,.93,p.y);
 vec2 water=pearls(uv*11.5,px*11.5)+.48*pearls(uv*24.+.33,px*24.);
 water+=runoff(uv*vec2(7.,2.14),px*7.,.58+.42*carRain.z)*.88;
 water*=carRain.x*exposure;
 float coat=carRain.x*exposure*smoothstep(-.36,.64,sky);
 float strip=1.-smoothstep(.0,.32,abs(sky-.36));
 outgoingLight=outgoingLight*(1.-.09*coat-min(.72,water.x*.67))
    +vec3(.54,.76,1.)*(coat*(.026+.091*strip*strip)+water.y*(.25+.36*coat));
`;

export class CarRain {
 private readonly water=new Vector4();
 private last=0;
 private station=0;

 attach(car:Object3D){
  const seen=new Set<MeshStandardMaterial>();
  car.traverseVisible(o=>{
   if(!(o instanceof Mesh))return;
   const m=o.material;
   if(!(m instanceof MeshStandardMaterial)||seen.has(m))return;
   const pane=m.name.startsWith('10 | Windscreen');
   if(!pane&&!m.name.startsWith('01 |'))return;
   seen.add(m);
   const key=m.customProgramCacheKey(),before=m.onBeforeCompile.bind(m);
   m.customProgramCacheKey=()=>key+(pane?'-rain-glass':'-rain-coat');
   m.onBeforeCompile=(shader,renderer)=>{
    before(shader,renderer);
    shader.uniforms.carRain={value:this.water};
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vRainPanel=position;');
    shader.fragmentShader=varying+beads+shader.fragmentShader.replace('#include <opaque_fragment>',
      `if(carRain.x>0.){${pane?glass:enamel}}\n #include <opaque_fragment>`);
   };
   m.needsUpdate=true;
  });
 }

 reset(){this.water.set(0,0,0,0);this.last=this.station=0}

 update(s:number,time:number,speed:number,rain:number,enabled:boolean){
  // Brief shelter stops incoming drops but leaves the car wet. Distance
  // strips water in the wind. A stationary car drains more slowly.
  const drain=Math.max(0,time-this.last)*.016+Math.max(0,s-this.station)*.00052;
  this.last=time;this.station=s;
  if(!enabled)return this.water.set(0,0,0,0);
  return this.water.set(Math.max(rain,this.water.x-drain),rain,MathUtils.smoothstep(speed,2,30),time);
 }
}
