import * as T from 'three';

// Use after a rendered chase frame. Pin the same world point through a pop.
export function h3Visibility(scene:T.Object3D,camera:T.Camera,renderer:T.WebGLRenderer,status:()=>object=()=>({})) {
  const ray=new T.Raycaster(),frustum=new T.Frustum(),pv=new T.Matrix4();
  const box=new T.Box3(),matrix=new T.Matrix4(),instance=new T.Matrix4(),ndc=new T.Vector3();
  let stop=()=>{}, inspect:(()=>unknown)|undefined;
  const yaw=new T.Matrix4(),axisX=new T.Vector3(),axisZ=new T.Vector3(),eye=new T.Vector3(),base=new T.Vector3();
  const dummy = new T.Mesh(), branches = (o:T.Object3D) => {
    const path=[];
    for(let parent:T.Object3D|null=o;parent;parent=parent.parent){
      if(parent.name || parent instanceof T.LOD)path.push({
        id:parent.id,name:parent.name,visible:parent.visible,
        level:parent instanceof T.LOD?parent.getCurrentLevel():undefined
      });
    }
    return path;
  };
  function pick(x:number,y:number) {
    ray.setFromCamera(new T.Vector2(x,y),camera);
    const hits:T.Intersection[]=[];
    scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      if(o instanceof T.InstancedMesh && o.raycast!==T.InstancedMesh.prototype.raycast){
        // Some scenery disables gameplay raycasts. Test its CPU triangles on demand.
        dummy.geometry=o.geometry;dummy.material=o.material;
        for(let i=0;i<o.count;i++){
          o.getMatrixAt(i,instance);dummy.matrixWorld.multiplyMatrices(o.matrixWorld,instance);
          if(!Array.isArray(o.material) && o.material.customProgramCacheKey()==='wr-pine-card-v1'){
            const m=dummy.matrixWorld;
            eye.setFromMatrixPosition(camera.matrixWorld).sub(base.setFromMatrixPosition(m));
            const x=eye.dot(axisX.setFromMatrixColumn(m,0).normalize());
            const z=eye.dot(axisZ.setFromMatrixColumn(m,2).normalize());
            m.multiply(yaw.makeRotationY(Math.hypot(x,z)>.001?Math.atan2(x,z):0));
          }
          const part:T.Intersection[]=[];dummy.raycast(ray,part);
          for(const h of part)hits.push({...h,object:o,instanceId:i});
        }
      }else if(o instanceof T.InstancedMesh) o.raycast(ray,hits);
      else T.Mesh.prototype.raycast.call(o,ray,hits);
    });
    return hits.sort((a,b)=>a.distance-b.distance);
  }
  function describe(h:T.Intersection){
    const o=h.object as T.Mesh, i=h.face?.materialIndex??0;
    const m=Array.isArray(o.material)?o.material[i]:o.material;
    let visible=true;
    for(let p:T.Object3D|null=o;p;p=p.parent)visible&&=p.visible;
    return {id:o.id,name:o.name,instance:h.instanceId,slot:i,material:m?.name,visible,
      path:branches(o),materialVisible:m?.visible,distance:h.distance,depthWrite:m?.depthWrite,depthTest:m?.depthTest,transparent:m?.transparent,
      order:o.renderOrder,offset:m?.polygonOffset?[m.polygonOffsetFactor,m.polygonOffsetUnits]:null};
  }
  const groups:T.LOD[]=[],levels=new Map<T.LOD,number>(),changes:object[]=[];
  scene.traverse(o=>{if(o instanceof T.LOD && o.name.startsWith('Cedar entry | '))groups.push(o);});
  const overlaps=new Set<T.LOD>();
  const after=scene.onAfterRender;
  const observe:typeof after=function(...args){
    after.apply(scene,args);
    if(args[2]!==camera)return;
    for(const group of groups){
      const level=group.getCurrentLevel(),old=levels.get(group);
      levels.set(group,level);
      const both=group.levels.length===2 && group.levels.every(l=>l.object.visible);
      const wasBoth=overlaps.has(group);
      if(both)overlaps.add(group);else overlaps.delete(group);
      if(old===undefined || (level===old && both===wasBoth))continue;
      ndc.setFromMatrixPosition(group.matrixWorld).project(camera);
      if(ndc.z<=-1 || ndc.z>=1 || Math.abs(ndc.x)>1.4 || Math.abs(ndc.y)>1.4)continue;
      if(changes.length===400)changes.shift();
      changes.push({...status(),frame:renderer.info.render.frame,name:group.name,old,level,both,ndc:ndc.toArray(),
        camera:camera.position.toArray(),activeLevelVisible:group.levels[level].object.visible});
    }
  };
  scene.onAfterRender=observe;
  function pin(x:number,y:number,rank=0){
    stop();inspect=undefined;
    const h=pick(x,y)[rank];if(!h)return;
    const o=h.object as T.Mesh,anchor=h.point.clone(),prior=o.onAfterRender;
    const slot=h.face?.materialIndex??0,mat=Array.isArray(o.material)?o.material[slot]:o.material;
    let lastDraw=-1;
    const hook:typeof prior=function(...args){prior.apply(o,args);if(args[1]===scene && args[2]===camera && args[4]===mat)lastDraw=renderer.info.render.frame;};
    o.onAfterRender=hook;
    stop=()=>{if(o.onAfterRender===hook)o.onAfterRender=prior;};
    inspect=()=>{
      pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);
      matrix.copy(o.matrixWorld);
      if(o instanceof T.InstancedMesh && h.instanceId!==undefined){
        o.getMatrixAt(h.instanceId,instance);matrix.multiply(instance);
      }
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      box.copy(o.geometry.boundingBox!).applyMatrix4(matrix);
      ndc.copy(anchor).project(camera);
      return {frame:renderer.info.render.frame,ndc:ndc.toArray(),pin:describe(h),
        layers:o.layers.test(camera.layers),frustumCulled:o.frustumCulled,
        batchInView:frustum.intersectsObject(o),instanceBoxInView:frustum.intersectsBox(box),
        lastDraw,hits:pick(ndc.x,ndc.y).slice(0,8).map(describe)};
    };
    return describe(h);
  }
  return {pick:(x:number,y:number)=>pick(x,y).slice(0,8).map(describe),pin,
    frame:()=>inspect?.(),changes:()=>changes.slice(),dispose:()=>{
      stop();inspect=undefined;if(scene.onAfterRender===observe)scene.onAfterRender=after;
    }};
}
