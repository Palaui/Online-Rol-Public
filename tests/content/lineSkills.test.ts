import { describe, expect, it } from 'vitest';
import { startedCampaign } from './startingParty.ts';

const LINE_SKILL: Readonly<Record<string, string>> = {
  sword: 'gem_skill_sweep',
  bow: 'gem_skill_aimed_shot',
  spear: 'gem_skill_shove',
  maceShield: 'gem_skill_shield_rush',
  staff: 'gem_skill_field_heal',
  hammer: 'gem_skill_quake',
};

describe('each line keeps its own skill (answers 857 A and 866 A)', () => {
  const state = startedCampaign();
  const lines = Object.values(state.weapons).filter(
    (weapon) =>
      !weapon.unique &&
      weapon.set === undefined &&
      weapon.icon in LINE_SKILL &&
      weapon.gems.every((id) => !state.gems[id]?.bound),
  );

  it('sets the line’s skill in the first slot at every rarity', () => {
    expect(lines.length).toBeGreaterThan(30);
    for (const weapon of lines) {
      expect(weapon.gems[0], weapon.id).toBe(LINE_SKILL[weapon.icon]);
    }
  });

  it('leaves a slot free from green, with one more slot on tier 1', () => {
    for (const weapon of lines.filter((each) => each.rarity > 0)) {
      expect(weapon.gems.length, weapon.id).toBeLessThan(weapon.gemSlots);
    }
    expect(state.weapons.weapon_short_sword?.gemSlots).toBe(3);
    expect(state.weapons.weapon_master_sword_green?.gemSlots).toBe(4);
  });
});
