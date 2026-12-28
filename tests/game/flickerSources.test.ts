import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { flickerAt, flickerSources } from '../../src/game/map/flickerSources.ts';

describe('lights that flicker (answer 613 A)', () => {
  const state = sampleCampaign();

  it('finds the lit candles, lanterns, fires and glows of a map, never the unlit ones', () => {
    const home = state.maps.map_vein_home_upper;
    if (!home) {
      throw new Error('no Racó');
    }
    const sources = flickerSources(home);
    expect(sources.length).toBeGreaterThan(0);
    const unlit = (home.decor ?? []).filter((each) => each.piece.includes('unlit'));
    for (const piece of unlit) {
      expect(sources.some((each) => each.x === piece.centreX && each.y === piece.centreY)).toBe(
        false,
      );
    }
  });

  it('flickers fire quickly and glows of the Vein slowly, always between 0.6 and 1', () => {
    const fire = Array.from({ length: 200 }, (_, at) => flickerAt(at * 37, 0.3, false));
    const cold = Array.from({ length: 200 }, (_, at) => flickerAt(at * 37, 0.3, true));
    for (const value of [...fire, ...cold]) {
      expect(value).toBeGreaterThanOrEqual(0.6);
      expect(value).toBeLessThanOrEqual(1);
    }
    const steps = (values: number[]) =>
      values.slice(1).reduce((sum, value, at) => sum + Math.abs(value - (values[at] ?? 0)), 0);
    expect(steps(fire)).toBeGreaterThan(steps(cold));
  });
});
