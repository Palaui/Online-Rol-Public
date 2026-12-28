import { describe, expect, it } from 'vitest';
import { startedCampaign } from './startingParty.ts';

const EDGE = [
  'gem_weapon_keen_edge',
  'gem_weapon_razor_edge',
  'gem_weapon_star_edge',
  'gem_weapon_moon_edge',
];
const TIP = [
  'gem_weapon_steel_tip',
  'gem_weapon_armour_breaker',
  'gem_weapon_iron_tip',
  'gem_weapon_diamond_tip',
];

describe('a weapon gem’s rarity is its power (answer 862 A)', () => {
  const state = startedCampaign();

  it('raises a passive one point a colour, up to three', () => {
    EDGE.forEach((id, rarity) => {
      expect(state.gems[id]?.rarity).toBe(rarity);
      expect(state.gems[id]?.bonus.damage).toBe(rarity + 1);
    });
    TIP.forEach((id, rarity) => {
      expect(state.gems[id]?.rarity).toBe(rarity);
      expect(state.gems[id]?.bonus.armourClassReduction).toBe(Math.min(rarity + 1, 3));
    });
  });

  it('keeps the plain skills white and the strong ones blue', () => {
    const colour = (id: string) => state.gems[id]?.rarity;
    expect(['gem_skill_sweep', 'gem_skill_shove', 'gem_skill_aimed_shot'].map(colour)).toEqual([
      0, 0, 0,
    ]);
    expect(['gem_skill_thrust', 'gem_skill_arrow_rain', 'gem_skill_quake'].map(colour)).toEqual([
      1, 1, 1,
    ]);
    expect(['gem_skill_whirl', 'gem_skill_breath_of_life'].map(colour)).toEqual([2, 2]);
  });

  it('makes every bound gem of a weapon family blue', () => {
    const bound = Object.values(state.gems).filter((gem) => gem.bound);
    expect(bound.length).toBeGreaterThan(0);
    expect(bound.every((gem) => gem.rarity === 2)).toBe(true);
  });
});
