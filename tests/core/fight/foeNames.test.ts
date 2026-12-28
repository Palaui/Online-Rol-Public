import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

describe('naming the foes of a fight (Content 3.1)', () => {
  it('numbers foes with the same name even when they are different rarities', () => {
    const state = { ...sampleCampaign(), profile: 'master' as const };
    const started = reduce(state, {
      type: 'startFight',
      map: 'map_forest_clearing',
      characters: Object.keys(state.characters),
      monsters: [
        { template: 'monster_wild_buck', count: 1 },
        { template: 'monster_old_buck', count: 1 },
      ],
    });
    const foes = started.fight?.fighters.filter((each) => each.side === 'foes') ?? [];
    expect(foes.map((each) => each.name).filter((name) => name.startsWith('Boc'))).toEqual([
      'Boc 1',
      'Boc 2',
    ]);
  });
});
