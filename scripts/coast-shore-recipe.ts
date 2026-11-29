import {configureKentingCoast} from '../src/beach-macro';
import {COAST_STAGE} from '../src/content/coast-stage';
import {coastWorkerRoad} from '../src/content/coast-worker-road';
import {KENTING_INSTALLATION} from '../src/kenting-installation';

export {KENTING_INSTALLATION};
export {bakeCoastShore} from '../src/coast-shore';
export {packCoastShore,COAST_SHORE_KEY,COAST_SHORE_NAME} from '../src/coast-shore-asset';
export {FARM_PLOTS} from '../src/coast-farm-layout';
export {sampleFarmGround} from '../src/coast-farm-prep';

/** One SSR import graph owns both the coast flags and their consumers. A file
 * edit during an offline bake must never switch one of them to a new module. */
export function prepareBakeTracks(){

  configureKentingCoast();
  const track=coastWorkerRoad().track;
 if(track.length!==COAST_STAGE.road.startDistance+COAST_STAGE.road.length+600)throw Error("Coast bake and race length disagree");
 return {track,farmTrack:track};
}
