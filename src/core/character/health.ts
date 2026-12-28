import type { Character, GameState } from '../state/gameState.ts';
import { characterStats } from './stats.ts';

export interface Health {
  readonly current: number;
  readonly most: number;
}

export function healthOf(state: GameState, character: Character): Health {
  const most = Math.max(0, characterStats(state, character).health.value) + (character.fed ?? 0);
  return { current: Math.max(0, most - character.wounds), most };
}

export function partyHealth(state: GameState, characters: readonly string[]): Health {
  return characters.reduce(
    (sum, id) => {
      const character = state.characters[id];
      const each = character ? healthOf(state, character) : { current: 0, most: 0 };
      return { current: sum.current + each.current, most: sum.most + each.most };
    },
    { current: 0, most: 0 },
  );
}

export function isOut(state: GameState, character: Character): boolean {
  return healthOf(state, character).current === 0;
}

export function withWounds(state: GameState, character: Character, change: number): Character {
  const { most } = healthOf(state, character);
  const wounds = Math.min(most, Math.max(0, character.wounds + change));
  return { ...character, wounds };
}

export function withMealEaten(character: Character): Character {
  if (character.fed === undefined) {
    return character;
  }
  const { fed, ...hungry } = character;
  const spent = Math.min(fed, character.wounds);
  return spent < fed
    ? { ...character, fed: fed - spent, wounds: character.wounds - spent }
    : { ...hungry, wounds: character.wounds - fed };
}

export function withMealsEaten(state: GameState): GameState {
  return Object.values(state.characters).some((each) => each.fed !== undefined)
    ? {
        ...state,
        characters: Object.fromEntries(
          Object.entries(state.characters).map(([id, each]) => [id, withMealEaten(each)]),
        ),
      }
    : state;
}

export const STANDING_UP_HEALTH = 1;

export function withFallenStanding(state: GameState, ids: readonly string[]): GameState {
  const fallen = ids.flatMap((id) => {
    const character = state.characters[id];
    return character && isOut(state, character) ? [character] : [];
  });
  if (fallen.length === 0) {
    return state;
  }
  return {
    ...state,
    characters: {
      ...state.characters,
      ...Object.fromEntries(
        fallen.map((character) => [
          character.id,
          {
            ...character,
            wounds: Math.max(0, healthOf(state, character).most - STANDING_UP_HEALTH),
          },
        ]),
      ),
    },
  };
}
