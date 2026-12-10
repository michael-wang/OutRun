import * as T from 'three';
import apron from '../../content/stages/mountain/wr-ap05-tea-gorge-apron.json';

export function installTeaGorgeApron(world:T.Object3D){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
 for(const shape of apron.meshes){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(shape.position,3));
  g.setAttribute('color',new T.Float32BufferAttribute(shape.color,3));
  g.setIndex(shape.index);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,material);m.name=shape.name;world.add(m);
 }
}