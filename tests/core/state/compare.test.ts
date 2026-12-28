import { describe, expect, it } from 'vitest';
import { pieceDiff, spoilTargets } from '../../../src/core/state/compare.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { HERO, slot, testCampaign } from './testCampaign.ts';

function hero(state: GameState) {
  const found = state.characters[HERO];
  if (!found) {
    throw new Error('no hero');
  }
  return found;
}

describe('comparing a found piece with what is worn (answers 384 to 386)', () => {
  it('tells the change of each stat between two gems, or against an empty slot', () => {
    const state = testCampaign();
    expect(pieceDiff(state, { kind: 'gem', gem: 'guard' }, { kind: 'gem', gem: 'tough' })).toEqual({
      stats: [
        { stat: 'armourClass', change: 2 },
        { stat: 'health', change: -3 },
      ],
      gained: [],
      lost: [],
    });
    expect(pieceDiff(state, { kind: 'gem', gem: 'guard' }, null).stats).toEqual([
      { stat: 'armourClass', change: 2 },
    ]);
  });

  it('tells a weapon’s attack, precision, range and slots, and the skills won or lost', () => {
    const base = testCampaign();
    const sword = base.weapons.sword;
    if (!sword) {
      throw new Error('no sword');
    }
    const state: GameState = {
      ...base,
      weapons: {
        ...base.weapons,
        bow: { ...sword, id: 'bow', baseAttack: 2, range: 6, gemSlots: 3 },
      },
    };
    const diff = pieceDiff(
      state,
      { kind: 'weapon', weapon: 'bow', gems: [{ kind: 'gem', gem: 'spin' }, null, null] },
      { kind: 'weapon', weapon: 'sword', gems: [{ kind: 'gem', gem: 'sharp' }, null] },
    );
    expect(diff.stats).toEqual([
      { stat: 'attack', change: -1 },
      { stat: 'range', change: 5 },
      { stat: 'slots', change: 1 },
    ]);
    expect(diff).toMatchObject({ gained: ['spin'], lost: ['sharp'] });
  });

  it('offers every weapon slot for a weapon, and a passive each worn gem once plus a free slot', () => {
    const state = testCampaign();
    expect(
      spoilTargets(state, hero(state), { kind: 'weapon', weapon: 'sword', gems: [null, null] }),
    ).toEqual([slot('weapons', 0)]);
    expect(spoilTargets(state, hero(state), { kind: 'gem', gem: 'guard' })).toEqual([
      slot('passives', 0),
      slot('passives', 1),
    ]);
    expect(spoilTargets(state, hero(state), { kind: 'gem', gem: 'coin' })).toEqual([]);
  });
});
