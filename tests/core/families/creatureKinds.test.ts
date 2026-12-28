import { describe, expect, it } from 'vitest';
import { creatureKindOf, isCreatureKind } from '../../../src/core/families/creatureKinds.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('menes of the bestiary (answer 845 A)', () => {
  it('gives every monster family of the valley a mena', () => {
    const state = startedCampaign();
    const families = Object.values(state.monsterFamilies);
    expect(families.length).toBeGreaterThan(0);
    expect(families.every((family) => isCreatureKind(family.creature))).toBe(true);
    expect(creatureKindOf(state.monsterFamilies.family_monster_dead_miners)).toBe('dead');
    expect(creatureKindOf(undefined)).toBe('beasts');
  });

  it('keeps the mena the master picks, and refuses one that does not exist', () => {
    const state = { ...startedCampaign(), profile: 'master' as const };
    const wolves = state.monsterFamilies.family_monster_wolves;
    if (!wolves) {
      throw new Error('no wolves');
    }
    const { id, ...draft } = wolves;
    const saved = reduce(state, {
      type: 'saveFamily',
      kind: 'monster',
      id,
      family: { ...draft, creature: 'threats' },
    });
    expect(saved.monsterFamilies[id]?.creature).toBe('threats');
    const refused = reduce(state, {
      type: 'saveFamily',
      kind: 'monster',
      id,
      family: { ...draft, creature: 'dragons' as never },
    });
    expect(refused).toBe(state);
  });
});
