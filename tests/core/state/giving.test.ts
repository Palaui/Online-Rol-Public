import { describe, expect, it } from 'vitest';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const coin: Piece = { kind: 'gem', gem: 'gem_money_copper' };

function twoOf(): { state: GameState; one: string; other: string } {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const [one, other] = Object.values(base.characters);
  if (!one || !other) {
    throw new Error('need two characters');
  }
  return {
    state: {
      ...base,
      characters: {
        ...base.characters,
        [one.id]: { ...one, bank: [coin, null, null, null] },
        [other.id]: { ...other, bank: [null, null, null, null] },
      },
    },
    one: one.id,
    other: other.id,
  };
}

describe('passing pieces between characters (answer 694)', () => {
  it('moves a piece into a mate’s first free bank slot', () => {
    const { state, one, other } = twoOf();
    const given = reduce(state, { type: 'givePiece', from: one, index: 0, to: other });
    expect(given.characters[one]?.bank[0]).toBeNull();
    expect(given.characters[other]?.bank[0]).toEqual(coin);
  });

  it('needs room in the mate’s bank and never happens mid-combat', () => {
    const { state, one, other } = twoOf();
    const mate = state.characters[other];
    if (!mate) {
      throw new Error('no mate');
    }
    const full = {
      ...state,
      characters: { ...state.characters, [other]: { ...mate, bank: [coin, coin, coin, coin] } },
    };
    expect(reduce(full, { type: 'givePiece', from: one, index: 0, to: other })).toBe(full);
    const fighting = reduce(state, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: [one, other],
      monsters: [],
    });
    expect(fighting.fight?.exploring).toBe(false);
    expect(reduce(fighting, { type: 'givePiece', from: one, index: 0, to: other })).toBe(fighting);
  });
});
