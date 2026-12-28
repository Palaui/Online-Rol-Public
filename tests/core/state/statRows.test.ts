import { describe, expect, it } from 'vitest';
import { statRows } from '../../../src/core/state/compare.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('comparing a found piece side by side (answer 462 A)', () => {
  const state = startedCampaign();

  it('gives each stat its value now and with the found piece', () => {
    const gems = Object.values(state.gems).filter(
      (gem) => gem.type === 'playerPassive' && Object.keys(gem.bonus).length > 0,
    );
    const [found, there] = gems;
    if (!found || !there) {
      throw new Error('no passives');
    }
    const rows = statRows(state, { kind: 'gem', gem: found.id }, { kind: 'gem', gem: there.id });
    for (const row of rows) {
      expect(row.before).toBe((there.bonus as Record<string, number>)[row.stat] ?? 0);
      expect(row.after).toBe((found.bonus as Record<string, number>)[row.stat] ?? 0);
    }
    expect(rows.length).toBeGreaterThan(0);
  });

  it('compares a weapon with an empty slot from zero', () => {
    const weapon = Object.values(state.weapons)[0];
    if (!weapon) {
      throw new Error('no weapon');
    }
    const rows = statRows(state, { kind: 'weapon', weapon: weapon.id, gems: [] }, null);
    expect(rows.find((row) => row.stat === 'attack')).toEqual({
      stat: 'attack',
      before: 0,
      after: weapon.baseAttack,
    });
  });
});
