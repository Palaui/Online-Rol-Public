import { describe, expect, it } from 'vitest';
import { withNewContent } from '../../src/content/newContent.ts';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { GameState } from '../../src/core/state/gameState.ts';

function beforeLooks(): GameState {
  const state = sampleCampaign();
  const monsters = Object.fromEntries(
    Object.entries(state.monsters).map(([id, { look: _, ...monster }]) => [id, monster]),
  );
  const maps = Object.fromEntries(
    Object.entries(state.maps).map(([id, map]) => [
      id,
      {
        ...map,
        vendors: map.vendors
          .map((vendor) => ({
            ...vendor,
            stock: vendor.stock.filter((item) => item.piece.kind !== 'look'),
          }))
          .filter((vendor) => vendor.stock.length > 0),
      },
    ]),
  );
  return { ...state, looks: {}, monsters, maps };
}

describe('a save from before the looks (Platforms 4.1)', () => {
  it('gets the looks, the monsters’ looks and the looks for sale when it is loaded', () => {
    const updated = withNewContent(beforeLooks());
    const fresh = sampleCampaign();
    expect(Object.keys(updated.looks)).toEqual(Object.keys(fresh.looks));
    expect(updated.monsters.monster_wild_goat?.look).toEqual(
      fresh.monsters.monster_wild_goat?.look,
    );
    expect(updated.maps.map_hermitage?.vendors).toEqual(fresh.maps.map_hermitage?.vendors);
    const market = updated.maps.map_riudarenes_market?.vendors.find(
      (each) => each.id === 'vendor_2',
    );
    expect(market?.stock.some((item) => item.piece.kind === 'look')).toBe(true);
  });

  it('leaves a save that already has looks as it is', () => {
    const state = sampleCampaign();
    const looks = { look_crown: state.looks.look_crown };
    const kept = withNewContent({ ...state, looks } as GameState);
    expect(Object.keys(kept.looks)).toEqual(['look_crown']);
  });

  it('names the coins by their colour in campaigns saved before', () => {
    const fresh = sampleCampaign();
    const copper = fresh.gems.gem_money_copper;
    const cave = fresh.places.place_old_bridge;
    if (!copper || !cave) {
      throw new Error('missing sample data');
    }
    const older = {
      ...fresh,
      gems: { ...fresh.gems, gem_money_copper: { ...copper, name: 'Moneda de coure' } },
      places: {
        ...fresh.places,
        place_old_bridge: { ...cave, description: 'Un cofre amb una moneda de coure.' },
      },
    };
    const upgraded = withNewContent(older);
    expect(upgraded.gems.gem_money_copper?.name).toBe('Moneda');
    expect(upgraded.places.place_old_bridge?.description).toBe('Un cofre amb una moneda verda.');
  });
});
