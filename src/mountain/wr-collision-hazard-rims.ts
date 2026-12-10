import * as T from 'three';

const MAX_TARGETS=12, CORNER_VERTICES=48;
const COLORS={visible:0xd7ff00,occluded:0xff4b40};
/** Edge fixtures are not hazards. A discrete obstacle qualifies once its
 * collision footprint actually projects into the drivable lane (not shoulder). */
export function overlapsTravelLane(road:{leftHalf:number;rightHalf:number},lateral:number,width:number){
 return lateral+width*.5> -road.leftHalf+.05&&lateral-width*.5<road.rightHalf-.05;
}
type Viewport={width:number;height:number};

/** Fixed-size bracket arms in screen pixels, depth-tested against the opaque scene.
 * Red is only drawn where opaque terrain hides the hazard: no raycasts, depth reads,
 * secondary camera or fullscreen pass. Only two small batches share the vertex buffer.
 */
export function createWrHazardRims(scene:T.Scene){
 const worlds=new Float32Array(MAX_TARGETS*CORNER_VERTICES*3);
 const shifts=new Float32Array(MAX_TARGETS*CORNER_VERTICES*2);
 const geometry=new T.BufferGeometry();
 const position=new T.BufferAttribute(worlds,3).setUsage(T.DynamicDrawUsage);
 const offset=new T.BufferAttribute(shifts,2).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',position);
 geometry.setAttribute('bracketOffset',offset);
 geometry.setDrawRange(0,0);
 const pixelToNdc=new T.Vector2();
 function rim(color:number,depth:T.DepthModes,name:string,order:number){
  const material=new T.ShaderMaterial({
   uniforms:{rimColor:{value:new T.Color(color)},pixelToNdc:{value:pixelToNdc}},
   vertexShader:`attribute vec2 bracketOffset;
    uniform vec2 pixelToNdc;
    void main(){
     vec4 clip=projectionMatrix*viewMatrix*vec4(position,1.);
     clip.xy+=bracketOffset*pixelToNdc*clip.w;
     gl_Position=clip;
    }`,
   fragmentShader:`uniform vec3 rimColor;
    void main(){
     gl_FragColor=vec4(rimColor,1.);
     #include <colorspace_fragment>
    }`,
   transparent:true,depthTest:true,depthWrite:false,depthFunc:depth,
   toneMapped:false,side:T.DoubleSide
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=order;mesh.raycast=()=>{};
  scene.add(mesh);return mesh;
 }
 const red=rim(COLORS.occluded,T.GreaterDepth,'Wild Ridge | hidden collision hazards',91);
 const green=rim(COLORS.visible,T.LessEqualDepth,'Wild Ridge | visible collision hazards',92);
 const inView=new T.Vector3(),ndc=new T.Vector3();
 let camera:T.PerspectiveCamera|undefined, widthPx=1,heightPx=1,count=0,closed=false;
 const begin=(view:T.PerspectiveCamera,size:Viewport,enabled=true)=>{
  camera=enabled&&!closed?view:undefined;count=0;
  if(!camera)return;
  widthPx=Math.max(1,size.width);heightPx=Math.max(1,size.height);
  pixelToNdc.set(2/widthPx,2/heightPx);
  view.updateMatrixWorld();
 };
 function add(x:number,y:number,z:number,width:number,height:number,maxDistance=225){
  if(!camera||count>=MAX_TARGETS||width<=0||height<=0||!Number.isFinite(x+y+z+width+height+maxDistance))return false;
  inView.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);
  const distance=-inView.z;
  if(distance<Math.max(4,camera.near)||distance>Math.min(maxDistance,camera.far))return false;
  ndc.copy(inView).applyMatrix4(camera.projectionMatrix);
  const q=camera.projectionMatrix.elements;
  const halfX=T.MathUtils.clamp(width*.5*Math.abs(q[0])*widthPx/(distance*2)+3,7,70);
  const halfY=T.MathUtils.clamp(height*.5*Math.abs(q[5])*heightPx/(distance*2)+3,7,70);
  if(Math.abs(ndc.x)>1+2*halfX/widthPx||Math.abs(ndc.y)>1+2*halfY/heightPx)return false;
  const armX=Math.min(9,halfX*.72),armY=Math.min(9,halfY*.72),stroke=1.5;
  let k=count++*CORNER_VERTICES;
  function vertex(px:number,py:number){
   worlds[k*3]=x;worlds[k*3+1]=y;worlds[k*3+2]=z;
   shifts[k*2]=px;shifts[k*2+1]=py;k++;
  }
  function rect(a:number,b:number,c:number,d:number){
   vertex(a,b);vertex(c,b);vertex(c,d);vertex(a,b);vertex(c,d);vertex(a,d);
  }
  for(const sx of [-1,1])for(const sy of [-1,1]){
   const e=sx*halfX,f=sy*halfY;
   rect(e,f,e-sx*armX,f-sy*stroke);
   rect(e,f-sy*stroke,e-sx*stroke,f-sy*armY);
  }
  return true;
 }
 function end(){
  if(closed)return;
  const n=count*CORNER_VERTICES;
  geometry.setDrawRange(0,n);
  green.visible=red.visible=n>0;
  if(!n)return;
  position.clearUpdateRanges();offset.clearUpdateRanges();
  position.addUpdateRange(0,n*3);offset.addUpdateRange(0,n*2);
  position.needsUpdate=offset.needsUpdate=true;
 }
 function dispose(){
  if(closed)return;
  closed=true;camera=undefined;
  scene.remove(green,red);geometry.dispose();green.material.dispose();red.material.dispose();
 }
 return {begin,add,end,dispose};
}
