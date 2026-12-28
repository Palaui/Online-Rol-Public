import { describe, expect, it } from 'vitest';
import { RENAMED_IDS } from '../../../src/core/save/renamedIds.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const OLD = Object.fromEntries(Object.entries(RENAMED_IDS).map(([was, now]) => [now, was]));

function withOldIds(value: unknown): unknown {
  if (typeof value === 'string') {
    return OLD[value] ?? value;
  }
  if (Array.isArray(value)) {
    return value.map(withOldIds);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, each]) => [OLD[key] ?? key, withOldIds(each)]),
    );
  }
  return value;
}

describe('weapon gem ids follow their type (answer 861 A)', () => {
  it('names every weapon skill gem_skill_ and every weapon passive gem_weapon_', () => {
    const gems = Object.values(startedCampaign().gems).filter(
      (gem) => gem.family !== undefined && !gem.id.startsWith('gem_monster_'),
    );
    for (const gem of gems.filter((each) => each.bound)) {
      expect(gem.id.startsWith(gem.type === 'skill' ? 'gem_skill_' : 'gem_weapon_'), gem.id).toBe(
        true,
      );
    }
    expect(gems.some((gem) => gem.id === 'gem_skill_whirl' && gem.type === 'skill')).toBe(true);
  });

  it('renames the old ids of a saved campaign as it loads', () => {
    const state = startedCampaign();
    const saved = JSON.parse(serializeState(state));
    const old = JSON.stringify({ version: 74, state: withOldIds(saved.state) });
    expect(old).toContain('"gem_weapon_whirl"');
    expect(old).toContain('"family_gem_edge"');
    const loaded = restoreState(old);
    expect(loaded?.gems.gem_skill_whirl?.id).toBe('gem_skill_whirl');
    expect(loaded?.gemFamilies.family_gem_forge?.id).toBe('family_gem_forge');
    expect(JSON.stringify(loaded)).toBe(JSON.stringify(state));
  });
});
