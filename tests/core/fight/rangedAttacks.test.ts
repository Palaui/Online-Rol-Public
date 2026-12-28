import { describe, expect, it } from 'vitest';
import { characterStats } from '../../../src/core/character/stats.ts';
import { attackPower } from '../../../src/core/fight/attack.ts';
import { type AttackChoice, weaponryOf } from '../../../src/core/fight/attackChoices.ts';
import { forgedWeapon } from '../../../src/core/gems/merging.ts';
import type { Character, GameState } from '../../../src/core/state/gameState.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function armed(weapon: string): { state: GameState; being: Character } {
  const state = startedCampaign();
  const found = state.weapons[weapon];
  const character = state.characters.character_berta;
  if (!found || !character) {
    throw new Error('no weapon or character');
  }
  return { state, being: { ...character, weapons: [forgedWeapon(found), null] } };
}

const ranged = (weapon: string, choice: AttackChoice) => {
  const { state, being } = armed(weapon);
  return weaponryOf(state, being, choice)?.ranged;
};

describe('ranged and melee attacks (answer 787 B)', () => {
  it('makes bows, crossbows and the elemental staffs ranged, skills included', () => {
    expect(ranged('weapon_hunting_bow', { kind: 'weapon', weapon: 0, skill: null })).toBe(true);
    expect(ranged('weapon_hunting_bow', { kind: 'weapon', weapon: 0, skill: 0 })).toBe(true);
    expect(ranged('weapon_siege_crossbow_blue', { kind: 'weapon', weapon: 0, skill: null })).toBe(
      true,
    );
    expect(ranged('weapon_ice_staff_blue', { kind: 'weapon', weapon: 0, skill: 0 })).toBe(true);
  });

  it('keeps swords and spears melee', () => {
    expect(ranged('weapon_old_sword', { kind: 'weapon', weapon: 0, skill: 0 })).toBe(false);
    expect(ranged('weapon_shepherd_spear', { kind: 'weapon', weapon: 0, skill: null })).toBe(false);
  });

  it('makes every staff, the healing ones too, a small arcane blow at range (answer 839 A)', () => {
    for (const staff of ['weapon_pilgrim_staff', 'weapon_fire_staff_blue']) {
      const { state, being } = armed(staff);
      const blow = weaponryOf(state, being, { kind: 'weapon', weapon: 0, skill: null });
      expect(blow?.ranged).toBe(true);
      expect(blow?.magic).toBe(true);
      expect(blow?.range).toBeGreaterThanOrEqual(4);
    }
  });

  it('adds magic damage to magic blows, ranged damage to ranged ones (answers 840 B and 842 A)', () => {
    const own = characterStats(startedCampaign(), {
      ...(startedCampaign().characters.character_berta as Character),
      passives: [],
    });
    const stats = {
      ...own,
      meleeDamage: { ...own.meleeDamage, value: 1 },
      rangedDamage: { ...own.rangedDamage, value: 10 },
      magicDamage: { ...own.magicDamage, value: 100 },
    };
    const { state, being } = armed('weapon_pilgrim_staff');
    const staff = weaponryOf(state, being, { kind: 'weapon', weapon: 0, skill: null });
    const bow = weaponryOf(armed('weapon_hunting_bow').state, armed('weapon_hunting_bow').being, {
      kind: 'weapon',
      weapon: 0,
      skill: null,
    });
    if (!staff || !bow) {
      throw new Error('no weaponry');
    }
    expect(attackPower(stats, staff) - staff.baseAttack - stats.damage.value).toBe(100);
    expect(attackPower(stats, bow) - bow.baseAttack - stats.damage.value).toBe(10);
  });

  it('makes throwing a spear a ranged attack, though the spear is a melee weapon', () => {
    const { state } = armed('weapon_returning_spear_blue');
    const throwing =
      state.weapons.weapon_returning_spear_blue?.gems.indexOf('gem_skill_spear_throw');
    expect(ranged('weapon_returning_spear_blue', { kind: 'weapon', weapon: 0, skill: null })).toBe(
      false,
    );
    expect(
      ranged('weapon_returning_spear_blue', { kind: 'weapon', weapon: 0, skill: throwing ?? -1 }),
    ).toBe(true);
  });
});
