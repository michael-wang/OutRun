import {Vector3} from 'three';
import {challengeAt} from '../../src/challenges';
import type {createTrack} from '../../src/track';

// Keep the handedness used by each traffic scenario, including the mirrored run.
export function straightRoad(height=0,right:1|-1=1):ReturnType<typeof createTrack>['sample']{
 return d=>({
  position:new Vector3(0,height,d),right:new Vector3(right,0,0),tangent:new Vector3(0,0,1),
  curvature:0,roadHeading:0,challenge:challengeAt(d),
 });
}
