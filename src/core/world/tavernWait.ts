import { exploredMap, personWithin } from '../fight/reach.ts';
import type { Person } from '../map/people.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from './travelTime.ts';

export const WAIT_HOURS = [6, 12, 18, 0] as const;
type WaitHour = (typeof WAIT_HOURS)[number];

export type WaitAction = {
  readonly type: 'waitUntil';
  readonly character: string;
  readonly person: string;
  readonly hour: WaitHour;
};

export function innkeeperWithin(
  state: GameState,
  character: string,
  person: string,
): Person | null {
  return !state.fight?.encounter && exploredMap(state)?.roam
    ? personWithin(state, character, person, (found) => found.trade === 'innkeeper')
    : null;
}

export function minutesUntil(time: number, hour: WaitHour): number {
  const now = ((time % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const wait = (hour * MINUTES_PER_HOUR - now + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return wait === 0 ? MINUTES_PER_DAY : wait;
}

export function reduceWait(state: GameState, action: WaitAction): GameState {
  const allowed = mayActFor(state, action.character);
  if (
    !allowed ||
    !WAIT_HOURS.includes(action.hour) ||
    !innkeeperWithin(state, action.character, action.person)
  ) {
    return state;
  }
  const time = state.journey.time + minutesUntil(state.journey.time, action.hour);
  return { ...state, journey: { ...state.journey, time } };
}
