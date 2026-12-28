import { describe, expect, it } from 'vitest';
import { reduce } from '../../src/core/state/reduce.ts';
import { combatStartWords } from '../../src/ui/combatBanner.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('the start of a fight is shown big (answer 869 B)', () => {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const exploring = reduce(base, {
    type: 'startFight',
    map: 'map_goat_meadow',
    characters: Object.keys(base.characters),
    monsters: [],
    exploring: true,
  }).fight;
  if (!exploring) {
    throw new Error('no exploration');
  }
  const fighting = { ...exploring, exploring: false };

  it('when the party is seen, and when it strikes first', () => {
    expect(combatStartWords(exploring, fighting)).toMatch(/Us han vist/);
    expect(combatStartWords(exploring, { ...fighting, surprise: ['a'] })).toMatch(/sorprès/);
  });

  it('only on that change', () => {
    expect(combatStartWords(fighting, fighting)).toBeNull();
    expect(combatStartWords(exploring, exploring)).toBeNull();
    expect(combatStartWords(null, fighting)).toBeNull();
  });
});
