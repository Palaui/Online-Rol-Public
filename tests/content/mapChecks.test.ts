import { describe, expect, it } from 'vitest';
import { placementProblems, unblockedFurniture } from '../../src/content/mapChecks.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';

describe('the world’s maps are sound (Content)', () => {
  const state = sampleCampaign();
  const maps = Object.values(state.maps);

  it('puts every foe, person, vendor and exit where they can stand, one to a square', () => {
    expect(maps.flatMap((map) => placementProblems(state, map))).toEqual([]);
  });

  it('blocks the squares under every big piece of furniture', () => {
    expect(maps.flatMap((map) => unblockedFurniture(map))).toEqual([]);
  });
});

describe('the decor catalogue (Content)', () => {
  it('names every group and every set, and every set piece exists', async () => {
    const { DECOR_GROUPS } = await import('../../src/content/decorCatalogue.ts');
    const { brokenSetPieces, DECOR_SETS, SCATTER_SETS } = await import(
      '../../src/content/decorSets.ts'
    );
    const texts = (await import('../../src/content/text/ca.json')).default as Record<
      string,
      string
    >;
    const keys = [
      ...DECOR_GROUPS.map((group) => `decor_group_${group}`),
      ...DECOR_SETS.map((set) => `decor_set_${set.id}`),
      ...SCATTER_SETS.map((set) => `decor_scatter_${set.id}`),
    ];
    expect(keys.filter((key) => !(key in texts))).toEqual([]);
    expect(brokenSetPieces()).toEqual([]);
  });
});
