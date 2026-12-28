import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { nextRarityId } from '../../../src/core/gems/nextRarity.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });

describe('making the next rarity of a piece (Screens 2.4)', () => {
  it('copies a gem one rarity up, with its name, and links it as its evolution', () => {
    const state = master();
    const id = nextRarityId(state, 'gem');
    const after = reduce(state, { type: 'nextRarity', kind: 'gem', id: 'gem_weapon_moon_edge' });
    expect(after.gems[id]).toMatchObject({ name: 'Tall', rarity: 4, evolutions: [] });
    expect(after.gems.gem_weapon_moon_edge?.evolutions).toEqual([{ from: 1, to: 20, gem: id }]);
  });

  it('keeps an evolution already set, and copies weapons and monsters too', () => {
    const state = master();
    const gemId = nextRarityId(state, 'gem');
    const kept = reduce(state, { type: 'nextRarity', kind: 'gem', id: 'gem_passive_brave_heart' });
    expect(kept.gems.gem_passive_brave_heart?.evolutions[0]?.gem).not.toBe(gemId);
    const weaponId = nextRarityId(state, 'weapon');
    const blade = reduce(state, { type: 'nextRarity', kind: 'weapon', id: 'weapon_bright_sword' });
    expect(blade.weapons[weaponId]?.rarity).toBe(4);
    expect(blade.weapons.weapon_bright_sword?.evolutions).toEqual([
      { from: 1, to: 20, weapon: weaponId },
    ]);
    const monsterId = nextRarityId(state, 'monster');
    const goat = reduce(state, { type: 'nextRarity', kind: 'monster', id: 'monster_wild_goat' });
    expect(goat.monsters[monsterId]).toMatchObject({ name: 'Cabra', rarity: 1 });
  });

  it('is only for the master, and stops at the highest rarity', () => {
    const player = { ...master(), profile: 'player' as const };
    const action = { type: 'nextRarity', kind: 'gem', id: 'gem_money_treasure' } as const;
    expect(reduce(player, { ...action, id: 'gem_passive_brave_heart' })).toBe(player);
    const state = master();
    expect(reduce(state, action)).toBe(state);
  });
});
