import {startCheckpointRace} from '../arcade/race-rules.mjs';
export {advanceCheckpoints} from '../arcade/race-rules.mjs';
import {length as finish} from './route.mjs';

// Absolute race seconds. At a gate carry up to six unused seconds into the next sector.
export const gates=[
 {at:1035,seconds:30},{at:3010,seconds:38},{at:4640,seconds:35},
 {at:5715,seconds:20},{at:finish,seconds:30}
];
export const checkpointRace=(entry=0)=>startCheckpointRace(gates,entry);
