import { describe, expect, it } from 'vitest';
import { gemFitsWeapon } from '../../src/core/gems/gems.ts';
import { startedCampaign } from './startingParty.ts';

const DISCIPLINES: Readonly<Record<string, readonly string[]>> = {
  family_gem_fencing: ['sword', 'dagger'],
  family_gem_polearms: ['spear'],
  family_gem_blunt: ['maceShield', 'hammer'],
  family_gem_shooting: ['bow', 'crossbow'],
  family_gem_healing: ['staff'],
};

describe('weapon gems by discipline (answers 855 A, 859 A and 864 A)', () => {
  const state = startedCampaign();
  const gems = Object.values(state.gems);

  it('fits each discipline skill to its own weapons', () => {
    for (const [family, weapons] of Object.entries(DISCIPLINES)) {
      const members = gems.filter((gem) => gem.family === family);
      expect(members.length).toBeGreaterThan(0);
      for (const gem of members) {
        expect(gem.fits?.some((icon) => weapons.includes(icon))).toBe(true);
        expect(gem.fits?.includes('staff') && family !== 'family_gem_healing').toBeFalsy();
      }
    }
  });

  it('keeps the weapon passives in Forja, and no edge on a bow', () => {
    const forge = gems.filter((gem) => gem.family === 'family_gem_forge');
    expect(forge.every((gem) => gem.type === 'weaponPassive')).toBe(true);
    const edge = state.gems.gem_weapon_keen_edge;
    const bow = state.weapons.weapon_hunting_bow;
    const sword = state.weapons.weapon_old_sword;
    if (!edge || !bow || !sword) {
      throw new Error('missing pieces');
    }
    expect(gemFitsWeapon(edge, bow)).toBe(false);
    expect(gemFitsWeapon(edge, sword)).toBe(true);
  });

  it('gives every weapon only gems that fit it', () => {
    for (const weapon of Object.values(state.weapons)) {
      for (const id of weapon.gems) {
        const gem = state.gems[id];
        expect(gem && gemFitsWeapon(gem, weapon), `${weapon.id} ${id}`).toBe(true);
      }
    }
  });
});
