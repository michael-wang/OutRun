import {BufferGeometry,Color,DynamicDrawUsage,Float32BufferAttribute,LineBasicMaterial,LineSegments,Matrix4,Scene,Vector3,MathUtils} from 'three';
import {TRAFFIC_OUTLINE_COLOR} from './traffic-outline';

const near=70, far=380, verticesPerCar=16, capacity=12;
export const showsMobileTrafficCue=(gap:number)=>gap>near&&gap<far;
const color=new Color(TRAFFIC_OUTLINE_COLOR);

/** Mobile road cues: one depth-tested draw for the live fleet, no DOM or post-process. */
export class MobileTrafficCue {
 readonly lines:LineSegments<BufferGeometry,LineBasicMaterial>;
 private readonly position=new Float32BufferAttribute(capacity*verticesPerCar*3,3).setUsage(DynamicDrawUsage);
 private readonly tint=new Float32BufferAttribute(capacity*verticesPerCar*4,4).setUsage(DynamicDrawUsage);
 private readonly point=new Vector3();
 private vertices=0;
 constructor(scene:Scene){
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',this.position);geometry.setAttribute('color',this.tint);
  this.lines=new LineSegments(geometry,new LineBasicMaterial({vertexColors:true,transparent:true,depthTest:true,depthWrite:false,toneMapped:false}));
  this.lines.name='mobile-traffic-cue';this.lines.frustumCulled=false;scene.add(this.lines);this.clear();
 }
 get count(){return this.vertices/verticesPerCar;}
 begin(){this.vertices=0;}
 add(gap:number,pose:Matrix4,width:number,height:number,length:number){
  if(!showsMobileTrafficCue(gap)||this.vertices>=capacity*verticesPerCar)return;
  const alpha=MathUtils.smoothstep(gap,near,115)*(1-MathUtils.smoothstep(gap,300,far));
  const margin=.19+gap*.0014,half=width*.5+margin, low=.16, high=height+margin, z=-length*.5-.32;
  for(const side of [-1,1])for(const top of [false,true]){
   const x=side*half,y=top?high:low;
   const corner=(px:number,py:number)=>{
    const i=this.vertices++;
    this.point.set(px,py,z).applyMatrix4(pose);
    this.position.setXYZ(i,this.point.x,this.point.y,this.point.z);
    this.tint.setXYZW(i,color.r,color.g,color.b,alpha);
   };
   corner(x-side*.31*(width+margin),y);corner(x,y);
   corner(x,y);corner(x,y+(top?-1:1)*.29*(high-low));
  }
 }
 finish(){
  this.lines.visible=this.vertices>0;this.lines.geometry.setDrawRange(0,this.vertices);
  if(!this.vertices)return;
  for(const a of [this.position,this.tint]){
   a.clearUpdateRanges();a.addUpdateRange(0,this.vertices*a.itemSize);a.needsUpdate=true;
  }
 }
 clear(){this.begin();this.finish();}
 dispose(){this.lines.removeFromParent();this.lines.geometry.dispose();this.lines.material.dispose();}
}
export const civilianCueHeight=(kind:string)=>kind==='bus'?3.4:kind==='ambulance'?2.65:kind==='parcel-van'?2.10:kind==='dropside'?1.87:kind==='crossover'||kind==='hatch'?1.76:kind==='taxi'?1.62:1.43;
