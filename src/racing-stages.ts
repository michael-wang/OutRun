import {finish as ridgeLength} from './wild-ridge-h1/stages';
import type {AnyRaceCheckpoint} from './race-recovery';
export interface RacingStage {
  id: 'coast' | 'city' | 'canyon' | 'homeward';
  name: string;
  english: string;
  // Keep the route modules lazy. Distances follow the driving line, excluding run-in.
  metres:number;
  minutes:{race:number;tour:number};
  underConstruction?: boolean;
  loading: { landscape: string; portrait: string };
  enter?: (onExit: () => void, recovery: AnyRaceCheckpoint|undefined, station?:number, baseball?:boolean) => Promise<void>;
}

export const stages: readonly RacingStage[] = [
  { id: 'homeward', name: '回帆線', english: 'Homeward', metres:21600, minutes:{race:5,tour:10},
    loading: {landscape: 'ui/homeward-after-rain.webp', portrait: 'ui/homeward-after-rain.webp'},
    // Keep Homeward's isolated WebGL lifetime inside the fullscreen game document.
    enter: (import.meta.env.PROD || import.meta.env.HOMEWARD_BAKED)
      ? async (onExit,_recovery,station,baseball) => (await import('./homeward/host')).enterHomeward(onExit,station,baseball) : undefined },
  { id: 'coast', name: '暮潮線', english: 'Coast Highway', metres:9800, minutes:{race:3,tour:5}, underConstruction: true,
    loading: { landscape: 'ui/coast-loading-sailboats.jpg', portrait: 'ui/coast-loading-sailboats.jpg' },
    enter: async (onExit,recovery,station) => (await import('./main')).enterCoast(onExit,recovery?.stage==='coast'?recovery:undefined,station) },
  { id: 'city', name: '城際線', english: 'City Expressway', metres:7110, minutes:{race:2,tour:4}, underConstruction: true,
    loading: {landscape: 'ui/city-loading-cinematic.jpg', portrait: 'ui/city-loading-cinematic.jpg'},
    enter: async (onExit,recovery,station) => (await import('./city/drive.mjs')).enterCity(onExit,recovery?.stage==='city'?recovery:undefined,station) },
  { id: 'canyon', name: '野脊線', english: 'Wild Ridge', metres:ridgeLength, minutes:{race:4,tour:6}, underConstruction: true,
    loading: {landscape: 'ui/wild-ridge-dawn-tea.webp', portrait: 'ui/wild-ridge-dawn-tea-portrait.webp'},
    enter: async (onExit,recovery,station) => (await import('./wild-ridge-h1/race')).enterWildRidge(onExit,recovery?.stage==='canyon'?recovery:undefined,station) },
];
