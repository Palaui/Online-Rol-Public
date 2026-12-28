import { dustOf } from '../gems/tiers.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { MINUTES_PER_DAY } from '../world/travelTime.ts';
import { homeLevel } from './homeLevels.ts';
import { stationHere } from './works.ts';

export const FLOWER_DAYS = 3;
export const VEGETABLE_BED = -1;
const VEGETABLE_DAYS = 1;
const VEGETABLES = 'gem_food_ration';

export type GardenAction = {
  readonly type: 'pickFlower';
  readonly character: string;
  readonly bed: number;
};

export type PickProblem = 'not_here' | 'no_bed' | 'growing' | 'no_room';

export function gardenBeds(state: GameState): number[] {
  return Array.from({ length: homeLevel(state, 'garden') }, (_, rarity) => rarity);
}

export function flowerAt(state: GameState, bed: number): number {
  const picked = state.home.picked?.[String(bed)];
  const days = bed === VEGETABLE_BED ? VEGETABLE_DAYS : FLOWER_DAYS;
  return picked === undefined ? 0 : picked + days * MINUTES_PER_DAY;
}

function cropOf(state: GameState, bed: number): string | null {
  if (bed === VEGETABLE_BED) {
    return homeLevel(state, 'garden') > 0 && VEGETABLES in state.gems ? VEGETABLES : null;
  }
  return gardenBeds(state).includes(bed) ? dustOf(state, bed) : null;
}

export function pickProblem(state: GameState, character: string, bed: number): PickProblem | null {
  const being = state.characters[character];
  if (!being || !mayActFor(state, character) || !stationHere(state, character, 'garden')) {
    return 'not_here';
  }
  if (cropOf(state, bed) === null) {
    return 'no_bed';
  }
  if (state.journey.time < flowerAt(state, bed)) {
    return 'growing';
  }
  return being.bank.includes(null) ? null : 'no_room';
}

export function reduceGarden(state: GameState, action: GardenAction): GameState {
  const being = state.characters[action.character];
  const crop = cropOf(state, action.bed);
  if (!being || !crop || pickProblem(state, being.id, action.bed) !== null) {
    return state;
  }
  const slot = being.bank.indexOf(null);
  const bank = being.bank.map((piece, index) =>
    index === slot ? { kind: 'gem' as const, gem: crop } : piece,
  );
  return {
    ...state,
    home: {
      ...state.home,
      picked: { ...state.home.picked, [String(action.bed)]: state.journey.time },
    },
    characters: { ...state.characters, [being.id]: { ...being, bank } },
  };
}
