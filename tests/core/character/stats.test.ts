import { describe, expect, it } from 'vitest';
import { characterStats, strideOf } from '../../../src/core/character/stats.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { HERO, slot, testCampaign } from '../state/testCampaign.ts';

describe('character stats (Mechanics 3.3)', () => {
  it('adds the core, the passives and the gems of equipped weapons, but not the bank', () => {
    const state = testCampaign();
    const hero = state.characters[HERO];
    if (!hero) {
      throw new Error('missing hero');
    }
    const stats = characterStats(state, hero);
    expect(stats.health).toEqual({ value: 8, rarity: 2 });
    expect(stats.movement).toEqual({ value: 2, rarity: 0 });
    expect(stats.armourClass).toEqual({ value: 10, rarity: 0 });
    expect(stats.damage).toEqual({ value: 1, rarity: 4 });
    expect(stats.damageReduction).toEqual({ value: 0, rarity: 0 });
    expect(stats.initiative).toEqual({ value: 3, rarity: 0 });
    expect(stats.perception).toEqual({ value: 0, rarity: 0 });
  });

  it('moves as the best stride among its gems, walking by default (Mechanics 6.3)', () => {
    const state = testCampaign();
    const hero = state.characters[HERO];
    const core = hero?.core && state.gems[hero.core.gem];
    if (!hero || !core) {
      throw new Error('missing hero');
    }
    expect(strideOf(state, hero)).toBe('walking');
    const winged = {
      ...state,
      gems: { ...state.gems, [core.id]: { ...core, stride: 'flying' as const } },
    };
    expect(strideOf(winged, hero)).toBe('flying');
  });

  it('counts perception apart from initiative', () => {
    const state = testCampaign();
    const hero = state.characters[HERO];
    const core = hero?.core && state.gems[hero.core.gem];
    if (!hero || !core) {
      throw new Error('missing hero');
    }
    const sharp = {
      ...state,
      gems: { ...state.gems, [core.id]: { ...core, bonus: { ...core.bonus, perception: 4 } } },
    };
    expect(characterStats(sharp, hero).perception.value).toBe(4);
    expect(characterStats(sharp, hero).initiative.value).toBe(3);
  });

  it('leaves out weapon skills, which only count when used (Mechanics 5.8)', () => {
    let state = testCampaign();
    state = reduce(state, { type: 'touchSlot', slot: slot('bank', 1) });
    state = reduce(state, { type: 'touchSlot', slot: slot('weaponGems', 0, 1) });
    const hero = state.characters[HERO];
    expect(hero?.weapons[0]?.gems[1]).toEqual({ kind: 'gem', gem: 'spin' });
    expect(hero && characterStats(state, hero).damage).toEqual({ value: 1, rarity: 4 });
  });
});
