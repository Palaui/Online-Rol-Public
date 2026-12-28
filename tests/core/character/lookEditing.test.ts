import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { DEFAULT_LOOK } from '../../../src/core/character/look.ts';
import type { LookDraft } from '../../../src/core/character/lookEditing.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });
const SKULL: LookDraft = { name: ' Calavera nova ', kind: 'icon', style: 'skull', reward: null };

describe('editing looks (Screens 8.7)', () => {
  it('lets the master add a look of any special style, and nobody else', () => {
    const state = master();
    const saved = reduce(state, { type: 'saveLook', look: SKULL });
    const added = Object.values(saved.looks).find((look) => look.name === 'Calavera nova');
    expect(added).toMatchObject({ kind: 'icon', style: 'skull', reward: null });
    const player = { ...state, profile: 'player' as const };
    expect(reduce(player, { type: 'saveLook', look: SKULL })).toBe(player);
    expect(reduce(state, { type: 'saveLook', look: { ...SKULL, style: 'dragon' } })).toBe(state);
    expect(
      reduce(state, {
        type: 'saveLook',
        look: { ...SKULL, reward: { kind: 'monster', id: 'monster_nobody' } },
      }),
    ).toBe(state);
  });

  it('deleting a look takes it from owners, shops and whoever wears it', () => {
    const state = master();
    const aina = state.characters[SAMPLE_CHARACTER];
    if (!aina) {
      throw new Error('missing Nil');
    }
    const wearing: GameState = {
      ...state,
      characters: {
        ...state.characters,
        [SAMPLE_CHARACTER]: {
          ...aina,
          owned: ['look_crown'],
          look: { ...DEFAULT_LOOK, icon: 'crown', initials: 'AX' },
        },
      },
    };
    const gone = reduce(wearing, { type: 'deleteLook', id: 'look_crown' });
    expect(gone.looks.look_crown).toBeUndefined();
    expect(gone.characters[SAMPLE_CHARACTER]?.owned).toEqual([]);
    expect(gone.characters[SAMPLE_CHARACTER]?.look).toEqual({ ...DEFAULT_LOOK, initials: 'AX' });
    const stocked = Object.values(gone.maps).flatMap((map) =>
      map.vendors.flatMap((vendor) => vendor.stock),
    );
    expect(
      stocked.some((item) => item.piece.kind === 'look' && item.piece.look === 'look_crown'),
    ).toBe(false);
  });

  it('lets the master give any look to any character, or take it back', () => {
    const state = master();
    const grant = (now: GameState, owned: boolean) =>
      reduce(now, { type: 'grantLook', character: 'character_lluc', look: 'look_horns', owned });
    const given = grant(state, true);
    expect(given.characters.character_lluc?.owned).toEqual(['look_horns']);
    expect(grant(given, true)).toBe(given);
    expect(grant(given, false).characters.character_lluc?.owned).toEqual([]);
    const player = { ...state, profile: 'player' as const };
    expect(grant(player, true)).toBe(player);
  });
});
