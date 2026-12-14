import { Vector3, Vector4, MathUtils } from 'three'

// Select four reflected highlights in world space from Homeward's actual light points.
// No scene copy, extra light/shadow, render target, reflection camera or texture.
export function roadLights(car){
  const incident=new Vector3()
  const cells=new Map(), centers=Array.from({length:4},()=>new Vector4(0,0,0,0))
  const tints=centers.map(()=>new Vector3()), score=new Float32Array(4)
  const v=new Vector3(), c=new Vector3(),side=new Vector3(),axis=new Vector3(),offset=new Vector3()
  let initialized=false,stars,active=0,bursts=0
  function index(){
    for(const o of car.parent.children){
      if(!o.isPoints)continue
      const attr=o.geometry.attributes, data=o.material.uniforms
      if(o.material.isPointsMaterial&&attr.color&&!o.frustumCulled){stars=o;continue}
      const street=data?.resolution&&data?.power
      if(!street&&!(attr.light&&attr.diameter))continue
      for(let i=0;i<attr.position.count;i++){
        const p=new Vector3().fromBufferAttribute(attr.position,i)
        const k=Math.floor(p.x/48)*65536+Math.floor(p.z/48)
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push({p,o,street,rgb:street?new Vector3(1,.49,.165):new Vector3().fromBufferAttribute(attr.light,i)})
      }
    }
    initialized=true
  }
  // Continuous angular sectors avoid switching highlights on and off as bulbs pass.
  function sum(i,p,rgb,w){
    centers[i].x+=p.x*w;centers[i].y+=p.y*w;centers[i].z+=p.z*w
    tints[i].addScaledVector(rgb,w);score[i]+=w
  }
  function step(){
    if(!initialized)index()
    score.fill(0)
    for(let i=0;i<4;i++){centers[i].set(0,0,0,0);tints[i].set(0,0,0)}
    side.set(1,0,0).applyQuaternion(car.quaternion)
    axis.set(0,0,1).applyQuaternion(car.quaternion)
    const pos=car.position
    const x=Math.floor(pos.x/48),z=Math.floor(pos.z/48)
    bursts=0
    for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++){
      const cell=cells.get(a*65536+b)
      if(!cell)continue
      for(const l of cell){
        if(!l.o.visible)continue
        const d=l.p.distanceToSquared(pos)
        if(d>1764)continue
        const strength=l.street?l.street.value*1.65:.32
        const w=strength*(1-MathUtils.smoothstep(d,90,1764))/(1+.0019*d)
        offset.subVectors(l.p,pos)
        const sector=offset.dot(side)>0?0:2
        const forward=MathUtils.smoothstep(offset.dot(axis),-6,6)
        sum(sector,l.p,l.rgb,w*(1-forward))
        if(!stars?.visible)sum(sector+1,l.p,l.rgb,w*forward)
      }
    }
    if(stars?.visible){
      const {attributes,drawRange}=stars.geometry
      const n=Math.min(drawRange.count,attributes.position.count)
      // Read only a few bright particles. Their positions and colours include the original fade.
      for(let i=0;i<n;i+=Math.max(9,9*Math.ceil(n/144))){
        c.fromBufferAttribute(attributes.color,i)
        const power=Math.max(c.x,c.y,c.z)
        if(power<.18)continue
        v.fromBufferAttribute(attributes.position,i)
        sum(offset.subVectors(v,pos).dot(side)>0?1:3,v,c,.21*power);bursts++
      }
    }
    incident.setScalar(0)
    active=0
    for(let i=0;i<4;i++){
      if(score[i]<.0001){centers[i].w=0;continue}
      centers[i].multiplyScalar(1/score[i])
      centers[i].w=Math.min(1.18,score[i])
      tints[i].multiplyScalar(1/score[i])
      const d=centers[i],dist=(d.x-pos.x)**2+(d.z-pos.z)**2
      incident.addScaledVector(tints[i],.24*d.w/(1.+dist*.021))
      ++active
    }
  }
  function apply(shader){
    shader.uniforms.swLight={value:centers};shader.uniforms.swTint={value:tints}
    shader.fragmentShader='uniform vec4 swLight[4]; uniform vec3 swTint[4];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(swLight[0].w+swLight[1].w+swLight[2].w+swLight[3].w>0.){
        vec3 swEye=normalize(vViewPosition);
        vec3 swRay=inverseTransformDirection(reflect(-swEye,normal),viewMatrix);
        vec3 swWorld=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec3 glints=vec3(0.);
        for(int i=0;i<4;i++){
          vec3 fromBulb=swLight[i].xyz-swWorld;
          float h=clamp(dot(swRay,normalize(fromBulb)),0.,1.);
          float spark=h*h; spark*=spark; spark*=spark; spark*=spark; spark*=spark;
          float pin=spark*spark;pin*=pin;
          glints+=swTint[i]*swLight[i].w*(.056*spark+.58*pin*pin);
        }
        outgoingLight+=glints;
      }
      #include <opaque_fragment>`)
  }
  return {incident,apply,step,inspect:()=>({active,bursts,buckets:cells.size,weights:centers.map(v=>v.w)})}
}
