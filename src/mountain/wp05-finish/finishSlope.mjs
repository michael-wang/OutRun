import {replaceTerrain} from './replaceTerrain.mjs';

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const dims=['aheadM','acrossM','inlandM','roadwardM','crownM'];
function validateBounds(box){
  if(!Array.isArray(box)||box.length!==2||!box.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))
      ||!box[0].every((n,i)=>n<box[1][i]))throw Error('Supply the picked plinth bounds in Crest-local coordinates');
}

// +u toward the road (+X in the v2 Crest frame), +v along the short side towards the finish.
export function finishFrame(THREE,crestRoot,layout){
  const {nearPlinth,farPlinth}=layout;validateBounds(nearPlinth);validateBounds(farPlinth);
  crestRoot.updateWorldMatrix(true,false);
  const world=(x,y,z)=>crestRoot.localToWorld(new THREE.Vector3(x,y,z));
  const [lo,hi]=nearPlinth,m=(lo[0]+hi[0])*.5,origin=world(m,hi[1],hi[2]);
  const u=world(m+1,hi[1],hi[2]).sub(origin).normalize();
  const v=world(m,hi[1],hi[2]+1).sub(origin).normalize();
  const y=world(m,hi[1]+1,hi[2]).sub(origin).normalize();
  if(y.y<.99999||Math.abs(u.dot(v))>.0001||Math.abs(u.y)+Math.abs(v.y)>.0001)
    throw Error('Expected an upright Y-up orthogonal Crest frame');
  const far=world((farPlinth[0][0]+farPlinth[1][0])/2,farPlinth[1][1],farPlinth[0][2]);
  if(far.clone().sub(origin).dot(v)<=layout.sections.at(-1).aheadM+3)
    throw Error('Verify near/far plinth selection and +Z towards finish');
  const width=world(hi[0],hi[1],hi[2]).distanceTo(world(lo[0],hi[1],hi[2]));
  return {origin,u,v,topY:origin.y,bottomY:world(m,lo[1],hi[2]).y,width};
}

export function buildFinishSlope(THREE, {meshes,crestRoot,layout,groundY,clearanceXZ}){
  if(typeof groundY!=='function'||typeof clearanceXZ!=='function')throw Error('Expected original terrain Y and signed keep-out clearance in world metres');
  const sections=layout.sections;
  if(!Array.isArray(sections)||sections.length<2||sections[0].aheadM!==0||
    sections.some((s,i)=>!dims.every(k=>Number.isFinite(s[k]))||Math.min(s.roadwardM,s.inlandM)<=0||
      (i>0&&s.aheadM<=sections[i-1].aheadM))||
    ![layout.maxCutM,layout.maxFillM,layout.gridM].every(n=>Number.isFinite(n)&&n>0))throw Error('Invalid site sections');
  const f=finishFrame(THREE,crestRoot,layout);
  const p=(u,v)=>[f.origin.x+u*f.u.x+v*f.v.x,f.origin.z+u*f.u.z+v*f.v.z];
  const ground=(u,v)=>{
    const [x,z]=p(u,v),h=groundY(x,z);
    if(!Number.isFinite(h))throw Error('Missing original site ground at '+[x,z]);
    return h;
  };
  const clear=(x,z)=>{
    const d=clearanceXZ(x,z);
    if(!Number.isFinite(d))throw Error('Expected a finite distance to the measured keep-out area');
    return d;
  };
  const atWall=sections[0];
  if(Math.abs(atWall.acrossM)+1.2>=f.width*.5)throw Error('Contact samples fall outside the picked plinth');
  // Select a real level along the plinth side; never grade a yard up to the eaves.
  const contact=clamp(ground(atWall.acrossM,0)+atWall.crownM,f.bottomY+.22,f.topY-.42);
  const wallProbes=[-.95,0,.95].map(k=>{
    const u=atWall.acrossM+k,[x,z]=p(u,0),y=ground(u,0);
    return {worldXZ:[x,z],nativeY:y,clearanceM:clear(x,z),adjustM:contact-y};
  });
  if(wallProbes.some(q=>q.adjustM>layout.maxFillM||q.adjustM< -layout.maxCutM||
    q.clearanceM<layout.gridM+1.6))return {status:'contact-out-of-range',entries:[],wallProbes,dispose(){}};
  const rows=sections.map((s,i)=>{
    const centre=ground(s.acrossM,s.aheadM);
    const crossGrade=(ground(s.acrossM+1,s.aheadM)-ground(s.acrossM-1,s.aheadM))*.5;
    return {...s,height:i===0?contact:centre+s.crownM,grade:i===0?0:clamp(.34*crossGrade,-.20,.20)};
  });
  const end=rows.at(-1).aheadM;
  const minU=Math.min(...rows.map(s=>s.acrossM))-Math.max(...rows.map(s=>s.inlandM));
  const maxU=Math.max(...rows.map(s=>s.acrossM))+Math.max(...rows.map(s=>s.roadwardM));
  const corners=[p(minU,-.4),p(maxU,-.4),p(maxU,end),p(minU,end)];
  const box=[Math.min(...corners.map(c=>c[0])),Math.min(...corners.map(c=>c[1])),
    Math.max(...corners.map(c=>c[0])),Math.max(...corners.map(c=>c[1]))];
  // Restrict subdivision to each section's oriented extent, including the narrow tail.
  const strips=rows.slice(1).map((b,i)=>{
    const a=rows[i],lo=Math.min(a.acrossM,b.acrossM),hi=Math.max(a.acrossM,b.acrossM);
    return [lo-Math.max(a.inlandM,b.inlandM),i===0?-.4:a.aheadM,
      hi+Math.max(a.roadwardM,b.roadwardM),b.aheadM];
  });
  function touchesTriangle(points){
    const uv=points.map(a=>{
      const x=a.x-f.origin.x,z=a.z-f.origin.z;
      return [x*f.u.x+z*f.u.z,x*f.v.x+z*f.v.z];
    });
    const axes=[[1,0],[0,1],...uv.map((a,i)=>{
      const b=uv[(i+1)%3];return [a[1]-b[1],b[0]-a[0]];
    })];
    return strips.some(([x0,y0,x1,y1])=>axes.every(([nx,ny])=>{
      const q=uv.map(a=>a[0]*nx+a[1]*ny);
      const lo=(nx>=0?x0:x1)*nx+(ny>=0?y0:y1)*ny;
      const hi=(nx>=0?x1:x0)*nx+(ny>=0?y1:y0)*ny;
      return Math.max(...q)>=lo && Math.min(...q)<=hi;
    }));
  }
  function delta(x,z,y){
    const dx=x-f.origin.x,dz=z-f.origin.z;
    const u=dx*f.u.x+dz*f.u.z,v=dx*f.v.x+dz*f.v.z;
    if(v<=-.4||v>=end||u<=minU||u>=maxU)return 0;
    let i=0;while(i<rows.length-2&&rows[i+1].aheadM<v)i++;
    const a=rows[i],b=rows[i+1];
    const t=clamp((v-a.aheadM)/(b.aheadM-a.aheadM),0,1),ease=smooth(t);
    const side=u-mix(a.acrossM,b.acrossM,ease);
    const width=side<0?mix(a.inlandM,b.inlandM,ease):mix(a.roadwardM,b.roadwardM,ease);
    const q=Math.abs(side)/width;
    if(q>=1)return 0;
    // Short, gently graded interior and a distinctly steeper road-facing return.
    const round=side>0?.42:.22;
    const across=1-smooth((q-round)/(1-round));
    const taper=smooth((v+.4)/.4)*smooth((end-v)/Math.min(8,end*.48));
    const d=clear(x,z);
    const mask=smooth((d-layout.gridM-.05)/1.5);
    const target=mix(a.height,b.height,t)+side*mix(a.grade,b.grade,ease);
    return mask*taper*across*clamp(target-y,-layout.maxCutM,layout.maxFillM);
  }
  const result=replaceTerrain(THREE,meshes,{box,delta,touchesTriangle,gridM:layout.gridM},groundY);
  // Confirm the actual rebuilt triangles intersect the exposed vertical range of
  // the plinth at its edge. The design field alone cannot establish this on a seam.
  if(!result.entries.length)return {...result,status:'no-surface',wallProbes};
  try {
    const skins=result.entries.map(({source,geometry})=>{
      const m=new THREE.Mesh(geometry,source.material);
      m.matrixWorld.copy(source.matrixWorld);return m;
    });
    const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
    const margin=.18;
    for(const sample of wallProbes){
      const [x,z]=sample.worldXZ;
      ray.set(new THREE.Vector3(x,f.topY+layout.maxFillM+2,z),down);
      const hit=ray.intersectObjects(skins,false)[0];
      sample.fittedY=hit?.point.y??null;
      sample.onBase=Boolean(hit && sample.fittedY>=f.bottomY+margin && sample.fittedY<=f.topY-margin);
    }
    if(!wallProbes.every(s=>s.onBase)){
      result.dispose();return {status:'missed-plinth',entries:[],wallProbes,dispose(){}};
    }
    return {...result,status:'built',wallProbes,contactY:contact,
      sections:rows.map(r=>({worldXZ:p(r.acrossM,r.aheadM),...r}))};
  } catch(error){result.dispose();throw error;}
}
