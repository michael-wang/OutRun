import {expect,it} from 'vitest';
import {Color,Matrix4,Scene} from 'three';
import {MobileTrafficCue} from '../src/mobile-traffic-cue';

it('draws depth-tested chartreuse corners for distant traffic and clears them on approach',()=>{
 const scene=new Scene(),cue=new MobileTrafficCue(scene),pose=new Matrix4().makeTranslation(9,1,120);
 for(const gap of [-120,45,70,380,430])cue.add(gap,pose,2,1.5,4);
 cue.finish();expect(cue.lines.visible).toBe(false);
 cue.begin();cue.add(150,pose,2,1.5,4);cue.finish();
 const {geometry,material}=cue.lines;
 expect(geometry.drawRange.count).toBe(16);
 const v=geometry.getAttribute('position'),color=geometry.getAttribute('color'),lime=new Color('#d7ff00');
 expect(v.getX(0)).toBeGreaterThan(7.5);
 expect(v.getZ(0)).toBeCloseTo(117.68);
 expect(color.getX(0)).toBeCloseTo(lime.r);
 expect(color.getY(0)).toBeCloseTo(lime.g);
 expect(color.getW(0)).toBe(1);
 expect(material.depthTest).toBe(true);expect(material.depthWrite).toBe(false);
 cue.clear();expect(cue.lines.visible).toBe(false);expect(geometry.drawRange.count).toBe(0);
 cue.dispose();expect(scene.children).toHaveLength(0);
});

it('caps one draw at twelve cars',()=>{
 const cue=new MobileTrafficCue(new Scene()),pose=new Matrix4();
 for(let i=0;i<30;i++)cue.add(90,pose,2,1.5,4);
 cue.finish();
 expect(cue.lines.geometry.drawRange.count).toBe(12*16);
 expect(cue.lines.geometry.getAttribute('color').getW(0)).toBeGreaterThan(0);
 expect(cue.lines.geometry.getAttribute('color').getW(0)).toBeLessThan(1);
 cue.dispose();
});
