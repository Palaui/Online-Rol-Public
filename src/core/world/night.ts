import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { untoldRumours, withRumour } from './rumours.ts';
import { isNight, SUNSET } from './sun.ts';
import { innkeeperWithin } from './tavernWait.ts';
import { MINUTES_PER_DAY } from './travelTime.ts';

export type NightAction = {
  readonly type: 'nightRumour';
  readonly character: string;
  readonly person: string;
  readonly pick?: number;
};

function nightOf(time: number): number {
  return Math.floor((time - SUNSET) / MINUTES_PER_DAY);
}

function rumourTold(state: GameState): boolean {
  return state.progress.rumourNight === nightOf(state.journey.time);
}

export function rumourOffered(state: GameState, character: string, person: string): boolean {
  return (
    isNight(state.journey.time) &&
    !rumourTold(state) &&
    innkeeperWithin(state, character, person) !== null &&
    untoldRumours(state).length > 0
  );
}

export function reduceNight(state: GameState, action: NightAction): GameState {
  const allowed = mayActFor(state, action.character);
  if (!allowed || !rumourOffered(state, action.character, action.person)) {
    return state;
  }
  const rumours = untoldRumours(state);
  const index = Math.min(
    rumours.length - 1,
    Math.floor(Math.max(0, action.pick ?? 0) * rumours.length),
  );
  const rumour = rumours[index];
  if (!rumour) {
    return state;
  }
  const told = withRumour(state, rumour.about, rumour.id);
  return {
    ...told,
    progress: { ...told.progress, rumourNight: nightOf(state.journey.time) },
  };
}
