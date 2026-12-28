import { pay, type Trade } from '../shops/shops.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { withPartyRested } from './rests.ts';
import { innkeeperWithin, minutesUntil } from './tavernWait.ts';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from './travelTime.ts';

const INN_PRICE = 1;
export const WAKE_HOUR = 6;
const SHORTEST_SLEEP_HOURS = 6;

export type SleepAction = {
  readonly type: 'sleepAtInn';
  readonly character: string;
  readonly person: string;
};

export function sleepers(state: GameState): number {
  return Object.values(state.characters).filter((each) => !each.creating && !each.waiting).length;
}

export function innSleepPrice(state: GameState): number {
  return INN_PRICE * sleepers(state);
}

export function sleepMinutes(time: number): number {
  const until = minutesUntil(time, WAKE_HOUR);
  return until < SHORTEST_SLEEP_HOURS * MINUTES_PER_HOUR ? until + MINUTES_PER_DAY : until;
}

export function innSleep(state: GameState, action: SleepAction): Trade | null {
  const being = state.characters[action.character];
  if (!being || !innkeeperWithin(state, action.character, action.person)) {
    return null;
  }
  return pay(state, being.bank, innSleepPrice(state));
}

export function reduceSleep(state: GameState, action: SleepAction): GameState {
  const trade = mayActFor(state, action.character) ? innSleep(state, action) : null;
  const being = state.characters[action.character];
  if (!trade || !('bank' in trade) || !being) {
    return state;
  }
  const paid = {
    ...state,
    characters: { ...state.characters, [being.id]: { ...being, bank: trade.bank } },
  };
  const rested = withPartyRested(paid, 'long');
  return {
    ...rested,
    journey: {
      ...rested.journey,
      time: state.journey.time + sleepMinutes(state.journey.time),
      shortRests: [],
    },
  };
}
