import { describe, expect, it } from 'vitest';
import { emptyCampaign, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { withExplored } from '../../../src/core/map/fog.ts';
import { changesBetween } from '../../../src/core/online/changes.ts';
import { newCampaignState, summaryOf } from '../../../src/core/online/lobby.ts';
import { withWorldOf, worldChangesFor } from '../../../src/core/online/sharedWorld.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';

const MARKET = 'map_riudarenes_market';
const HEART = 'gem_passive_brave_heart';

function hiddenPlace(state: GameState): string {
  const place = Object.values(state.places).find((each) => !each.discovered);
  if (!place) {
    throw new Error('every place is known');
  }
  return place.id;
}

describe('campaigns sharing one world (Platforms 2.2)', () => {
  it('starts a new campaign with the world as it is now and the party empty', () => {
    const world = sampleCampaign();
    const gem = world.gems[HEART];
    if (!gem) {
      throw new Error('no heart');
    }
    const edited = { ...world, gems: { ...world.gems, [HEART]: { ...gem, name: 'Cor de lleó' } } };
    const fresh = newCampaignState(edited, emptyCampaign());
    expect(fresh.gems[HEART]?.name).toBe('Cor de lleó');
    expect(Object.keys(fresh.characters)).toEqual(['character_1']);
    expect(summaryOf({ id: 'campaign_2', name: 'Proves' }, fresh).characters).toEqual([
      { name: 'Personatge', player: null },
    ]);
  });

  it('keeps what each party explored, found and discovered to itself', () => {
    const one = sampleCampaign();
    const other = emptyCampaign();
    const market = one.maps[MARKET];
    const place = hiddenPlace(one);
    if (!market) {
      throw new Error('no market');
    }
    const explored: GameState = {
      ...one,
      maps: { ...one.maps, [MARKET]: withExplored(market, new Set([0, 1, 2])) },
      places: {
        ...one.places,
        [place]: { ...(one.places[place] as GameState['places'][string]), discovered: true },
      },
    };
    expect(worldChangesFor(other, changesBetween(one, explored))).toEqual([]);
    const shared = withWorldOf(other, explored);
    expect(shared.maps[MARKET]?.explored).toBe(other.maps[MARKET]?.explored);
    expect(shared.places[place]?.discovered).toBe(false);
  });

  it('shares a map edit but keeps each party’s own stock left in the shops', () => {
    const one = sampleCampaign();
    const map = Object.values(one.maps).find((each) => each.vendors[0]?.stock[0]);
    const vendor = map?.vendors[0];
    const item = vendor?.stock[0];
    if (!map || !vendor || !item) {
      throw new Error('no shop');
    }
    const other: GameState = {
      ...one,
      maps: {
        ...one.maps,
        [map.id]: {
          ...map,
          vendors: [{ ...vendor, stock: [{ ...item, left: 0 }, ...vendor.stock.slice(1)] }],
        },
      },
    };
    const renamed: GameState = {
      ...one,
      maps: { ...one.maps, [map.id]: { ...map, name: 'Plaça nova' } },
    };
    const [change, ...rest] = worldChangesFor(other, changesBetween(one, renamed));
    expect(rest).toEqual([]);
    const shared = withWorldOf(other, renamed);
    expect(change?.id).toBe(map.id);
    expect(shared.maps[map.id]?.name).toBe('Plaça nova');
    expect(shared.maps[map.id]?.vendors[0]?.stock[0]?.left).toBe(0);
  });

  it('keeps what a travelling merchant brought to this party’s meeting (answer 514 A)', () => {
    const one = sampleCampaign();
    const map = one.maps.map_road_merchant;
    const vendor = map?.vendors[0];
    if (!map || !vendor) {
      throw new Error('no merchant');
    }
    const brought = {
      piece: { kind: 'gem' as const, gem: HEART },
      price: 3,
      left: 1,
      drawn: true as const,
    };
    const other: GameState = {
      ...one,
      maps: {
        ...one.maps,
        [map.id]: { ...map, vendors: [{ ...vendor, stock: [...vendor.stock, brought] }] },
      },
    };
    const renamed: GameState = {
      ...one,
      maps: { ...one.maps, [map.id]: { ...map, name: 'Prat nou' } },
    };
    const shared = withWorldOf(other, renamed);
    expect(shared.maps[map.id]?.vendors[0]?.stock).toEqual([...vendor.stock, brought]);
  });
});
