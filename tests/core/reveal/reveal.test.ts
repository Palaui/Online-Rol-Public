import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { isRevealed, knownFromStart } from '../../../src/core/reveal/reveal.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { testCampaign } from '../state/testCampaign.ts';

const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });

describe('revealing content to players (Mechanics 1.3)', () => {
  it('shows and hides one gem, weapon or monster at a time', () => {
    const shown = reduce(master(), {
      type: 'revealPiece',
      kind: 'monster',
      id: 'monster_grey_wolf',
      shown: true,
    });
    expect(isRevealed(shown, 'monster', 'monster_grey_wolf')).toBe(true);
    const hidden = reduce(shown, {
      type: 'revealPiece',
      kind: 'monster',
      id: 'monster_grey_wolf',
      shown: false,
    });
    expect(isRevealed(hidden, 'monster', 'monster_grey_wolf')).toBe(false);
    expect(
      reduce(master(), { type: 'revealPiece', kind: 'gem', id: 'gem_nobody', shown: true }).revealed
        .gem,
    ).toEqual([]);
  });

  it('reveals the gems a weapon comes with along with the weapon (answer 828 A)', () => {
    const start = master();
    const weapon = Object.values(start.weapons).find(
      (each) =>
        each.gems.length > 0 &&
        !knownFromStart(start, 'weapon', each.id) &&
        each.gems.every((gem) => !isRevealed(start, 'gem', gem)),
    );
    if (!weapon) {
      throw new Error('a weapon with hidden gems is needed');
    }
    const shown = reduce(start, {
      type: 'revealPiece',
      kind: 'weapon',
      id: weapon.id,
      shown: true,
    });
    for (const gem of weapon.gems) {
      expect(isRevealed(shown, 'gem', gem)).toBe(true);
    }
    expect(shown.revealed.gem).toEqual(start.revealed.gem);
  });

  it('reveals a family up to a rarity, as a library would', () => {
    const state = reduce(master(), {
      type: 'revealFamily',
      kind: 'gem',
      family: 'family_gem_fencing',
      upTo: 1,
    });
    expect(isRevealed(state, 'gem', 'gem_skill_thrust')).toBe(true);
    expect(isRevealed(state, 'gem', 'gem_skill_whirl')).toBe(false);
  });

  it('is the master’s to do, and older saves start with nothing revealed', () => {
    const player = sampleCampaign();
    expect(
      reduce(player, {
        type: 'revealPiece',
        kind: 'monster',
        id: 'monster_grey_wolf',
        shown: true,
      }),
    ).toBe(player);
    const { revealed: _, ...old } = testCampaign();
    expect(restoreState(JSON.stringify({ version: 25, state: old }))?.revealed).toEqual({
      gem: [],
      weapon: [],
      monster: [],
    });
  });

  it('lets players know from the start what the character creator offers', () => {
    const state = sampleCampaign();
    expect(state.revealed.gem).toEqual([]);
    for (const gem of ['gem_passive_brave_heart', 'gem_skill_sweep', 'gem_core_wanderer']) {
      expect(isRevealed(state, 'gem', gem)).toBe(true);
    }
    expect(isRevealed(state, 'weapon', 'weapon_hunting_bow')).toBe(true);
    expect(knownFromStart(state, 'weapon', 'weapon_long_bow')).toBe(false);
    expect(isRevealed(state, 'monster', 'monster_grey_wolf')).toBe(false);
  });
});
