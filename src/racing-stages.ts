import type {AnyRaceCheckpoint} from './race-recovery';
export interface RacingStage {
  id: 'coast' | 'city' | 'canyon' | 'homeward';
  name: string;
  english: string;
  highlights: readonly [string, string, string];
  trial?: boolean;
  underConstruction?: boolean;
  localTrial?: string;
  loading: { landscape: string; portrait: string };
  enter?: (onExit: () => void, recovery: AnyRaceCheckpoint|undefined) => Promise<void>;
}

export const stages: readonly RacingStage[] = [
  { id: 'coast', name: '海濱公路', english: 'Coast Highway', highlights: ['夕陽海岸', '燈塔岬角', '漁港'],
    loading: { landscape: 'ui/coast-loading-sailboats.jpg', portrait: 'ui/coast-loading-sailboats.jpg' },
    enter: async (onExit,recovery) => (await import('./main')).enterCoast(onExit,recovery?.stage==='coast'?recovery:undefined) },
  { id: 'city', name: '城際快線', english: 'City Expressway', highlights: ['河岸球場', '高架市集', '港灣大橋'],
    loading: {landscape: 'ui/city-loading-cinematic.jpg', portrait: 'ui/city-loading-cinematic.jpg'},
    enter: async (onExit,recovery) => (await import('./city/drive.mjs')).enterCity(onExit,recovery?.stage==='city'?recovery:undefined) },
  { id: 'canyon', name: '野脊線', english: 'Wild Ridge', highlights: ['晨霧茶園', '杉林', '河谷牧場'], trial: true,
    loading: {landscape: 'ui/wild-ridge-dawn-tea.webp', portrait: 'ui/wild-ridge-dawn-tea-portrait.webp'},
    enter: async (onExit,recovery) => (await import('./mountain/drive')).enterMountain(onExit,recovery?.stage==='canyon'?recovery:undefined) },
  { id: 'homeward', name: '回帆線', english: 'Homeward', highlights: ['望海茶園', '回帆大橋', '白燈港'],
    underConstruction: true,
    loading: {landscape: 'ui/homeward-after-rain.webp', portrait: 'ui/homeward-after-rain.webp'},
    // Keep the preview in its own document so its WebGL lifecycle stays isolated.
    localTrial: (import.meta.env.PROD || import.meta.env.HOMEWARD_BAKED)
      ? import.meta.env.BASE_URL + 'src/homeward/' : undefined },
];
