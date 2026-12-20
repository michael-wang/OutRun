import type {Kit} from '../../src/homeward/kit';

// Static fruit trucks baked into the quays and fields (kit.ts at a2bddc1).
// Keep these independent of replacements for moving traffic.
export function parkedPickup(k:Kit,paint:number){
 const rubber=0x262932,glass=0x254252,cream=0xffedca;
 k.box(rubber,0,.53,0,1.66,.38,4.53);
 k.box(paint,0,1.02,-1.41,1.83,1,1.63);
 k.box(glass,0,1.7,-1.42,1.76,.74,1.5);
 k.box(paint,0,2.1,-1.43,1.86,.17,1.65);
 k.box(paint,0,.82,.86,1.85,.31,2.91);
 k.box(paint,0,1.14,2.26,1.84,.55,.12);
 for(const t of [-1,1]){
  for(const z of [-1.49,1.54])k.shape(1,rubber,.84*t,.36,z,.72,.23,.72,0,0,1.571);
  k.box(paint,.88*t,1.16,.87,.087,.49,2.91);
  k.box(0xff4030,.72*t,.8,2.36,.31,.17,.089);
  for(let j=0;j<3;j++){
   const z=.06+j*.85;
   k.box(j%2?0xca742b:0xe8a735,t*.4,1.34,z,.76,.75,.76);
   k.orb(0x6a963f,t*.4,1.7,z,.74,.44,.78);
  }
 }
 k.box(cream,0,.73,2.34,.47,.16,.07);
}
