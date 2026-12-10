import {
  bakeFanCover, coverAttribute, fanArea, fanDelta, makeFanMaterials, verifyFanV2
} from './thirdFordFanV2.mjs';
import {bounds, overlap} from './reliefField.mjs';
import {buildValleyPatch} from './buildValleyPatch.mjs';

const prefix = 'Valley_right_graded_banks_and_main_road_bed_';
const targets = new Set([1, 6, 7, 4, 5].map(i => prefix + i));
const thirdWindowXZ = [-472, 4250, -377, 4445];
const head = -469, end = -415; // On the uphill side of the protected through-road.
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => { const t = clamp(x); return t*t*(3-2*t); };
const bell = x => Math.exp(-x*x);

export const isBank = name => targets.has(name);

export function triangleBox(a, b, c) {
  return [Math.min(a.x,b.x,c.x), Math.min(a.z,b.z,c.z),
          Math.max(a.x,b.x,c.x), Math.max(a.z,b.z,c.z)];
}

export function section(x, shift = 0) {
  const t = (x-head)/(end-head);
  const fan = smooth((t-.62)/.30);
  const z = 4410 - 1.45*(x+465) + 7*Math.sin((x+465)/9) + shift;
  return {z, width:12+15*fan, t, fan};
}

export function drainage(shift = 0) {
  const units = [];
  for (let x=head; x<end; x+=4) {
    const b = Math.min(end,x+4);
    const a0 = section(x,shift), a1 = section(b,shift);
    // Center Z decreases and width grows. Each box covers one short reach.
    units.push({box:[x,a1.z-a1.width,b,a0.z+a1.width]});
  }

  function delta(x,z,probe) {
    const {z:center,width,t,fan} = section(x,shift);
    const q = (z-center)/width;
    if (t<=0 || t>=1 || Math.abs(q)>=1) return 0;
    const envelope = smooth(t/.10)*smooth((1-t)/.12)*smooth((1-Math.abs(q))/.25);
    const cut = -5.2*(1-.96*fan)*bell(q/(.44-.15*fan));
    const fill = 3*fan*(bell((q-.14)/.68)+.35*bell((q+.49)/.30));
    if (probe) Object.assign(probe,{unit:'thirdFord',side:'right'});
    return envelope*(cut+fill);
  }
  return {units,gridM:2.4,delta};
}

// Vertical ray against native world-space triangles. Both windings participate.
// Bins contain only triangles reaching the survey window. The highest hit wins.
export function rayIndex(windowXZ=thirdWindowXZ) {
  const columns = new Map();
  let refs = 0;

  function add(name,a,b,c) {
    const box = triangleBox(a,b,c);
    if (!overlap(box,windowXZ)) return;
    const ux=b.x-a.x, uz=b.z-a.z, vx=c.x-a.x, vz=c.z-a.z;
    const det=ux*vz-uz*vx;
    if (Math.abs(det)<1e-9) return;
    const tri={name,box,x:a.x,z:a.z,y:a.y,ux,uz,vx,vz,det,
               uy:b.y-a.y,vy:c.y-a.y};
if (a.cover !== undefined) {
      tri.cover = a.cover;
      tri.coverU = b.cover - a.cover;
      tri.coverV = c.cover - a.cover;
    }
    const last=Math.floor(Math.min(box[2],windowXZ[2])/4);
    for(let k=Math.floor(Math.max(box[0],windowXZ[0])/4); k<=last; k++) {
      if (++refs>90000) throw Error('Third Ford ray index budget');
      if (!columns.has(k)) columns.set(k,[]);
      columns.get(k).push(tri);
    }
  }

  function hit(x,z) {
    let best;
    for (const p of columns.get(Math.floor(x/4)) || []) {
      if (z<p.box[1] || z>p.box[3]) continue;
      const dx=x-p.x,dz=z-p.z;
      const u=(dx*p.vz-dz*p.vx)/p.det, v=(p.ux*dz-p.uz*dx)/p.det;
      if (u< -1e-8 || v< -1e-8 || u+v>1+1e-8) continue;
      const y=p.y+u*p.uy+v*p.vy;
      if (!best || y > best.y) {
        best = {name: p.name, y};
        if (p.cover !== undefined)
          best.cover = p.cover + u * p.coverU + v * p.coverV;
      }
    }
    return best;
  }
  return {add,hit};
}

function survey(T,earth,replacements=new Map(),area=thirdWindowXZ) {
  const rays=rayIndex(area);
  const v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  let triangles=0;
  for (const mesh of earth) {
    mesh.updateWorldMatrix(true,false);
    const g=replacements.get(mesh) ?? mesh.geometry;
    const pos=g.getAttribute('position'), ix=g.index, count=ix?.count ?? pos.count;
    if ((triangles+=count/3)>350000) throw Error('Third Ford survey budget');
    const cover=g.getAttribute(coverAttribute);
    for(let i=0;i<count;i+=3) {
for (let j = 0; j < 3; j++) {
        const k = ix?.getX(i + j) ?? i + j;
        v[j].fromBufferAttribute(pos, k).applyMatrix4(mesh.matrixWorld);
        v[j].cover = cover?.getX(k);
      }
      rays.add(mesh.name,v[0],v[1],v[2]);
    }
  }
  return rays.hit;
}

export function checkedPath(shift,hit) {
  const samples=[];
  for(let x=-465;x<=end-4;x+=2) {
    const {z,width,t}=section(x,shift), center=hit(x,z);
    if (!center || !isBank(center.name) || !Number.isFinite(center.y)) return;
    if (samples.length && center.y>samples.at(-1).y+.55) return;
    samples.push({x,z,y:center.y,name:center.name});
    for(const q of t>.78 ? [-.55,.55] : [-.32,.32]) {
      const flank=hit(x,z+q*width);
      if (!flank || !isBank(flank.name)) return;
    }
  }
  return samples[0].y-samples.at(-1).y>22 ? samples : undefined;
}

export function verifyFit(shift,field,before,after) {
  const path=checkedPath(shift,after);
  if (!path) throw Error('Disconnected fitted third-ford surface');
  for(const {x,z} of path) {
    const {width}=section(x,shift);
    for(const q of [-.55,0,.55]) {
      const zz=z+q*width, a=before(x,zz), b=after(x,zz);
      const expected=field.delta(x,zz);
      if (!a || !b || !isBank(b.name) ||
          Math.abs(b.y-a.y-expected)>Math.max(.45,.30*Math.abs(expected)))
        throw Error('Third-ford profile mismatch at '+x+','+zz.toFixed(2));
    }
  }
  return path;
}

export function mountThirdFord(T,earth,guards,priorFaces,signal) {
  signal.throwIfAborted();
  const started=performance.now();
  const meshes=earth.filter(m=>isBank(m.name));
  if (meshes.length!==5 || new Set(meshes.map(m=>m.name)).size!==5)
    throw Error('Third Ford right-bank inventory changed');
  if (!guards.length) throw Error('Missing third-ford protections');

  const before=survey(T,earth);
  const protectedBoxes=[
    ...guards.map(g=>bounds(g.polygonXZ,g.marginM+.25)),
    ...priorFaces
  ];
  const intersectsProtection=box=>protectedBoxes.some(b=>overlap(b,box));
  let field,shift; const probes=[];
  for (const dz of [0,-4,4]) {
    const candidate=drainage(dz);
    const coll=guards.filter(g=>candidate.units.some(u=>overlap(u.box,bounds(g.polygonXZ,g.marginM+.25)))).map(g=>g.id); const prior=priorFaces.filter(p=>candidate.units.some(u=>overlap(u.box,p))).length; const trace=[]; const checked=checkedPath(dz,(x,z)=>{const p=before(x,z);trace.push({x,z,p});return p;}); probes.push({dz,coll,prior,checked:!!checked,last:trace.slice(-3)}); if (coll.length||prior) continue;
    if (checkedPath(dz,before)) { field=candidate; shift=dz; break; }
  }
  if (!field) { console.info('WR third Ford survey '+JSON.stringify(probes)); throw Error('No continuous clear native drainage corridor'); }

  // Lock complete original faces, including long triangles crossing a guard.
  // Limits apply during construction, before geometry is installed.
  const inventory=meshes.map(m=>{const g=m.geometry,p=g.getAttribute("position");return [m.name,(g.index?.count??p.count)/3,p.count];}); const sourceTris=inventory.reduce((a,b)=>a+b[1],0), sourceVerts=inventory.reduce((a,b)=>a+b[2],0);
  console.info("WR third Ford native inventory "+JSON.stringify({sourceTris,sourceVerts,inventory}));
  Object.assign(field,{
    lock:(a,b,c)=>intersectsProtection(triangleBox(a,b,c)),
    maxFaces:Math.min(180000,sourceTris+9000), maxAddedFaces:9000,
    maxVertices:Math.min(260000,sourceVerts+11000), skinTolerance:.015
  });
  const patch=buildValleyPatch(T,meshes,null,{
    groundY:(x,z)=>before(x,z)?.y
  },field);
  const originals=new Map();
  function dispose() {
    for (const e of patch.entries)
      if (originals.has(e.source) && e.source.geometry===e.geometry)
        e.source.geometry=originals.get(e.source);
    patch.dispose();
  }

  try {
    const replacements=new Map(patch.entries.map(e=>[e.source,e.geometry]));
    const fitted=verifyFit(shift,field,before,survey(T,earth,replacements));
    signal.throwIfAborted();
    for (const e of patch.entries) {
      originals.set(e.source,e.source.geometry);
      e.source.geometry=e.geometry;
    }
    console.info('WR third Ford', {
      shift, elapsedMs:Math.round(performance.now()-started),
      anchors:[0,.20,.42,.62,.83,1].map(t=>Math.round(t*(fitted.length-1))).map(i=>({
        ...fitted[i], nativeY:before(fitted[i].x,fitted[i].z).y
      })),
      meshes:patch.entries.map(e=>({name:e.source.name,...e.report}))
    });
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}



// Material-neutral outwash fan on the lower slope. The head is below the
// through road at x=-387 or farther west, and the thin toe stays out of
// the wash bed and race markers. The upper gully need not be enabled.
export function mountThirdFordToe(T,earth,guards,signal,fanV2=false) {
 signal.throwIfAborted();
 const area=fanArea;
 const matches=earth.filter(m=>m.name===prefix+1);
 const target=matches[0];
 if(matches.length!==1 || !guards.length)throw Error('Missing or ambiguous native lower slope or protections');
 const before=survey(T,earth,new Map(),area);
 const w=[[-378,4312],[-373,4305],[-369,4298],[-363,4291]];
 const guarded=guards.map(g=>bounds(g.polygonXZ,g.marginM+.3));
 const intersectsGuard=q=>guarded.some(b=>overlap(q,b));
 function delta(x,z,probe) {
  const t=(x-area[0])/(area[2]-area[0]);
  if(t<=0||t>=1)return 0;
  const mid=4314-22*t+4*Math.sin(t*Math.PI);
  const width=11+32*t;
  const u=(z-mid)/width;
  if(Math.abs(u)>=1)return 0;
  const taper=smooth(t/.17)*smooth((1-t)/.22)*smooth((1-Math.abs(u))/.28);
  const crown=3.6*bell((t-.49)/.68)*bell((u+.22)/.75);
  const southern=1.35*bell((t-.68)/.38)*bell((u-.49)/.33);
  const shallowRill=.58*bell((u-.26+.17*t)/.171)*bell((t-.46)/.42);
  if(probe)probe.unit='thirdFordToe';
  return taper*(crown+southern-shallowRill);
 }
 const field={units:[{box:area}],gridM:2.2,maxAddedFaces:6600,maxVertices:155000,maxFaces:150000,skinTolerance:.045,
  lock:(a,b,c)=>intersectsGuard(triangleBox(a,b,c)),delta:fanV2 ? fanDelta : delta};
 const inputWitness=w.map(([x,z])=>before(x,z));
 if(inputWitness.some(h=>h?.name!==target.name))throw Error('The lower fan does not land on the same native bank');
 const patch=buildValleyPatch(T,[target],null,{groundY:(x,z)=>before(x,z)?.y},field);
const original = target.geometry;
 const originalMaterial = target.material;
 let skin;
 let entry;
 function dispose() {
   if (entry && target.geometry === entry.geometry) target.geometry = original;
   if (skin && target.material === skin.material) target.material = originalMaterial;
   skin?.dispose();
   patch.dispose();
 }

 try {
   entry = patch.entries[0];
   if (patch.entries.length !== 1 || entry?.source !== target ||
       !entry.report.moved || entry.geometry === original)
     throw Error('Lower fan did not produce one fitted native bank');

   if (fanV2)
     bakeFanCover(T, target, entry.geometry, before, field.lock, triangleBox);

   const result = survey(T, earth, new Map([[target, entry.geometry]]), area);
   let response;
   if (fanV2) {
     response = verifyFanV2(before, result, target.name);
     skin = makeFanMaterials(T, originalMaterial);
   } else {
     response = w.map(([x,z],i) => {
       const h = result(x,z);
       return [x,z,h?.name === target.name ? h.y - inputWitness[i].y : null];
     });
     if (response.some(p => p[2] === null) ||
         Math.max(...response.map(p => p[2])) < 1.25 ||
         response.filter(p => p[2] > .35).length < 3)
       throw Error('Lower fan witness profile not placed ' + JSON.stringify(response));
   }

   signal.throwIfAborted();
   target.geometry = entry.geometry;
   if (skin) target.material = skin.material;
   console.info(fanV2 ? 'WR third Ford fan V2 mounted' : 'WR third Ford lower fan',
     {response, triangles: entry.report});
   return dispose;
 } catch (error) {
   dispose();
   throw error;
 }
}
