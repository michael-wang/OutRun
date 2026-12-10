import {prepareRelief, bounds, overlap} from './reliefField.mjs';

// Rebuild ONLY the static native slope supplied by the caller. Entries hold
// replacements in the source mesh's LOCAL coordinates, not additional surfaces.
export function buildValleyPatch(THREE, meshes, layout, host, prepared) {
  if(!Array.isArray(meshes)||!meshes.length||new Set(meshes).size!==meshes.length) throw Error('Supply unique static terrain meshes');
  const field=prepared ?? prepareRelief(layout,host);
  const lockedEdges=new Set();
  let faceTotal=0, vertexTotal=0;
  const sourceBounds=field.units.map(u=>u.box);
  const touches=box=>sourceBounds.some(b=>overlap(b,box));
  const key=p=>[p.x,p.y,p.z].map(n=>Math.round(n*1e5)).join(',');
  const edge=(a,b)=>a<b?a+'|'+b:b+'|'+a;
  const xzDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const baked=[],work=[],edgeCount=new Map(),byUnit={};
  const entries=[],pinned=new Set(),fixedEdges=new Set();
  let disposed=false;
  function dispose(){if(!disposed){disposed=true;for(const g of baked)g.dispose();}}
  try{
    for(const mesh of meshes) {
      if(!mesh?.isMesh || mesh.isSkinnedMesh || mesh.isInstancedMesh)throw Error('Expected static terrain mesh');
      mesh.updateWorldMatrix(true,false);
      const geo=mesh.geometry,pos=geo?.getAttribute('position');
      if(!pos||pos.itemSize!==3)throw Error('Terrain needs 3D positions');
      const box=new THREE.Box3().setFromBufferAttribute(pos).applyMatrix4(mesh.matrixWorld);
      if(!touches([box.min.x,box.min.z,box.max.x,box.max.z]))continue;
      const count=geo.index?.count??pos.count;
      faceTotal+=count/3;
      vertexTotal+=pos.count;
      if(faceTotal>(field.maxFaces??Infinity) || vertexTotal>(field.maxVertices??Infinity))
        throw Error('Third Ford source mesh budget');
      if(count%3||geo.drawRange.start!==0||geo.drawRange.count<count||Object.keys(geo.morphAttributes).length||
        Math.abs(mesh.matrixWorld.determinant())<1e-12)throw Error('Expected triangles, non-singular transform and full static draw range');
      const normals=geo.attributes.normal,attrs=Object.entries(geo.attributes).filter(([n])=>n!=='position'&&n!=='normal');
      for(const [name,a] of attrs)if(a.itemSize>4||a.isFloat16BufferAttribute||a.count!==pos.count||a.isInstancedBufferAttribute)
        throw Error('Unsupported terrain attribute '+name+'; supply a static terrain export');
      const vertices=[],faces=[],mids=new Map();
      for(let i=0;i<pos.count;i++){
        const local=new THREE.Vector3().fromBufferAttribute(pos,i),p=local.clone().applyMatrix4(mesh.matrixWorld);
        vertices.push({p,key:key(p),local,src:i});
      }
      const groups=geo.groups.length?geo.groups:[{start:0,count,materialIndex:0}];
      let cursor=0;
      for(let gi=0;gi<groups.length;gi++){
        const g=groups[gi];
        if(g.start!==cursor||g.count%3||g.count<=0||g.start+g.count>count)throw Error('Expected contiguous triangle material groups');
        for(let j=g.start;j<g.start+g.count;j+=3){
          const ids=geo.index?[geo.index.getX(j),geo.index.getX(j+1),geo.index.getX(j+2)]:[j,j+1,j+2];
          faces.push({ids,gi});
          const locked=field.lock?.(...ids.map(i=>vertices[i].p));
          for(let k=0;k<3;k++){
            const a=vertices[ids[k]].key,b=vertices[ids[(k+1)%3]].key,id=edge(a,b);
            if(locked){lockedEdges.add(id);pinned.add(a);pinned.add(b);}
            edgeCount.set(id,(edgeCount.get(id)||0)+1);
          }
        }
        cursor+=g.count;
      }
      if(cursor!==count)throw Error('Incomplete material groups');
      work.push({mesh,geo,pos,normals,attrs,vertices,faces,mids,groups});
    }
    // Edges with no included neighbour stay at their original world height.
    for(const [id,n] of edgeCount)if(n!==2){
      fixedEdges.add(id);const [a,b]=id.split('|');pinned.add(a);pinned.add(b);
    }
    const faceBox=(p,q,r)=>[Math.min(p.x,q.x,r.x),Math.min(p.z,q.z,r.z),Math.max(p.x,q.x,r.x),Math.max(p.z,q.z,r.z)];
    const faceLimit=Math.min(field.maxFaces??Infinity,faceTotal+(field.maxAddedFaces??Infinity));
    for(let pass=0;;pass++){
      const splits=new Set();
      for(const w of work)for(const f of w.faces){
        const v=f.ids.map(i=>w.vertices[i]);
        if(!touches(faceBox(...v.map(a=>a.p))))continue;
        if(lockedEdges.size && v.some((a,j)=>lockedEdges.has(edge(a.key,v[(j+1)%3].key))))continue;
        for(let j=0;j<3;j++){
          const a=v[j],b=v[(j+1)%3];
          if(xzDistance(a.p,b.p)>field.gridM) splits.add(edge(a.key,b.key));
        }
      }
      if(!splits.size)break;
      if(pass>=18)throw Error('Refinement did not converge. Check units and source triangles.');
      for(const w of work){
        function mid(i,j) {
          const id=edge(i,j);if(w.mids.has(id))return w.mids.get(id);
          if(++vertexTotal>(field.maxVertices??Infinity))throw Error('Third Ford vertex budget');
          const a=w.vertices[i],b=w.vertices[j],p=a.p.clone().lerp(b.p,.5),pk=key(p);
          if(fixedEdges.has(edge(a.key,b.key))){
            pinned.add(pk);fixedEdges.add(edge(a.key,pk));fixedEdges.add(edge(pk,b.key));
          }
          const n=w.vertices.push({p,key:pk,local:a.local.clone().lerp(b.local,.5),parents:[i,j]})-1;
          w.mids.set(id,n);return n;
        }
        const next=[];
        for(const f of w.faces) {
          const vs=f.ids,ss=vs.map((a,j)=>splits.has(edge(w.vertices[a].key,w.vertices[vs[(j+1)%3]].key)));
          const n=ss.filter(Boolean).length;
          if(!n){next.push(f);continue;}
          if((faceTotal+=n)>faceLimit)throw Error('Terrain split budget reached at pass '+pass+', '+faceTotal+' > '+faceLimit+' ('+w.mesh.name+')');
          const start=n===1?ss.indexOf(true):n===2?(ss.indexOf(false)+1)%3:0;
          const [a,b,c]=[0,1,2].map(j=>vs[(start+j)%3]);
          const ab=mid(a,b);
          const emit=(i,j,k)=>next.push({ids:[i,j,k],gi:f.gi});
          if(n===1){emit(a,ab,c);emit(ab,b,c);continue;}
          const bc=mid(b,c);
          if(n===2){emit(a,ab,c);emit(ab,bc,c);emit(ab,b,bc);continue;}
          const ca=mid(c,a);emit(a,ab,ca);emit(ab,b,bc);emit(ca,bc,c);emit(ab,bc,ca);
        }
        w.faces=next;
      }
    }
    if(field.pinFace)for(const w of work)for(const f of w.faces){const vs=f.ids.map(i=>w.vertices[i]);if(field.pinFace(...vs.map(v=>v.p)))for(const v of vs)pinned.add(v.key);}
    for(const w of work){
      let moved=0,cut=0,fill=0,offSurface=0;
      const inv=w.mesh.matrixWorld.clone().invert(),elements=inv.elements;
      const localUp=new THREE.Vector3(elements[4],elements[5],elements[6]);
      const deltas=new Float64Array(w.vertices.length),probe={};
      for(let i=0;i<w.vertices.length;i++){
        const v=w.vertices[i];if(pinned.has(v.key))continue;
        const dy=field.delta(v.p.x,v.p.z,probe);if(Math.abs(dy)<1e-5)continue;
        const base=host.groundY(v.p.x,v.p.z,probe.stationM,probe.side);
        if(!Number.isFinite(base))throw Error('Missing native surface while fitting '+w.mesh.name);
        if(Math.abs(base-v.p.y)>(field.skinTolerance??.15)){offSurface++;continue;} // e.g. a buried face behind the native skin
        deltas[i]=dy;moved++;cut=Math.min(cut,dy);fill=Math.max(fill,dy);
        const r=byUnit[probe.unit]??={changed:0,cutM:0,fillM:0};
        r.changed++;r.cutM=Math.min(r.cutM,dy);r.fillM=Math.max(r.fillM,dy);
      }
      if(!moved)continue;
      const geo=new THREE.BufferGeometry();baked.push(geo);geo.name=w.geo.name;
      geo.userData={...w.geo.userData};
      const len=w.vertices.length,coords=new Float32Array(len*3);
      const zeros=()=>Array.from({length:len},()=>new THREE.Vector3());
      const oldFace=zeros(),newFace=zeros(),affected=new Uint8Array(len);
      const originalNormals=w.normals?zeros():oldFace;
      const newNormals=new Float32Array(len*3);
      const copies=w.attrs.map(([name,attr])=>({name,attr,values:new Float64Array(len*attr.itemSize)}));
      for(let i=0;i<len;i++){
        const v=w.vertices[i],par=v.parents;
        v.fitted=v.local.clone().addScaledVector(localUp,deltas[i]);v.fitted.toArray(coords,3*i);
        if(w.normals){
          if(par)originalNormals[i].copy(originalNormals[par[0]]).lerp(originalNormals[par[1]],.5);
          else originalNormals[i].fromBufferAttribute(w.normals,v.src);
        }
        for(const {attr,values} of copies)for(let k=0;k<attr.itemSize;k++){
          const n=attr.itemSize;
          values[n*i+k]=par?(values[n*par[0]+k]+values[n*par[1]+k])*.5:attr.getComponent(v.src,k);
        }
      }
      const ix=[],a=new THREE.Vector3(),b=new THREE.Vector3(),nn=new THREE.Vector3();
      let gi=-1,start=0;
      for(const f of w.faces){
        if(f.gi!==gi){
          if(gi>=0)geo.addGroup(start,ix.length-start,w.groups[gi].materialIndex);
          start=ix.length;gi=f.gi;
        }
        ix.push(...f.ids);
        const [u,v,k]=f.ids.map(i=>w.vertices[i]);
        for(const [attr,out] of [['local',oldFace],['fitted',newFace]]){
          a.subVectors(v[attr],u[attr]);b.subVectors(k[attr],u[attr]);nn.crossVectors(a,b);
          for(const i of f.ids)out[i].add(nn);
        }
        if(f.ids.some(i=>deltas[i]!==0)){
          host.onMovedFace?.(u.p,v.p,k.p);
          for(const i of f.ids)affected[i]=1;
        }
      }
      if(gi>=0)geo.addGroup(start,ix.length-start,w.groups[gi].materialIndex);
      const rot=new THREE.Quaternion(),change=Array(len);
      for(let i=0;i<len;i++){
        if(prepared && w.normals && (!affected[i] || pinned.has(w.vertices[i].key))){
          originalNormals[i].toArray(newNormals,3*i);
          continue;
        }
        nn.copy(originalNormals[i]).normalize();
        if(affected[i]&&oldFace[i].lengthSq()>1e-20&&newFace[i].lengthSq()>1e-20){
          rot.setFromUnitVectors(oldFace[i].normalize(),newFace[i].normalize());
          nn.applyQuaternion(rot);change[i]=rot.clone();
        }
        nn.toArray(newNormals,3*i);
      }
      geo.setIndex(ix);geo.setAttribute('position',new THREE.BufferAttribute(coords,3));
      geo.setAttribute('normal',new THREE.BufferAttribute(newNormals,3));
      for(const {name,attr,values} of copies){
        const Ctor=attr.isInterleavedBufferAttribute?attr.data.array.constructor:attr.array.constructor;
        const out=new THREE.BufferAttribute(new Ctor(values.length),attr.itemSize,attr.normalized);
        out.name=attr.name;out.gpuType=attr.gpuType;
        for(let i=0;i<len;i++){
          if(name==='tangent' && change[i]){
            a.fromArray(values,attr.itemSize*i).applyQuaternion(change[i]).normalize().toArray(values,attr.itemSize*i);
          }
          for(let k=0;k<attr.itemSize;k++)out.setComponent(i,k,values[attr.itemSize*i+k]);
        }
        geo.setAttribute(name,out);
      }
      geo.computeBoundingBox();geo.computeBoundingSphere();
      entries.push({source:w.mesh,geometry:geo,report:{moved,cutM:cut,fillM:fill,offSurface,
        sourceTriangles:w.geo.index?w.geo.index.count/3:w.pos.count/3,outputTriangles:ix.length/3}});
    }
    return {entries,byUnit,dispose};
  }catch(e){dispose();throw e;}
}
