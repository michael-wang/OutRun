import * as T from 'three';
import first from '../../content/stages/mountain/wr-ap05-ford-abutment.json';
import second from '../../content/stages/mountain/wr-ap05-ford-abutment-toe.json';

/** Baked from the native bypass bank; added to the isolated lab's visual scene only. */
export function installFordReturnAbutment(ford:T.Object3D,toeJoin=false){
 const spec=toeJoin?second:first;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(spec.position,3));
 g.setAttribute('color',new T.Float32BufferAttribute(spec.color,3));
 g.setIndex(spec.index);
 g.computeVertexNormals();g.computeBoundingSphere();
 const toe=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.98}));
 toe.name='AP05 | native Ford rock abutment under upper bypass';
 ford.add(toe);
}