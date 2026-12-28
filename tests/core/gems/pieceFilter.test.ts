import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  gemFacts,
  isFiltering,
  matchesFilter,
  NO_FILTER,
  weaponFacts,
} from '../../../src/core/gems/pieceFilter.ts';

const state = sampleCampaign();
const gem = (id: string) => {
  const found = state.gems[id];
  if (!found) {
    throw new Error(id);
  }
  return gemFacts(found);
};
const weapon = (id: string) => {
  const found = state.weapons[id];
  if (!found) {
    throw new Error(id);
  }
  return weaponFacts(state, found);
};

describe('filtering pieces (Screens 2.2, 3.1)', () => {
  it('lets everything through until something is chosen', () => {
    expect(isFiltering(NO_FILTER)).toBe(false);
    expect(matchesFilter(gem('gem_passive_brave_heart'), NO_FILTER)).toBe(true);
    expect(isFiltering({ ...NO_FILTER, words: '  ' })).toBe(false);
  });

  it('finds by name without accents, kind, rarity, family and the stat it raises', () => {
    const heart = gem('gem_passive_brave_heart');
    expect(matchesFilter(heart, { ...NO_FILTER, words: 'VITALITAT' })).toBe(true);
    expect(
      matchesFilter(gem('gem_passive_leather_skin'), { ...NO_FILTER, words: 'proteccio' }),
    ).toBe(true);
    expect(matchesFilter(gem('gem_skill_shove'), { ...NO_FILTER, words: 'empenta' })).toBe(true);
    expect(matchesFilter(heart, { ...NO_FILTER, kind: 'playerPassive' })).toBe(true);
    expect(matchesFilter(heart, { ...NO_FILTER, kind: 'skill' })).toBe(false);
    expect(matchesFilter(heart, { ...NO_FILTER, rarities: [0, 1] })).toBe(true);
    expect(matchesFilter(heart, { ...NO_FILTER, rarities: [2] })).toBe(false);
    expect(matchesFilter(heart, { ...NO_FILTER, family: 'family_gem_heart' })).toBe(true);
    expect(matchesFilter(heart, { ...NO_FILTER, stat: 'health' })).toBe(true);
    expect(matchesFilter(heart, { ...NO_FILTER, stat: 'health', rarities: [3] })).toBe(false);
  });

  it('gives a weapon the stats of the gems it comes with, and no family', () => {
    const sword = weapon('weapon_short_sword');
    expect(sword.kind).toBe('weapon');
    expect(sword.stats).toContain('damage');
    expect(matchesFilter(sword, { ...NO_FILTER, family: 'family_gem_forge' })).toBe(false);
    expect(weapon('weapon_long_bow').stats).toContain('armourClassReduction');
  });
});
