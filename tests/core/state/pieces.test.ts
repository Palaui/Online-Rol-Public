import { describe, expect, it } from 'vitest';
import { readMapText } from '../../../src/core/map/mapText.ts';
import { newPieceFor } from '../../../src/core/state/pieces.ts';
import { testCampaign } from './testCampaign.ts';

describe('new weapons (Mechanics 4.7)', () => {
  it('come empty, or with the weapon gems the master set in them', () => {
    const state = testCampaign();
    expect(newPieceFor(state, { kind: 'weapon', weapon: 'sword' })).toEqual({
      kind: 'weapon',
      weapon: 'sword',
      gems: [null, null],
    });
    expect(newPieceFor(state, { kind: 'weapon', weapon: 'sword', gems: ['sharp'] })).toEqual({
      kind: 'weapon',
      weapon: 'sword',
      gems: [{ kind: 'gem', gem: 'sharp' }, null],
    });
  });

  it('come with the gems their weapon comes with when none are set, as from the forge', () => {
    const plain = testCampaign();
    const sword = plain.weapons.sword;
    if (!sword) {
      throw new Error('no sword');
    }
    const state = { ...plain, weapons: { ...plain.weapons, sword: { ...sword, gems: ['sharp'] } } };
    const made = {
      kind: 'weapon',
      weapon: 'sword',
      gems: [{ kind: 'gem', gem: 'sharp' }, null],
    };
    expect(newPieceFor(state, { kind: 'weapon', weapon: 'sword' })).toEqual(made);
    expect(newPieceFor(state, { kind: 'weapon', weapon: 'sword', gems: [] })).toEqual(made);
  });

  it('refuse gems that are unknown, not for weapons, or more than the slots', () => {
    const state = testCampaign();
    const core = Object.values(state.gems).find((gem) => gem.type === 'core')?.id ?? '';
    for (const gems of [['nothing'], [core], ['sharp', 'sharp', 'sharp']]) {
      expect(newPieceFor(state, { kind: 'weapon', weapon: 'sword', gems })).toBeNull();
    }
  });

  it('travel set in a chest of a map JSON', () => {
    const read = readMapText(
      JSON.stringify({
        name: 'Chest',
        rows: ['.....', '.....', '.....', '.....', '.....'],
        secrets: [
          {
            kind: 'chest',
            tile: { x: 2, y: 2 },
            difficulty: 5,
            contents: [{ kind: 'weapon', weapon: 'sword', gems: ['sharp'] }],
          },
        ],
      }),
    );
    expect(typeof read === 'string' ? read : read.secrets?.[0]?.contents).toEqual([
      { kind: 'weapon', weapon: 'sword', gems: ['sharp'] },
    ]);
  });
});
