import * as T from 'three';
import {trafficLights} from './traffic-lights';
import {approachStrength,followRisk} from './approach-risk';
import type {actors} from './traffic';
import type {Drive} from './drive';
import type {PursuitCar} from './rival';
import type {SightOptions} from './sight-trial';

type Fleet=ReturnType<typeof actors>['pool'];
// Jacket, helmet, cowl. Vary the lightest part of each outfit and pair cool
// colours with warm ones. The underlying scooter still has its own plate.
const fabrics=[
 [0xffaf31,0xffffdf,0xf26239],[0x65dfda,0xffd563,0x19858b],
 [0xef6456,0xe4fff5,0x3379ad],[0xffdea1,0x9de8ff,0xb63842],
 [0x629cdc,0xfff3c6,0xe7b040],[0xacf187,0xffefe7,0x46638c],
];
const enamel=[0x25a9b4,0xf8bd49,0xc0dfec,0xeb6543,0x5c8ed4,0x72b798];

// Keep the original depth, shadow, fog and reflection passes. Only the distant
// road meshes use broader colour regions. At passing distance the underlying
// full-detail mesh, wheelbase and seated pose are untouched.
const vertex=`
 varying vec4 vPanel;
 uniform vec3 sight;
`;
const fit=`
 vPanel=vec4(position,finish);
 #ifdef SMALL_MOTOR
  float farCut=sight.x*sight.z;
  transformed.x*=1.+.37*farCut;
  transformed.y*=1.+.125*farCut;
  if(position.z>.70&&finish>2.5&&position.y>.63&&position.y<.8){
    transformed.y+=(position.y-.71)*farCut*.70;
  }
 #endif
`;
const surface=`
 varying vec4 vPanel;
 uniform vec3 sight;
 uniform vec3 cowl;
 #ifdef SMALL_MOTOR
  uniform vec3 jacket;
  uniform vec3 helmet;
 #endif
`;
const finish=`
 if(sight.x+sight.y>0.){
  float art=sight.x,shine=sight.y,farMix=sight.z;
  vec3 p=vPanel.xyz;
  float part=vPanel.w;
  float rear=smoothstep(.25,.75,p.z);
  float enamelPart=step(.5,part)*(1.-step(1.5,part));
  #ifdef SMALL_MOTOR
   // Broad areas of fabric, shoulder yoke and helmet remain separate after
   // minification. The wrist, visor, tyre and exhaust keep their dark edges.
   bool shell=p.y>1.54&&part>.5&&p.z>-.22;
   bool back=p.y>1.02&&p.y<1.472&&p.z>-.13;
   bool rain=p.y>.88&&p.y<=1.02&&p.z>.265;
   if(shell||back||rain){
    bool band=shell?(p.y<1.626&&p.y>1.586):(p.y>1.284&&p.y<1.354);
    vec3 cloth=shell?helmet:jacket;
    if(band)cloth=shell?jacket:vec3(.97,1.,.81);
    float key=shell?.45:.28;
    float light=clamp(dot(outgoingLight,vec3(.23,.67,.10)),.0,.85);
    vec3 dye=cloth*(key+light*.66+farMix*(shell?.66:.43));
    outgoingLight=mix(outgoingLight,dye,art*(.78+.22*farMix));
    // A reflective yoke becomes visible across the full back as the path
    // closes. Never use a pulsing light or an indicator as a warning.
    float yoke=1.-smoothstep(.048,.117,abs(p.y-1.32));
    outgoingLight+=shine*(shell?vec3(.95,.98,.73):mix(cloth*.63,vec3(1.3,1.33,.94),yoke));
   }else if(p.y<.87&&p.y>.42&&p.z>.12&&enamelPart>.5){
    outgoingLight=mix(outgoingLight,cowl*(.38+.55*farMix)+outgoingLight*.45,art*.78);
    outgoingLight+=shine*vec3(.58,.61,.45);
   }
   // A continuous red lens and the white plate, never a turn indicator.
   if(p.z>.758&&p.y>.60&&p.y<.8&&part>2.5&&abs(p.x)<.179){
    outgoingLight+=vec3(1.,.076,.042)*(.58*art);
   }
   if(p.z>.685&&p.y>.44&&p.y<.58&&abs(p.x)<.16){
    outgoingLight+=vec3(.86,.91,.78)*(.52*art*farMix+.48*shine);
   }
  #else
   if(enamelPart>.5){
    #ifdef FAMILY_CAR
     outgoingLight=mix(outgoingLight,outgoingLight*.66+cowl*(.45+.41*farMix),art*.82);
    #else
     outgoingLight+=diffuseColor.rgb*(.20+.43*farMix)*art;
    #endif
    outgoingLight+=art*vec3(.035,.042,.05)*(1.+farMix);
    // Retroreflection lifts the original hue rather than whitening the body.
    outgoingLight+=rear*shine*(.14+.32*sqrt(max(outgoingLight,vec3(0.))))*(.58+.42*farMix);
   }
   if(rear>.75&&part<.5&&p.y>.45&&p.y<1.1){
    float centre=1.-smoothstep(.2,.32,abs(p.x));
    outgoingLight+=centre*shine*vec3(.69,.72,.61);
   }
   if(part>2.5&&part<3.5&&rear>.75)outgoingLight+=diffuseColor.rgb*art*.42;
  #endif
 }
 #include <opaque_fragment>
`;

// A vehicle owns its uniforms. Its near and distant bodies use the same
// values and share the compiled program with other vehicles of this kind.
function dress(a:Fleet[number],index:number){
 const sight=new T.Vector3(),small=a.type==='scooter',car=a.type==='car';
 const [jacket,helmet,cowl]=fabrics[index%fabrics.length];
 const uniforms={sight:{value:sight},jacket:{value:new T.Color(jacket)},helmet:{value:new T.Color(helmet)},
  cowl:{value:new T.Color(car?enamel[index%enamel.length]:cowl)}};
 const variants=new Map<T.Material,T.Material>();
 function apply(o:T.Object3D){
  if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshLambertMaterial))return;
  const source=o.material;
  if(!o.geometry.hasAttribute('finish')&&a.type!=='bike')return;
  let variant=variants.get(source);
  if(!variant){
   const paint=source.clone();
   const kind=small?'SMALL_MOTOR':car?'FAMILY_CAR':a.type==='bike'?'CYCLE':'COACH';
   paint.customProgramCacheKey=()=>source.customProgramCacheKey()+kind;
   paint.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    if(kind==='CYCLE'){
     shader.fragmentShader='uniform vec3 sight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*(.27*sight.x+.52*sight.y);
      #include <opaque_fragment>`);
    }else{
     const define='#define '+kind+'\n';
     shader.vertexShader=define+vertex+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+fit);
     shader.fragmentShader=define+surface+shader.fragmentShader.replace('#include <opaque_fragment>',finish);
    }
   };
   variants.set(source,paint);variant=paint;
  }
  o.material=variant;
 }
 a.obj.traverse(apply);
 // The airborne torso is built lazily on first contact.
 if(small)a.rider?.addEventListener('childadded',e=>e.child.traverse(apply));
 return {a,sight};
}

export function trafficSight(pool:Fleet,gt:T.Group|undefined,settings:SightOptions){
 const lights=trafficLights(pool.length+1);
 let scooters=0,cars=0,rivalRisk=0,previous:PursuitCar|undefined;
 const vehicles=pool.map(a=>dress(a,a.type==='scooter'?scooters++:a.type==='car'?cars++:0));
 const body=gt?.getObjectByName('Body') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
 const tail=gt?.getObjectByName('Tail') as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>|undefined;
 const carbon=gt?.getObjectByName('Carbon') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
 function update(d:Drive,rival:PursuitCar|undefined,dt:number,eye:T.Vector3,finishing=false){
  lights.begin();
  for(const {a,sight} of vehicles){
   if(!a.obj.visible||(!a.active&&!a.fall)){sight.set(0,0,0);continue;}
   sight.x=Number(settings.paint);
   sight.y=settings.risk?followRisk(sight.y,a.fall?0:approachStrength(d,a),dt):0;
   sight.z=T.MathUtils.smoothstep(a.s-d.s,24,108);
   if(settings.paint)lights.add(a.type,a.obj,eye);
  }
  if(previous!==rival){rivalRisk=0;previous=rival;}
  if(rival&&body&&gt){
   rivalRisk=settings.risk?followRisk(rivalRisk,approachStrength(d,rival),dt):0;
   const far=T.MathUtils.smoothstep(rival.s-d.s,16,105);
   const lift=settings.paint ? .12+.19*far : 0;
   body.material.emissive.copy(body.material.color).multiplyScalar(.14+lift+.34*rivalRisk).addScalar(.11*rivalRisk);
   if(settings.paint&&tail)lights.add('gt',gt,eye,tail.material.opacity,rival.braking||finishing);
   // The dark rear fascia picks up the following car's light. Keep actual
   // brake illumination driven exclusively by the GT braking state.
   if(carbon)carbon.material.emissive.setRGB(.095*rivalRisk,.11*rivalRisk,.105*rivalRisk);
  }
  lights.finish();
 }
 return {update,lamps:lights.mesh};
}
