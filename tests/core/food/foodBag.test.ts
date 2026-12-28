import { describe, expect, it } from 'vitest';
import { RATION, rationTrade } from '../../../src/core/food/rations.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const ration: Piece = { kind: 'gem', gem: RATION };
const NIL = 'character_nil';

function withFind(foodBag: (Piece | null)[]): GameState {
  return { ...startedCampaign(), profile: 'master', spoils: [ration], foodBag };
}

describe('the party’s food bag (Marc, after the videogame playtest)', () => {
  it('starts with two slots, one ration in, and is where found food goes, never a character’s bank (741 B)', () => {
    expect(startedCampaign().foodBag).toEqual([ration, null]);
    const taken = reduce(withFind([null, null]), { type: 'takeSpoil', character: NIL, index: 0 });
    expect(taken.foodBag).toEqual([ration, null]);
    expect(taken.characters[NIL]?.bank).not.toContainEqual(ration);
  });

  it('refuses more food when it is full', () => {
    const full = withFind([ration, ration]);
    expect(reduce(full, { type: 'takeSpoil', character: NIL, index: 0 })).toBe(full);
  });

  it('gathers the food older saves kept in banks, the cart and the chest', () => {
    const base = startedCampaign();
    const nil = base.characters[NIL];
    if (!nil) {
      throw new Error('no Nil');
    }
    const { foodBag: _, ...older } = {
      ...base,
      cart: [ration],
      characters: { ...base.characters, [NIL]: { ...nil, bank: [ration, ration, null, null] } },
    };
    const restored = restoreState(JSON.stringify({ version: 71, state: older }));
    expect(restored?.foodBag).toEqual([ration, ration, ration]);
    expect(restored?.cart).toEqual([null]);
    expect(restored?.characters[NIL]?.bank).toEqual([null, null, null, null]);
  });
});

describe('buying food (food bag)', () => {
  it('pays from the bank and puts the ration in the bag, even with a full bank', () => {
    const base = { ...startedCampaign(), profile: 'master' as const };
    const exploring = reduce(base, {
      type: 'startFight',
      map: 'map_riudarenes_market',
      characters: Object.keys(base.characters),
      monsters: [],
      exploring: true,
    });
    const fight = exploring.fight;
    const nil = exploring.characters[NIL];
    if (!fight || !nil) {
      throw new Error('no exploration');
    }
    const coin: Piece = { kind: 'gem', gem: 'gem_money_copper' };
    const dust: Piece = { kind: 'gem', gem: 'gem_passive_brave_heart' };
    const beside: GameState = {
      ...exploring,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.source.kind === 'character' && each.source.id === NIL
            ? { ...each, tile: { x: 22, y: 26 } }
            : each,
        ),
      },
      foodBag: [null, null],
      characters: { ...exploring.characters, [NIL]: { ...nil, bank: [coin, dust, dust, dust] } },
    };
    const bought = reduce(beside, {
      type: 'buyRation',
      character: NIL,
      person: 'person_innkeeper',
    });
    expect(bought.foodBag).toEqual([ration, null]);
    expect(bought.characters[NIL]?.bank).not.toContainEqual(coin);
    expect(bought.characters[NIL]?.bank).not.toContainEqual(ration);
    const full = { ...beside, foodBag: [ration, ration] };
    expect(reduce(full, { type: 'buyRation', character: NIL, person: 'person_innkeeper' })).toBe(
      full,
    );
    expect(rationTrade(full, NIL, 'person_innkeeper')).toEqual({ problem: 'food_bag_full' });
  });
});
