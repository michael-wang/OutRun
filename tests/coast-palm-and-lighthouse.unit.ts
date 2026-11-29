import {it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {Scene,InstancedMesh,Matrix4,Vector3,Color} from 'three';
import {coconutPalm,COCONUT_DRAW_DISTANCE} from '../src/coast-coconut-palms';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {addCoastNature,loadCoastNature} from '../src/coast-nature';
import {kentingHero,LIGHTHOUSE_BAND_COLORS,LIGHTHOUSE_CAP_COLOR} from '../src/assets/kenting-hero-kit';

it('uses one small opaque coconut template; only a minority of trees and primarily on the sea side',async()=>{
 const part=coconutPalm.parts[0],vertexCount=part.position.length/3;
 expect(vertexCount/3).toBeLessThan(900);
 expect(part.texture).toBeUndefined();
 expect(part.color).toHaveLength(part.position.length);
 vi.stubGlobal('fetch',async(url:string)=>({ok:true,json:async()=>JSON.parse(readFileSync('public/'+String(url).replace(/^\//,''),'utf8'))}));
 try{
  await loadCoastNature();
  const {track}=coastWorkerRoad(),treeRoots=new Set<string>();let sea=0,inland=0;
  const m=new Matrix4(),v=new Vector3();
  const nearest=Array.from({length:Math.ceil(track.length/5)},(_,i)=>track.sample(i*5));
  for(let start=0;start<track.length;start+=1000){
   const scene=new Scene();addCoastNature(scene,track.sample,start,Math.min(start+1000,track.length));
   for(const o of scene.children)if(o instanceof InstancedMesh&&o.userData.coastShadowGroup==='vegetation'){
    const palm=o.geometry.getAttribute('position').count===vertexCount;
    if(palm)expect(o.userData.nature.far).toBe(COCONUT_DRAW_DISTANCE);
    for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,m);v.setFromMatrixPosition(m);
     treeRoots.add(v.toArray().map(n=>n.toFixed(3)).join(','));
     if(palm){
      const best=nearest.reduce((a,b)=>Math.hypot(v.x-a.position.x,v.z-a.position.z)<Math.hypot(v.x-b.position.x,v.z-b.position.z)?a:b);
      const lateral=v.clone().sub(best.position).dot(best.right);
      if(lateral<0){expect(lateral).toBeLessThan(-16);sea++;}else inland++;
     }
    }
   }
  }
  expect(sea).toBeGreaterThan(35);
  expect(sea).toBeGreaterThan(inland*2);
  expect((sea+inland)/treeRoots.size).toBeGreaterThan(.04);
  expect((sea+inland)/treeRoots.size).toBeLessThan(.14);
 }finally{vi.unstubAllGlobals();}
});

it('shares alternating white and red masonry, with the original lighthouse gallery and optic',()=>{
 const a=kentingHero('gallery-lighthouse'),b=kentingHero('gallery-lighthouse');
 expect(a.geometry).toBe(b.geometry);
 expect(a.material).toBe(b.material);
 const g=a.geometry,p=g.getAttribute('position'),colors=g.getAttribute('color'),index=g.index!;
 const tones=LIGHTHOUSE_BAND_COLORS.map(hex=>new Color(hex));
 const heights=[5.4,10.8,16.2,21.6,27];
 const bands=heights.map(()=>new Set<number>());
 for(let i=0;i<index.count;i+=3){
  const p0=index.getX(i),p1=index.getX(i+1),p2=index.getX(i+2);
  const y=(p.getY(p0)+p.getY(p1)+p.getY(p2))/3;
  const band=heights.findIndex(hi=>y<hi);
  if(band<0)continue;
  const which=tones.findIndex(c=>Math.abs(c.r-colors.getX(p0))+Math.abs(c.g-colors.getY(p0))+Math.abs(c.b-colors.getZ(p0))<1e-5);
  if(which>=0)bands[band].add(which);
 }
 expect(bands.map(s=>Array.from(s))).toEqual([[0],[1],[0],[1],[0]]);
 const cap=new Color(LIGHTHOUSE_CAP_COLOR);
 expect(Array.from({length:p.count},(_,i)=>i).some(i=>p.getY(i)>29.9&&Math.abs(cap.r-colors.getX(i))+Math.abs(cap.g-colors.getY(i))+Math.abs(cap.b-colors.getZ(i))<1e-5)).toBe(true);
 expect(g.boundingBox!.max.y).toBeGreaterThan(31);
});
