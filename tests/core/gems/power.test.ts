import { describe, expect, it } from 'vitest';
import { PLAIN_SKILL, type Skill } from '../../../src/core/gems/gems.ts';
import { suggestedRarity } from '../../../src/core/gems/power.ts';

function weaponSkill(skill: Partial<Skill>, damage = 0) {
  return {
    type: 'skill' as const,
    bonus: { damage },
    skill: { ...PLAIN_SKILL, ...skill },
  };
}

describe('suggested rarity (Mechanics 5.8, 1.4)', () => {
  it('grows with what a skill can do in a fight', () => {
    expect(suggestedRarity(weaponSkill({}))).toBe(0);
    expect(suggestedRarity(weaponSkill({}, 1))).toBe(0);
    expect(suggestedRarity(weaponSkill({ area: 'around' }, 2))).toBe(2);
    expect(
      suggestedRarity(weaponSkill({ effect: 'heal', affects: 'allies', cooldown: 2 }, 1)),
    ).toBe(0);
    expect(suggestedRarity(weaponSkill({ effect: 'revive', affects: 'allies', cooldown: 3 }))).toBe(
      3,
    );
    expect(suggestedRarity(weaponSkill({ effect: 'dash', distance: 3, cooldown: 2 }))).toBe(0);
  });

  it('drops when its uses run out, more if only a long rest brings them back', () => {
    const revive = { effect: 'revive' as const, affects: 'allies' as const, cooldown: 3 };
    expect(suggestedRarity(weaponSkill({ ...revive, uses: 1, restoredBy: 'long' }))).toBe(2);
    expect(suggestedRarity(weaponSkill({ ...revive, uses: 3, restoredBy: 'short' }))).toBe(3);
    expect(
      suggestedRarity(weaponSkill({ area: 'around', uses: 1, restoredBy: 'long' }, 2)),
    ).toBeLessThan(suggestedRarity(weaponSkill({ area: 'around' }, 2)) ?? 0);
  });

  it('drops with a longer cooldown and when allies get caught too', () => {
    const blast = { area: 'blast' as const, size: 2 };
    expect(suggestedRarity(weaponSkill({ ...blast, cooldown: 4 }, 2))).toBeLessThan(
      suggestedRarity(weaponSkill(blast, 2)) ?? 0,
    );
    expect(suggestedRarity(weaponSkill({ ...blast, affects: 'everyone' }, 2))).toBeLessThanOrEqual(
      suggestedRarity(weaponSkill(blast, 2)) ?? 0,
    );
  });

  it('counts the own range of a skill, and never goes past rarity 6', () => {
    const fireball = {
      type: 'skill' as const,
      bonus: { damage: 3 },
      skill: { ...PLAIN_SKILL, area: 'blast' as const, range: 5, cooldown: 2 },
    };
    expect(suggestedRarity(fireball)).toBe(2);
    expect(suggestedRarity(weaponSkill({ area: 'around', size: 10 }, 99))).toBe(6);
  });

  it('suggests nothing for gems that are not skills', () => {
    expect(suggestedRarity({ type: 'playerPassive', bonus: {}, skill: PLAIN_SKILL })).toBeNull();
  });
});
