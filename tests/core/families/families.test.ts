import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { familyProblems } from '../../../src/core/families/families.ts';
import { gemProblems } from '../../../src/core/gems/editing.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { testCampaign } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const master = (): GameState => ({ ...testCampaign(), profile: 'master' });
const SKIN = { name: ' Pell ', colour: 1, description: 'Endureixen el cos.' };

describe('families (Content 3)', () => {
  it('are made by the master, separately for gems and monsters', () => {
    const state = play(
      master(),
      { type: 'saveFamily', kind: 'gem', family: SKIN },
      { type: 'saveFamily', kind: 'monster', family: { ...SKIN, name: 'Llops' } },
    );
    expect(state.gemFamilies).toEqual({
      family_gem_1: { ...SKIN, id: 'family_gem_1', name: 'Pell' },
    });
    expect(Object.values(state.monsterFamilies).map((family) => family.name)).toEqual(['Llops']);
    const player = testCampaign();
    expect(reduce(player, { type: 'saveFamily', kind: 'gem', family: SKIN })).toBe(player);
  });

  it('hold gems and monsters, and leave them without a family when deleted', () => {
    let state = play(master(), { type: 'saveFamily', kind: 'gem', family: SKIN });
    const guard = state.gems.guard;
    if (!guard) {
      throw new Error('missing guard');
    }
    state = play(state, {
      type: 'saveGem',
      id: 'guard',
      gem: { ...guard, family: 'family_gem_1' },
    });
    expect(state.gems.guard?.family).toBe('family_gem_1');
    state = play(state, { type: 'deleteFamily', kind: 'gem', id: 'family_gem_1' });
    expect(state.gems.guard?.family).toBeNull();
    expect(state.gemFamilies).toEqual({});
    expect(gemProblems(state, { ...guard, family: 'family_gem_1' }, 'guard')).toEqual([
      'unknown_family',
    ]);
  });

  it('need a name and a known colour', () => {
    expect(familyProblems(SKIN)).toEqual([]);
    expect(familyProblems({ ...SKIN, name: '  ' })).toEqual(['name_missing']);
    expect(familyProblems({ ...SKIN, colour: 9 })).toEqual(['value_out_of_range']);
  });

  it('come empty into saves from before them', () => {
    const now = testCampaign();
    const { gemFamilies: _, monsterFamilies: __, ...rest } = now;
    const gems = Object.fromEntries(
      Object.entries(now.gems).map(([id, { family: ___, ...gem }]) => [id, gem]),
    );
    expect(restoreState(JSON.stringify({ version: 15, state: { ...rest, gems } }))).toEqual(now);
  });

  it('cover every gem and monster of the sample campaign', () => {
    const sample = sampleCampaign();
    for (const gem of Object.values(sample.gems)) {
      expect([gem.name, gem.family !== null && gem.family in sample.gemFamilies]).toEqual([
        gem.name,
        true,
      ]);
    }
    for (const monster of Object.values(sample.monsters)) {
      expect(monster.family !== null && monster.family in sample.monsterFamilies).toBe(true);
    }
  });
});
