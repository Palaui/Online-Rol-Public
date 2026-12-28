import type { Gem, Stat, StatBonus } from '../gems/gems.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { inVeinHome } from '../world/vein.ts';

const RATION_HOURS = 12;
export const HUNGER_PENALTY = 3;
const ROLL_STATS: readonly Stat[] = ['armourClassReduction', 'initiative', 'perception'];
const MINUTES_PER_HOUR = 60;

export interface Meal {
  readonly since: number;
  readonly hours: number;
  readonly gem?: string;
}

function foodOf(state: GameState, piece: Piece | null): Gem | null {
  const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
  return gem?.type === 'food' ? gem : null;
}

export function mealOf(state: GameState): Meal {
  return state.meal ?? { since: state.journey.time, hours: RATION_HOURS };
}

export function mealEnds(meal: Meal): number {
  return meal.since + meal.hours * MINUTES_PER_HOUR;
}

export function isHungry(state: GameState): boolean {
  return state.meal !== undefined && state.journey.time >= mealEnds(state.meal);
}

export function hungerShare(state: GameState): number {
  const meal = mealOf(state);
  const span = meal.hours * MINUTES_PER_HOUR;
  return span > 0 ? Math.max(0, Math.min(1, (state.journey.time - meal.since) / span)) : 1;
}

export function mealBonus(state: GameState): StatBonus {
  if (isHungry(state)) {
    return Object.fromEntries(ROLL_STATS.map((stat) => [stat, -HUNGER_PENALTY]));
  }
  const gem = state.meal?.gem ? state.gems[state.meal.gem] : undefined;
  return gem?.type === 'food' ? gem.bonus : {};
}

function eatsFree(state: GameState): boolean {
  if (inVeinHome(state)) {
    return true;
  }
  const place = state.journey.place === null ? undefined : state.places[state.journey.place];
  return (place?.maps ?? []).some((map) =>
    (state.maps[map]?.people ?? []).some((person) => person.trade === 'innkeeper'),
  );
}

interface Larder {
  readonly slot: number;
  readonly gem: Gem;
}

function larder(state: GameState): Larder[] {
  const stocked = state.foodBag.flatMap((piece, slot) => {
    const gem = foodOf(state, piece);
    return gem ? [{ slot, gem }] : [];
  });
  const plain = (each: Larder) => (Object.keys(each.gem.bonus).length === 0 ? 0 : 1);
  return stocked.sort((a, b) => plain(a) - plain(b));
}

function withoutFood(state: GameState, taken: Larder): GameState {
  return {
    ...state,
    foodBag: state.foodBag.map((piece, slot) => (slot === taken.slot ? null : piece)),
  };
}

function mealFrom(gem: Gem, since: number): Meal {
  const hours = gem.satiety ?? RATION_HOURS;
  return Object.keys(gem.bonus).length === 0 ? { since, hours } : { since, hours, gem: gem.id };
}

export function withFoodEaten(state: GameState, slot: number): GameState {
  const gem = foodOf(state, state.foodBag[slot] ?? null);
  if (!gem) {
    return state;
  }
  return {
    ...withoutFood(state, { slot, gem }),
    meal: mealFrom(gem, state.journey.time),
  };
}

export function withHunger(before: GameState, after: GameState): GameState {
  const moved =
    after.journey.time !== before.journey.time || after.journey.place !== before.journey.place;
  if (!moved && !isHungry(after)) {
    return after;
  }
  if (eatsFree(after)) {
    return { ...after, meal: { since: after.journey.time, hours: RATION_HOURS } };
  }
  let state = after.meal === undefined ? { ...after, meal: mealOf(before) } : after;
  let starving = isHungry(before);
  while (state.meal && state.journey.time >= mealEnds(state.meal)) {
    const [next] = larder(state);
    if (!next) {
      return state;
    }
    state = {
      ...withoutFood(state, next),
      meal: mealFrom(next.gem, starving ? state.journey.time : mealEnds(state.meal)),
    };
    starving = false;
  }
  return state;
}
