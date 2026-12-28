import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { sleepMinutes } from '../world/innSleep.ts';
import { withPartyRested } from '../world/rests.ts';
import { inVeinHome } from '../world/vein.ts';
import { bedroomOf, roomStyleOf } from './bedrooms.ts';
import { homeLevel } from './homeLevels.ts';
import { ROOM_STYLES } from './roomStyles.ts';

export type HomeSleepAction = { readonly type: 'sleepAtHome'; readonly character: string };

export function mealOf(state: GameState): number {
  return homeLevel(state, 'kitchen');
}

function withMeals(state: GameState): GameState {
  const meal = mealOf(state);
  return meal === 0
    ? state
    : {
        ...state,
        characters: Object.fromEntries(
          Object.entries(state.characters).map(([id, each]) => [
            id,
            each.creating || each.waiting ? each : { ...each, fed: meal },
          ]),
        ),
      };
}

function withRested(state: GameState): GameState {
  return {
    ...state,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, each]) => {
        const style = ROOM_STYLES[roomStyleOf(state, id)];
        return [
          id,
          style && bedroomOf(state, id) !== null ? { ...each, rested: style.rested } : each,
        ];
      }),
    ),
  };
}

export function maySleepAtHome(state: GameState, character: string): boolean {
  return (
    state.characters[character] !== undefined && inVeinHome(state) && mayActFor(state, character)
  );
}

export function reduceHomeSleep(state: GameState, action: HomeSleepAction): GameState {
  if (!maySleepAtHome(state, action.character)) {
    return state;
  }
  const rested = withRested(withMeals(withPartyRested(state, 'long')));
  return {
    ...rested,
    journey: {
      ...rested.journey,
      time: state.journey.time + sleepMinutes(state.journey.time),
      shortRests: [],
    },
  };
}
