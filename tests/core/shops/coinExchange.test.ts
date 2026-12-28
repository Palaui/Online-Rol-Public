import { describe, expect, it } from 'vitest';
import type { Action } from '../../../src/core/state/actions.ts';
import { coinAccount, exchanging } from '../../../src/core/state/coinExchange.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const BANK = 'map_riudarenes_bank';
const coin = (gem: string): Piece => ({ kind: 'gem', gem });
const WHITE = coin('gem_money_shard');
const GREEN = coin('gem_money_copper');
const BLUE = coin('gem_money_silver');
const PURPLE = coin('gem_money_gold');

function atTheCounter(bank: readonly (Piece | null)[], account = 0) {
  const base = startedCampaign();
  const [id, being] = Object.entries(base.characters)[0] ?? [];
  if (!id || !being) {
    throw new Error('nobody');
  }
  const slots = being.bank.map((_, slot) => bank[slot] ?? null);
  const state = play(
    {
      ...base,
      coinAccount: account,
      characters: { ...base.characters, [id]: { ...being, bank: slots } },
    },
    { type: 'startFight', map: BANK, characters: [id], monsters: [], exploring: true },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 5, y: 4 }, free: true },
  );
  const person = state.maps[BANK]?.people.find((each) => each.exchanges)?.id;
  if (!person) {
    throw new Error('no money changer');
  }
  const coinsOf = (done: GameState) =>
    (done.characters[id]?.bank ?? []).filter((piece): piece is Piece => piece !== null);
  return { state, id, person, coinsOf };
}

describe('the money changer of the Taula de Canvi (answers 849 A to 854 A)', () => {
  it('joins coins for free, as many as a merge takes', () => {
    const { state, id, person, coinsOf } = atTheCounter([WHITE, WHITE, WHITE]);
    const done = play(state, { type: 'mergeCoins', character: id, person, rarity: 0 });
    expect(coinsOf(done)).toEqual([GREEN, WHITE]);
    const blue = atTheCounter([BLUE, BLUE]);
    expect(
      exchanging(blue.state, {
        type: 'mergeCoins',
        character: blue.id,
        person: blue.person,
        rarity: 2,
      }),
    ).toEqual({ problem: 'not_enough_coins' });
  });

  it('splits a coin into the coins it is made of, if the bank has room', () => {
    const { state, id, person, coinsOf } = atTheCounter([PURPLE]);
    const done = play(state, { type: 'splitCoin', character: id, person, slot: 0 });
    expect(coinsOf(done)).toEqual([BLUE, BLUE, BLUE]);
    const full = atTheCounter([PURPLE, WHITE, WHITE, WHITE]);
    expect(
      exchanging(full.state, {
        type: 'splitCoin',
        character: full.id,
        person: full.person,
        slot: 0,
      }),
    ).toEqual({ problem: 'no_room' });
  });

  it('keeps the party’s coins in an account and gives them back in the fewest coins', () => {
    const { state, id, person, coinsOf } = atTheCounter([WHITE, GREEN, BLUE, PURPLE]);
    const kept = play(state, { type: 'depositCoins', character: id, person, slot: null });
    expect(coinAccount(kept)).toBe(19);
    expect(coinsOf(kept)).toEqual([]);
    const back = play(kept, { type: 'withdrawCoins', character: id, person, amount: 18 });
    expect(coinsOf(back)).toEqual([PURPLE, BLUE, GREEN]);
    expect(coinAccount(back)).toBe(1);
    expect(exchanging(back, { type: 'withdrawCoins', character: id, person, amount: 2 })).toEqual({
      problem: 'account_short',
    });
  });

  it('only serves someone at the counter', () => {
    const { state, id, person } = atTheCounter([WHITE, WHITE]);
    const far = play(state, {
      type: 'moveFighter',
      fighter: 'fighter_1',
      to: { x: 5, y: 7 },
      free: true,
    });
    expect(exchanging(far, { type: 'mergeCoins', character: id, person, rarity: 0 })).toBeNull();
    expect(play(far, { type: 'mergeCoins', character: id, person, rarity: 0 })).toBe(far);
  });
});
