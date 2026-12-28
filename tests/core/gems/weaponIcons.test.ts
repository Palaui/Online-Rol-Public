import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { iconForName, WEAPON_ICONS } from '../../../src/core/gems/gems.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';

describe('weapon icons (Content 2.1)', () => {
  it('gives every sample weapon an icon of the set', () => {
    const weapons = Object.values(sampleCampaign().weapons);
    expect(weapons.every((weapon) => WEAPON_ICONS.includes(weapon.icon))).toBe(true);
    expect(sampleCampaign().weapons.weapon_hunting_bow?.icon).toBe('bow');
    expect(sampleCampaign().weapons.weapon_mace_and_buckler?.icon).toBe('maceShield');
  });

  it('guesses the icon of older saves’ weapons from their names', () => {
    expect(iconForName('Ballesta pesada')).toBe('crossbow');
    expect(iconForName('Arc llarg')).toBe('bow');
    expect(iconForName('Martell de guerra')).toBe('hammer');
    expect(iconForName('Llengua de l’Engolidor')).toBe('whip');
    expect(iconForName('Espasa curta')).toBe('sword');
    const state = sampleCampaign();
    const older = JSON.parse(serializeState(state)) as {
      version: number;
      state: { weapons: Record<string, Record<string, unknown>> };
    };
    for (const weapon of Object.values(older.state.weapons)) {
      delete weapon.icon;
    }
    const restored = restoreState(JSON.stringify({ ...older, version: 48 }));
    expect(restored?.weapons.weapon_war_hammer?.icon).toBe('hammer');
    expect(restored?.weapons.weapon_spear?.icon).toBe('spear');
  });
});
