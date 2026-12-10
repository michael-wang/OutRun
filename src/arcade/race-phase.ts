/** Shared public presentation, separate from each scene's internal render/physics states. */
export type RacePhase='loading'|'ready'|'playing'|'paused'|'arrival'|'finish'|'timeout';
export type PausableRacePhase='playing'|'arrival';

export function racePhasePresentation(phase:RacePhase,pausedFrom:PausableRacePhase='playing'){
 const activeView=phase==='paused'?pausedFrom:phase;
 const ready=phase==='ready',playing=phase==='playing',arrival=phase==='arrival';
 return {
  ready,controls:activeView==='ready'||activeView==='playing',controlsInteractive:playing,
  checkpoint:activeView==='ready'||activeView==='playing',
  instruments:activeView==='ready'||activeView==='playing'||activeView==='arrival',
  actions:playing||arrival,frozen:phase==='paused',
 };
}
