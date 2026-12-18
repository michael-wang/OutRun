import type {StageRaceCheckpoint} from '../race-recovery';
export function enterCity(onExit: () => void,recovery?: StageRaceCheckpoint,station?:number): Promise<void>;
