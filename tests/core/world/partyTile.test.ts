import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { partyTile } from '../../../src/core/world/places.ts';

describe('where the party is on the world (Screens 6b.1)', () => {
  it('is the tile of its place, or nowhere when it is not at one', () => {
    const state = sampleCampaign();
    expect(partyTile(state)).toEqual(state.places.place_riudarenes?.tile);
    expect(partyTile({ ...state, journey: { ...state.journey, place: null } })).toBeNull();
  });
});
