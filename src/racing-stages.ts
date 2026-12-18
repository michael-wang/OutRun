import type {AnyRaceCheckpoint} from './race-recovery';
export interface RacingStage {
  id: 'coast' | 'city' | 'canyon' | 'homeward';
  name: string;
  english: string;
  highlights: readonly [string, string, string];
  trial?: boolean;
  underConstruction?: boolean;
  loading: { landscape: string; portrait: string };
  enter?: (onExit: () => void, recovery: AnyRaceCheckpoint|undefined, station?:number) => Promise<void>;
}

export const stages: readonly RacingStage[] = [
  { id: 'coast', name: '海濱公路', english: 'Coast Highway', highlights: ['夕陽海岸', '燈塔岬角', '漁港'],
    loading: { landscape: 'ui/coast-loading-sailboats.jpg', portrait: 'ui/coast-loading-sailboats.jpg' },
    enter: async (onExit,recovery,station) => (await import('./main')).enterCoast(onExit,recovery?.stage==='coast'?recovery:undefined,station) },
  { id: 'city', name: '城際快線', english: 'City Expressway', highlights: ['河岸球場', '高架市集', '港灣大橋'],
    loading: {landscape: 'ui/city-loading-cinematic.jpg', portrait: 'ui/city-loading-cinematic.jpg'},
    enter: async (onExit,recovery,station) => (await import('./city/drive.mjs')).enterCity(onExit,recovery?.stage==='city'?recovery:undefined,station) },
  { id: 'canyon', name: '野脊線', english: 'Wild Ridge', highlights: ['晨霧茶園', '杉林', '河谷牧場'], trial: true,
    loading: {landscape: 'ui/wild-ridge-dawn-tea.webp', portrait: 'ui/wild-ridge-dawn-tea-portrait.webp'},
    enter: async (onExit,recovery,station) => (await import('./mountain/drive')).enterMountain(onExit,recovery?.stage==='canyon'?recovery:undefined,station) },
  { id: 'homeward', name: '回帆線', english: 'Homeward', highlights: ['望海茶園', '回帆大橋', '白燈港'],
    loading: {landscape: 'ui/homeward-after-rain.webp', portrait: 'ui/homeward-after-rain.webp'},
    // Keep Homeward's isolated WebGL lifetime inside the fullscreen game document.
    enter: (import.meta.env.PROD || import.meta.env.HOMEWARD_BAKED)
      ? async (onExit,_recovery,station) => (await import('./homeward/host')).enterHomeward(onExit,station) : undefined },
];
