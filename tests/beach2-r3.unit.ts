import {afterEach,expect,it} from 'vitest';
import {coastWirePoint,coastWireSpanRenderable,buildCoastUtilityWires} from '../src/coast-roadside-geometry';
import {coastPoleLinks,COAST_WIRE_ACROSS} from '../src/coast-roadside-layout';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {setBeach2} from '../src/beach2-profile';
import {setBeachMacro,setSunsetRoute,setSunSide,setBeachVista,setBeachFlow,setCoastClose,setBeachPlan,setBeachLife} from '../src/beach-macro';
function setup(){setBeachMacro('right');setSunsetRoute(true);setSunSide('left');setBeachVista(true);setBeachFlow(true);setCoastClose(true);setBeachPlan(true);setBeachLife(true);setBeach2(true);return coastWorkerRoad().track;}
afterEach(()=>{setBeach2(false);setBeachMacro('none');setSunsetRoute(false);setSunSide(null);setBeachVista(false);setBeachFlow(false);setCoastClose(false);setBeachPlan(false);setBeachLife(false);});
it('chunk clipping retains identical boundary vertices and physical span endpoints',()=>{
 const t=setup(),left=buildCoastUtilityWires(t.sample,4000,5000)!,right=buildCoastUtilityWires(t.sample,5000,6000)!;
 const a=coastPoleLinks(4000,5000).at(-1)!,b=coastPoleLinks(5000,6000)[0];expect(a.from).toEqual(b.from);expect(a.to).toEqual(b.to);
 for(const across of COAST_WIRE_ACROSS){const P=coastWirePoint(t.sample,a.from,a.to,across,5000);for(const g of [left,right]){const v=g.getAttribute('position');let found=false;for(let i=0;i<v.count;i++)if(Math.abs(v.getX(i)-P[0])<.001&&Math.abs(v.getZ(i)-P[2])<.001&&Math.abs(Math.abs(v.getY(i)-P[1])-.018)<.001)found=true;expect(found).toBe(true);}}
 left.dispose();right.dispose();
});

it('preserves safely overhead road crossings and rejects terrain-contacting spans',()=>{const t=setup();for(const l of coastPoleLinks(4500,6000))expect(coastWireSpanRenderable(t.sample,l.from,l.to)).toBe(true);const l=coastPoleLinks(8909,9000)[0];expect(coastWireSpanRenderable(t.sample,l.from,l.to)).toBe(true);const geo=buildCoastUtilityWires(t.sample,l.from.d+.01,l.to.d-.01);expect(geo).not.toBeNull();geo?.dispose();expect(coastWireSpanRenderable(t.sample,{...l.from,height:.1},{...l.to,height:.1})).toBe(false);});
