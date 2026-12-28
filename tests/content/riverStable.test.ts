import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';

describe('the river stable (answer 673 A)', () => {
  const state = sampleCampaign();

  it('is a short way from Estanyol, by the river', () => {
    const stable = state.places.place_river_stable;
    expect(stable?.maps).toEqual(['map_river_stable']);
    const road = Object.values(state.paths).find(
      (path) =>
        [path.from, path.to].includes('place_riudarenes') &&
        [path.from, path.to].includes('place_river_stable'),
    );
    expect(road?.minutes).toBe(30);
  });

  it('sells the valley’s mounts of level 1 and 2, never level 3', () => {
    const keeper = state.maps.map_river_stable?.vendors[0];
    const sold = (keeper?.stock ?? []).flatMap((item) =>
      item.piece.kind === 'mount' ? [state.mounts[item.piece.mount]] : [],
    );
    expect(sold.length).toBe(5);
    expect(sold.every((mount) => mount !== undefined && mount.level <= 2)).toBe(true);
  });
});
