import type {AnyRaceCheckpoint} from './race-recovery';
export interface RacingStage {
  id: 'coast' | 'city' | 'canyon';
  name: string;
  english: string;
  preview: 'coast' | 'city' | 'canyon';
  trial?: boolean;
  isNew?: boolean;
  loading?: { landscape: string; portrait: string };
  enter?: (onExit: () => void, recovery: AnyRaceCheckpoint|undefined) => Promise<void>;
}

export const stages: readonly RacingStage[] = [
  { id: 'coast', name: '海濱公路', english: 'Coast Highway', preview: 'coast',
    loading: { landscape: 'ui/coast-loading-sailboats.jpg', portrait: 'ui/coast-loading-sailboats.jpg' },
    enter: async (onExit,recovery) => (await import('./main')).enterCoast(onExit,recovery?.stage==='coast'?recovery:undefined) },
  { id: 'city', name: '城際快線', english: 'City Expressway', preview: 'city',
    loading: {landscape: 'ui/city-loading-cinematic.jpg', portrait: 'ui/city-loading-cinematic.jpg'},
    enter: async (onExit,recovery) => (await import('./city/drive.mjs')).enterCity(onExit,recovery?.stage==='city'?recovery:undefined) },
  { id: 'canyon', name: '野脊線', english: 'Wild Ridge', preview: 'canyon', trial: true, isNew: true,
    loading: {landscape: 'ui/wild-ridge-dawn-tea.webp', portrait: 'ui/wild-ridge-dawn-tea-portrait.webp'},
    enter: async (onExit,recovery) => (await import('./mountain/drive')).enterMountain(onExit,recovery?.stage==='canyon'?recovery:undefined) },
];
