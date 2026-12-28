import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { listedPlaces } from '../../src/ui/placeCatalogue.ts';

describe('the places catalogue (Screens)', () => {
  it('lists every place to the master and only the discovered ones to the players', () => {
    const master = { ...sampleCampaign(), profile: 'master' as const };
    const player = { ...master, profile: 'player' as const };
    const all = listedPlaces(master);
    const known = listedPlaces(player);
    expect(all.length).toBe(Object.keys(master.places).length);
    expect(known.every((place) => place.discovered)).toBe(true);
    expect(known.length).toBeLessThan(all.length);
  });
});
