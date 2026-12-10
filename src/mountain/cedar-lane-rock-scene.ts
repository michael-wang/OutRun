import * as T from 'three';
import {h3LaneRock,h3LaneRockRing,halfForSide,point,sample} from './canyon-road';
import {bindCedarLaneRock,cedarLaneRockMesh} from './ford-boulder-contact';
type Seat=(s:number,side:number,extra:number)=>T.Vector3;
const roadSeat:Seat=(s,side,extra)=>{
 const row=sample(s),u=side*(halfForSide(row,side)+row.shoulder+extra);
 return new T.Vector3(...point(s,u));
};
/** Recreate the same loose slab and approach boards used by the full terrain path. */
export function mountCedarLaneRock(world:T.Object3D,root:T.Object3D,seat=roadSeat){
 const rock=h3LaneRock;
 if(!rock||cedarLaneRockMesh(world))return;
      const positions:number[]=[],index:number[]=[],n=h3LaneRockRing.length;
      for(const [factor,lift] of [[1,-.13],[1,.15],[.68,.87]])for(const [i,[ds,du]] of h3LaneRockRing.entries()){
        const s=rock.at+ds*factor,u=rock.u+du*factor,row=sample(s);
        const p=seat(s,-1,-u-halfForSide(row,-1)-row.shoulder);
        p.y+=lift+(lift>.3?.23+.13*Math.sin(i*2.22):0);positions.push(p.x,p.y,p.z);
      }
      positions.push(...point(rock.at-.23,rock.u-.16,1.30));
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        for(let r=0;r<2;r++){const k=r*n;index.push(k+i,k+j,k+i+n,k+j,k+j+n,k+i+n);}
        index.push(2*n+i,2*n+j,3*n);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(index);geo.computeVertexNormals();
      const slab=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xc8b79e,roughness:.97,side:T.DoubleSide,flatShading:true}));
      slab.name='Cedar lane rock | collidable fallen slab';root.add(slab);
      bindCedarLaneRock(world,slab);
      // Advance-facing work-zone boards on the hazard side. The right arrow
      // gives a safe choice before the local crest reveals the slab itself.
      const panel=new T.PlaneGeometry(2.5,1.17),post=new T.CylinderGeometry(.058,.065,1.52,8);
      const amber=new T.MeshBasicMaterial({color:0xffc54a,side:T.DoubleSide,toneMapped:false});
      const ink=new T.MeshBasicMaterial({color:0x181811,side:T.DoubleSide,toneMapped:false});
      const pole=new T.MeshStandardMaterial({color:0x575347,roughness:.83});
      const arrowShape=new T.Shape();
      arrowShape.moveTo(-.37,.13);arrowShape.lineTo(.12,.13);arrowShape.lineTo(.12,.34);
      arrowShape.lineTo(.57,0);arrowShape.lineTo(.12,-.34);arrowShape.lineTo(.12,-.13);
      arrowShape.lineTo(-.37,-.13);arrowShape.closePath();
      const arrow=new T.ShapeGeometry(arrowShape);
      const chips=new T.CircleGeometry(.13,5);
      for(const lead of [206,136,64]){
        const s=rock.at-lead,base=seat(s,-1,1.13),reader=new T.Vector3(...point(s-7,0));
        const sign=new T.Group();
        sign.position.copy(base);sign.lookAt(reader.x,base.y,reader.z);
        sign.name='Cedar rockfall | high-contrast advance board '+lead;
        const b=new T.Mesh(panel,amber);b.position.y=1.43;sign.add(b);
        const a=new T.Mesh(arrow,ink);a.position.set(.39,1.43,.016);sign.add(a);
        for(const [x,y,size] of [[-.87,1.33,1.35],[-.65,1.58,1.06],[-.99,1.68,.68]]){
          const chip=new T.Mesh(chips,ink);chip.position.set(x,y,.017);chip.scale.setScalar(size);sign.add(chip);
        }
        for(const x of [-.79,.79]){const p=new T.Mesh(post,pole);p.position.set(x,.64,0);sign.add(p);}
        root.add(sign);
      }
}
