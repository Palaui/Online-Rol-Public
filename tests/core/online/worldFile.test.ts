import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { withExplored } from '../../../src/core/map/fog.ts';
import {
  readWorld,
  worldDigest,
  worldFileText,
  worldOf,
  writtenWorld,
} from '../../../src/core/online/worldFile.ts';

describe('the world in one data file (Platforms 2.3)', () => {
  it('writes maps as rows of tiles and reads back the same world', () => {
    const world = worldOf(sampleCampaign());
    const written = writtenWorld(world) as { maps: Record<string, { tiles: unknown }> };
    expect(Array.isArray(written.maps.map_riudarenes_market?.tiles)).toBe(true);
    expect(readWorld(JSON.parse(JSON.stringify(written)))).toEqual(world);
    expect(JSON.parse(worldFileText(world, 'abc')).base).toBe('abc');
  });

  it('gives the same digest whatever a campaign explored or discovered, and a new one for an edit', () => {
    const state = sampleCampaign();
    const market = state.maps.map_riudarenes_market;
    const place = state.places.place_riudarenes;
    if (!market || !place) {
      throw new Error('missing content');
    }
    const played = worldOf({
      ...state,
      maps: { ...state.maps, [market.id]: withExplored(market, new Set([1, 2])) },
      places: { ...state.places, [place.id]: { ...place, discovered: !place.discovered } },
    });
    expect(worldDigest(played)).toBe(worldDigest(worldOf(state)));
    const renamed = worldOf({
      ...state,
      places: { ...state.places, [place.id]: { ...place, name: 'Estanyol de Dalt' } },
    });
    expect(worldDigest(renamed)).not.toBe(worldDigest(worldOf(state)));
  });
});
