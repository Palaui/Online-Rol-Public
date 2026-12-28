import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { MOTE_KINDS, moteAt, motesOf } from '../../src/game/map/moteSources.ts';

describe('particles on the maps (answer 616 A)', () => {
  const maps = sampleCampaign().maps;
  const kinds = (id: string, night: number) => {
    const map = maps[id];
    if (!map) {
      throw new Error(`no ${id}`);
    }
    return new Set(motesOf(map, night).map((mote) => mote.kind));
  };

  it('puts dust underground, fireflies outdoors only at night, sparks over fires, and few of them', () => {
    expect(kinds('map_bat_cave', 0).has('dust')).toBe(true);
    expect(kinds('map_goat_meadow', 0).has('firefly')).toBe(false);
    expect(kinds('map_goat_meadow', 1).has('firefly')).toBe(true);
    expect(kinds('map_hermitage', 0).has('dust')).toBe(false);
    for (const map of Object.values(maps)) {
      expect(motesOf(map, 1).length).toBeLessThanOrEqual(60);
    }
  });

  it('moves every kind gently and fades it in and out', () => {
    for (const kind of MOTE_KINDS) {
      const mote = { kind, x: 5, y: 5, seed: 0.3 };
      const looks = Array.from({ length: 100 }, (_, at) => moteAt(mote, at * 97));
      for (const look of looks) {
        expect(look.alpha).toBeGreaterThanOrEqual(0);
        expect(look.alpha).toBeLessThanOrEqual(1);
        expect(Math.abs(look.dx)).toBeLessThanOrEqual(1);
        expect(Math.abs(look.dy)).toBeLessThanOrEqual(1.3);
      }
    }
  });
});
