import { describe, expect, it } from 'vitest';
import { vendorFits } from '../../../src/core/shops/shops.ts';
import { startedCampaign } from '../../content/startingParty.ts';

describe('vendors with topics (answers 847 A and 848)', () => {
  it('gives the guild master a plain greeting and a topic about ranks', () => {
    const state = startedCampaign();
    const master = state.maps.map_riudarenes_market?.vendors.find(
      (vendor) => vendor.name === 'Mestra dels gremis',
    );
    expect(master?.says).toBe('Benvinguts a la casa dels gremis. Passeu, passeu.');
    expect(master?.topics?.map((topic) => topic.id)).toEqual(['topic_guild_ranks']);
    expect(master && vendorFits(state, master)).toBe(true);
  });

  it('refuses topics that do not fit', () => {
    const state = startedCampaign();
    const vendor = state.maps.map_riudarenes_market?.vendors[0];
    if (!vendor) {
      throw new Error('no vendor');
    }
    expect(vendorFits(state, { ...vendor, topics: [{ id: 'a', title: '', text: 'x' }] })).toBe(
      false,
    );
  });
});
