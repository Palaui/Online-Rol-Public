import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { mapFromText } from '../../../src/core/map/mapText.ts';
import {
  bagBought,
  buy,
  buyingPrice,
  pieceValue,
  sell,
  type Vendor,
} from '../../../src/core/shops/shops.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { rumourKnown, withRumour } from '../../../src/core/world/rumours.ts';

const coin = (gem: string): Piece => ({ kind: 'gem', gem });
const feet: Piece = { kind: 'gem', gem: 'gem_passive_light_feet' };
const device: Piece = { kind: 'device', copies: 2 };
const state = sampleCampaign();

describe('paying a vendor (Mechanics 4.8)', () => {
  it('pays with the cheapest coins and gets the change in small coins', () => {
    const trade = buy(
      state,
      [coin('gem_money_gold'), coin('gem_money_shard'), null, null],
      device,
      9,
    );
    expect(trade).toEqual({
      bank: [device, coin('gem_money_shard'), coin('gem_money_copper'), coin('gem_money_shard')],
    });
  });

  it('pays the exact price when it can, without change', () => {
    const trade = buy(state, [coin('gem_money_copper'), coin('gem_money_copper'), null], device, 4);
    expect(trade).toEqual({ bank: [device, null, null] });
  });

  it('needs enough coins and room in the bank for what comes back', () => {
    expect(buy(state, [coin('gem_money_shard'), null], device, 4)).toEqual({
      problem: 'not_enough_coins',
    });
    expect(buy(state, [coin('gem_money_gold'), feet, feet, feet], device, 5)).toEqual({
      problem: 'no_room',
    });
  });

  it('sells at half the value, in coins, but never coins (answer 467 A)', () => {
    expect(sell(state, [feet, null], 0, 1)).toEqual({ bank: [coin('gem_money_shard'), null] });
    expect(sell(state, [coin('gem_money_gold')], 0, 4)).toEqual({ problem: 'not_for_sale' });
    const vendor: Vendor = {
      id: 'vendor_1',
      name: 'Marxant',
      tile: { x: 0, y: 0 },
      facing: 'down',
      stock: [{ piece: { kind: 'device', copies: 2 }, price: 6, left: 1 }],
    };
    expect(vendor.stock[0]?.price).toBe(6);
    expect(buyingPrice(state, device)).toBe(2);
    expect(buyingPrice(state, feet)).toBe(1);
    expect(buyingPrice(state, coin('gem_money_gold'))).toBe(0);
  });

  it('buys a weapon for half its own value, not counting the gems set in it (answer 468 A)', () => {
    const vendor: Vendor = {
      id: 'vendor_1',
      name: 'Ferrer',
      tile: { x: 0, y: 0 },
      facing: 'down',
      stock: [{ piece: { kind: 'weapon', weapon: 'weapon_short_sword' }, price: 6, left: 1 }],
    };
    const keen = { kind: 'gem', gem: 'gem_weapon_keen_edge' } as const;
    const armed: Piece = { kind: 'weapon', weapon: 'weapon_short_sword', gems: [keen, null] };
    expect(vendor.stock[0]?.price).toBe(6);
    expect(buyingPrice(state, armed)).toBe(3);
    expect(buyingPrice(state, armed)).toBe(buyingPrice(state, { ...armed, gems: [null, null] }));
  });
});

describe('trading with a vendor on a map (Mechanics 4.8)', () => {
  const market = (): GameState => {
    const map = mapFromText('map_market', {
      name: 'Mercat',
      rows: ['.....', '.....', '.....', '.....', '.....'],
      vendors: [
        {
          name: 'Marxant',
          tile: { x: 1, y: 0 },
          facing: 'down',
          stock: [{ piece: { kind: 'device', copies: 2 }, price: 4, left: 1 }],
        },
      ],
    });
    const aina = state.characters.character_nil;
    if (!aina) {
      throw new Error('no Aina');
    }
    const ready: GameState = {
      ...state,
      profile: 'master',
      maps: { ...state.maps, map_market: map },
      characters: {
        ...state.characters,
        character_nil: { ...aina, bank: [coin('gem_money_crown'), null, null, null, null, null] },
      },
    };
    return reduce(ready, {
      type: 'startFight',
      map: 'map_market',
      characters: ['character_nil'],
      monsters: [],
      exploring: true,
    });
  };

  it('buys only from beside the vendor while exploring, until the stock runs out', () => {
    const exploring = market();
    expect(exploring.fight?.fighters[0]?.tile).toEqual({ x: 0, y: 0 });
    const action = {
      type: 'buyFromVendor',
      character: 'character_nil',
      vendor: 'vendor_1',
      item: 0,
    } as const;
    const bought = reduce(exploring, action);
    expect(bought.characters.character_nil?.bank).toEqual([
      coin('gem_money_gold'),
      coin('gem_money_gold'),
      coin('gem_money_silver'),
      coin('gem_money_silver'),
      null,
      null,
    ]);
    expect(bought.devices).toEqual([2]);
    expect(bought.maps.map_market?.vendors[0]?.stock[0]?.left).toBe(0);
    expect(reduce(bought, action)).toBe(bought);
  });

  it('keeps a piece out of sale until the quest it waits for is done (answer 379 A)', () => {
    const exploring = market();
    const map = exploring.maps.map_market;
    const vendor = map?.vendors[0];
    if (!map || !vendor) {
      throw new Error('no vendor');
    }
    const waiting: GameState = {
      ...exploring,
      maps: {
        ...exploring.maps,
        map_market: {
          ...map,
          vendors: [
            {
              ...vendor,
              stock: vendor.stock.map((item) => ({ ...item, after: 'quest_old_mine' })),
            },
          ],
        },
      },
    };
    const action = {
      type: 'buyFromVendor',
      character: 'character_nil',
      vendor: 'vendor_1',
      item: 0,
    } as const;
    expect(reduce(waiting, action)).toBe(waiting);
    const done: GameState = {
      ...waiting,
      questLog: { ...waiting.questLog, quest_old_mine: 'done' },
    };
    expect(reduce(done, action).devices).toEqual([2]);
  });

  it('does nothing from afar', () => {
    const exploring = market();
    const map = exploring.maps.map_market;
    const vendor = map?.vendors[0];
    if (!map || !vendor) {
      throw new Error('no market');
    }
    const far: GameState = {
      ...exploring,
      maps: {
        ...exploring.maps,
        map_market: { ...map, vendors: [{ ...vendor, tile: { x: 4, y: 4 } }] },
      },
    };
    expect(
      reduce(far, {
        type: 'buyFromVendor',
        character: 'character_nil',
        vendor: 'vendor_1',
        item: 0,
      }),
    ).toBe(far);
  });
});

describe('placing vendors in the map editor (Mechanics 4.8)', () => {
  it('puts a vendor on a free tile, saves what they sell and takes them away', () => {
    const master: GameState = { ...state, profile: 'master' };
    let next = reduce(master, {
      type: 'placeVendor',
      map: 'map_goat_meadow',
      tile: { x: 1, y: 1 },
      name: 'Marxant',
    });
    const vendor = next.maps.map_goat_meadow?.vendors[0];
    expect(vendor && [vendor.id, vendor.name, vendor.stock]).toEqual(['vendor_1', 'Marxant', []]);
    if (!vendor) {
      throw new Error('no vendor');
    }
    expect(
      reduce(next, {
        type: 'placeVendor',
        map: 'map_goat_meadow',
        tile: { x: 1, y: 1 },
        name: 'Un altre',
      }),
    ).toBe(next);
    const stock = [{ piece: { kind: 'device', copies: 2 } as const, price: 4, left: 2 }];
    next = reduce(next, {
      type: 'saveVendor',
      map: 'map_goat_meadow',
      vendor: { ...vendor, stock },
    });
    expect(next.maps.map_goat_meadow?.vendors[0]?.stock).toEqual(stock);
    const badPrice = [{ ...stock[0], price: -1 }] as typeof stock;
    expect(
      reduce(next, {
        type: 'saveVendor',
        map: 'map_goat_meadow',
        vendor: { ...vendor, stock: badPrice },
      }),
    ).toBe(next);
    next = reduce(next, { type: 'removeVendor', map: 'map_goat_meadow', vendor: 'vendor_1' });
    expect(next.maps.map_goat_meadow?.vendors).toEqual([]);
    expect(
      reduce(state, {
        type: 'placeVendor',
        map: 'map_goat_meadow',
        tile: { x: 1, y: 1 },
        name: 'x',
      }),
    ).toBe(state);
  });
});

describe('bags (Mechanics 4.8)', () => {
  it('replace the whole bank with a bigger one, keeping every piece', () => {
    expect(
      bagBought(state, [coin('gem_money_copper'), coin('gem_money_copper'), feet, null], 5, 4),
    ).toEqual({
      bank: [null, null, feet, null, null],
    });
  });

  it('are never the same size or smaller, and need the coins', () => {
    const bank = [coin('gem_money_gold'), null, null, null, null];
    expect(bagBought(state, bank, 5, 4)).toEqual({ problem: 'not_bigger' });
    expect(bagBought(state, [coin('gem_money_shard'), null, null, null], 6, 12)).toEqual({
      problem: 'not_enough_coins',
    });
  });

  it('are worth more the bigger they are', () => {
    expect(pieceValue(state, { kind: 'bag', slots: 5 })).toBe(4);
    expect(pieceValue(state, { kind: 'bag', slots: 6 })).toBe(8);
    expect(pieceValue(state, { kind: 'bag', slots: 9 })).toBe(0);
  });
});

describe('rumours (Mechanics 4.8)', () => {
  it('reveal a monster family in the book, or a place on the map', () => {
    expect(rumourKnown(state, 'monsterFamily', 'family_monster_cave')).toBe(false);
    const told = withRumour(state, 'monsterFamily', 'family_monster_cave');
    expect(told.revealed.monster).toContain('monster_spider_mother');
    expect(rumourKnown(told, 'monsterFamily', 'family_monster_cave')).toBe(true);
    expect(state.places.place_bat_cave?.discovered).toBe(false);
    const found = withRumour(state, 'place', 'place_bat_cave');
    expect(found.places.place_bat_cave?.discovered).toBe(true);
    expect(rumourKnown(found, 'place', 'place_bat_cave')).toBe(true);
  });

  it('are worth something only when they talk about something real', () => {
    expect(pieceValue(state, { kind: 'rumour', about: 'place', id: 'place_bat_cave' })).toBe(2);
    expect(pieceValue(state, { kind: 'rumour', about: 'place', id: 'nowhere' })).toBe(0);
  });
});

describe('free things (Mechanics 4.8)', () => {
  it('are taken without any coin, as long as there is room', () => {
    expect(buy(state, [null, null], device, 0)).toEqual({ bank: [device, null] });
    expect(buy(state, [feet], device, 0)).toEqual({ problem: 'no_room' });
  });
});
