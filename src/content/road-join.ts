import type * as THREE from 'three';

/** Quintic Hermite joins preserve position, first and second derivatives. */
export function roadJoin(base:(d:number)=>THREE.Vector3,core:(d:number)=>THREE.Vector3,a:number,b:number){
 const span=b-a,A=base(a),B=core(b),v0=base(a+.1).sub(base(a-.1)).multiplyScalar(span/.2),v1=core(b+.1).sub(core(b-.1)).multiplyScalar(span/.2);
 const q0=base(a+.1).add(base(a-.1)).addScaledVector(A,-2).multiplyScalar(span*span/.01);
 const q1=core(b+.1).add(core(b-.1)).addScaledVector(B,-2).multiplyScalar(span*span/.01);
 const delta=B.clone().sub(A),c2=q0.clone().multiplyScalar(.5);
 const c3=delta.clone().multiplyScalar(10).addScaledVector(v0,-6).addScaledVector(v1,-4).addScaledVector(q0,-1.5).addScaledVector(q1,.5);
 const c4=delta.clone().multiplyScalar(-15).addScaledVector(v0,8).addScaledVector(v1,7).addScaledVector(q0,1.5).addScaledVector(q1,-1);
 const c5=delta.clone().multiplyScalar(6).addScaledVector(v0,-3).addScaledVector(v1,-3).addScaledVector(q0,-.5).addScaledVector(q1,.5);
 return(d:number)=>{const t=(d-a)/span;return A.clone().addScaledVector(v0,t).addScaledVector(c2,t*t).addScaledVector(c3,t**3).addScaledVector(c4,t**4).addScaledVector(c5,t**5);};
}
