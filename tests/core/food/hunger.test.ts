import { describe, expect, it } from 'vitest';
import { characterStats } from '../../../src/core/character/stats.ts';
import { HUNGER_PENALTY, isHungry, withHunger } from '../../../src/core/food/hunger.ts';
import { RATION } from '../../../src/core/food/rations.ts';
import { recipesFor } from '../../../src/core/home/works.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const ration: Piece = { kind: 'gem', gem: RATION };
const HOUR = 60;

function away(rations: number): GameState {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const [first] = Object.values(base.characters);
  if (!first) {
    throw new Error('no character');
  }
  const foodBag = Array.from({ length: Math.max(2, rations) }, (_, slot) =>
    slot < rations ? ration : null,
  );
  return play({ ...base, foodBag }, { type: 'placeParty', place: 'place_old_bridge' });
}

const later = (state: GameState, hours: number): GameState =>
  withHunger(state, {
    ...state,
    journey: { ...state.journey, time: state.journey.time + hours * HOUR },
  });

const rationsLeft = (state: GameState) =>
  state.foodBag.filter((piece) => piece?.kind === 'gem' && piece.gem === RATION).length;

describe('food on the road (Concept Mounts, answers 666–669, 679)', () => {
  it('eats one ration for the whole party every 12 hours away from home', () => {
    const start = away(2);
    expect(rationsLeft(later(start, 11))).toBe(2);
    expect(rationsLeft(later(start, 13))).toBe(1);
    expect(rationsLeft(later(start, 25))).toBe(0);
    expect(isHungry(later(start, 25))).toBe(false);
  });

  it('goes hungry with nothing to eat: −3 to every roll (answer 735)', () => {
    const hungry = later(away(0), 13);
    expect(isHungry(hungry)).toBe(true);
    const [first] = Object.values(hungry.characters);
    const fed = away(0);
    const [same] = Object.values(fed.characters);
    if (!first || !same) {
      throw new Error('no character');
    }
    expect(characterStats(hungry, first).initiative.value).toBe(
      characterStats(fed, same).initiative.value - HUNGER_PENALTY,
    );
  });

  it('eats for free at the tavern’s village, starting the count again', () => {
    const hungry = later(away(0), 13);
    const home = play(hungry, { type: 'placeParty', place: 'place_riudarenes' });
    expect(isHungry(home)).toBe(false);
    expect(home.meal?.since).toBe(home.journey.time);
  });

  it('lets a player eat a ration from the food bag now', () => {
    const start = away(1);
    const [first] = Object.values(start.characters);
    const eaten = play(start, { type: 'eatFood', character: first?.id ?? '', slot: 0 });
    expect(rationsLeft(eaten)).toBe(0);
    expect(eaten.meal?.since).toBe(start.journey.time);
  });

  it('sells a ration at the tavern for a white coin, beside Quim', () => {
    const base = { ...startedCampaign(), profile: 'master' as const };
    const exploring = play(base, {
      type: 'startFight',
      map: 'map_riudarenes_market',
      characters: Object.keys(base.characters),
      monsters: [],
      exploring: true,
    });
    const fight = exploring.fight;
    const [first] = Object.values(exploring.characters);
    if (!fight || !first) {
      throw new Error('no exploration');
    }
    const beside = {
      ...exploring,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.source.kind === 'character' && each.source.id === first.id
            ? { ...each, tile: { x: 22, y: 26 } }
            : each,
        ),
      },
    };
    const coins = { kind: 'gem', gem: 'gem_money_copper' } as const;
    const paying = {
      ...beside,
      characters: {
        ...beside.characters,
        [first.id]: { ...first, bank: [coins, null, null, null] },
      },
    };
    const bought = play(paying, {
      type: 'buyRation',
      character: first.id,
      person: 'person_innkeeper',
    });
    expect(bought.foodBag).toContainEqual(ration);
    expect(bought.characters[first.id]?.bank).not.toContainEqual(ration);
    expect(bought.characters[first.id]?.bank).not.toContainEqual(coins);
  });
});

describe('meals from the Racó kitchen (answers 680 A and 686 A)', () => {
  it('are cooked at the kitchen and keep the party fed longer, with their bonus while it lasts', () => {
    const state = startedCampaign();
    const kitchen = recipesFor(state, 'kitchen').map((recipe) => recipe.id);
    expect(kitchen).toEqual(['meal_ration', 'meal_escudella', 'meal_coca', 'meal_mel_mato']);
    const [first] = Object.values(state.characters);
    if (!first) {
      throw new Error('no character');
    }
    const soup: Piece = { kind: 'gem', gem: 'gem_food_escudella' };
    const holding = { ...state, profile: 'master' as const, foodBag: [soup, null] };
    const eaten = play(holding, { type: 'eatFood', character: first.id, slot: 0 });
    expect(eaten.meal).toEqual({ since: state.journey.time, hours: 18, gem: 'gem_food_escudella' });
    expect(characterStats(eaten, first).health.value).toBe(
      characterStats(holding, first).health.value + 2,
    );
  });

  it('changes the stats of the same character as the party gets hungry (bug: cached stats)', () => {
    const fed = away(0);
    const [first] = Object.values(fed.characters);
    if (!first) {
      throw new Error('no character');
    }
    const before = characterStats(fed, first).initiative.value;
    const hungry = later(fed, 13);
    const same = hungry.characters[first.id];
    expect(same).toBe(first);
    expect(same && characterStats(hungry, same).initiative.value).toBe(before - HUNGER_PENALTY);
  });
});
