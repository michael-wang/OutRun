import type {StageRaceCheckpoint} from '../race-recovery';
export function enterCity(onExit: () => void,recovery?: StageRaceCheckpoint): Promise<void>;
