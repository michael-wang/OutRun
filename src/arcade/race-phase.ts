/** Shared public presentation, separate from each scene's internal render/physics states. */
export type RacePhase='loading'|'ready'|'playing'|'paused'|'arrival'|'finish'|'timeout';
export type PausableRacePhase='ready'|'playing'|'arrival';

export function racePhasePresentation(phase:RacePhase,pausedFrom:PausableRacePhase='playing'){
 const activeView=phase==='paused'?pausedFrom:phase;
 const ready=phase==='ready',playing=phase==='playing',arrival=phase==='arrival';
 return {
  ready,controls:activeView==='ready'||activeView==='playing',controlsInteractive:playing,
  checkpoint:activeView==='ready'||activeView==='playing',
  instruments:activeView==='ready'||activeView==='playing'||activeView==='arrival',
  actions:ready||playing||arrival||phase==='paused',frozen:phase==='paused',
 };
}

// Input must be released immediately, but the last displayed demand belongs to the paused frame.
export function freezeControls(controls:HTMLElement,frozen:boolean){
 if(controls.hasAttribute('data-frozen')===frozen)return;
 controls.toggleAttribute('data-frozen',frozen);
 controls.querySelectorAll('#steering-strip,button[data-control]').forEach(face=>face.toggleAttribute('data-frozen',frozen));
}
