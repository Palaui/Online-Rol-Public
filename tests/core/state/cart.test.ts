import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { cartReachable, stowable, withCart } from '../../../src/core/state/cart.ts';
import type { Character, GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const gem = (id: string): Piece => ({ kind: 'gem', gem: id });

function party(bank: (Piece | null)[], cart: number | null): GameState {
  const base = { ...startedCampaign(), profile: 'player' as const, selected: 'character_nil' };
  const nil = base.characters.character_nil as Character;
  const ready = { ...base, characters: { ...base.characters, character_nil: { ...nil, bank } } };
  return cart === null ? ready : withCart(ready, cart);
}

describe('the party cart (answer 405)', () => {
  it('holds pieces put in and taken out by a character, without stacking', () => {
    const state = party([gem('gem_dust_green'), gem('gem_dust_green'), null], 6);
    const stowed = reduce(
      reduce(state, { type: 'stowInCart', character: 'character_nil', index: 0 }),
      {
        type: 'stowInCart',
        character: 'character_nil',
        index: 1,
      },
    );
    expect(stowed.cart).toEqual([
      gem('gem_dust_green'),
      gem('gem_dust_green'),
      null,
      null,
      null,
      null,
    ]);
    expect(stowed.characters.character_nil?.bank).toEqual([null, null, null]);
    expect(stowed.log.at(-1)?.kind).toBe('stowed');
    const taken = reduce(stowed, { type: 'takeFromCart', character: 'character_nil', index: 1 });
    expect(taken.characters.character_nil?.bank).toEqual([gem('gem_dust_green'), null, null]);
  });

  it('is one slot for a party without a mount, and grows keeping what it holds', () => {
    expect(sampleCampaign().cart).toEqual([null]);
    const none = party([gem('gem_dust_green'), gem('gem_dust_blue')], null);
    const one = reduce(none, { type: 'stowInCart', character: 'character_nil', index: 0 });
    expect(one.cart).toEqual([gem('gem_dust_green')]);
    expect(reduce(one, { type: 'stowInCart', character: 'character_nil', index: 1 })).toBe(one);
    const small = {
      ...withCart(none, 6),
      cart: [gem('gem_dust_blue'), null, null, null, null, null],
    };
    expect(withCart(small, 10).cart).toEqual([gem('gem_dust_blue'), ...Array(9).fill(null)]);
    expect(withCart(small, 6)).toBe(small);
  });

  it('stays out of maps with foes, but is there on the world and maps only for exploring', () => {
    const state = party([gem('gem_dust_green')], 6);
    expect(cartReachable(state)).toBe(true);
    const meadow = reduce(
      { ...state, profile: 'master' },
      {
        type: 'startFight',
        map: 'map_goat_meadow',
        characters: ['character_nil'],
        monsters: [],
        exploring: true,
      },
    );
    expect(cartReachable(meadow)).toBe(false);
    const won = {
      ...meadow,
      progress: { ...meadow.progress, wonMaps: [...meadow.progress.wonMaps, 'map_goat_meadow'] },
    };
    expect(cartReachable(won)).toBe(true);
    const fighting = { ...meadow, profile: 'player' as const };
    expect(reduce(fighting, { type: 'stowInCart', character: 'character_nil', index: 0 })).toBe(
      fighting,
    );
    const roaming = {
      ...meadow,
      maps: {
        ...meadow.maps,
        map_goat_meadow: { ...(meadow.maps.map_goat_meadow ?? fail()), roam: true },
      },
    };
    expect(cartReachable(roaming)).toBe(true);
  });

  it('is bought for the whole party, and a smaller one is refused once there is one', () => {
    const base = party([gem('gem_money_silver'), gem('gem_money_silver'), null, null], null);
    let state = reduce(
      { ...base, profile: 'master' },
      {
        type: 'startFight',
        map: 'map_riudarenes_market',
        characters: ['character_nil'],
        monsters: [],
        exploring: true,
      },
    );
    const fighter = state.fight?.fighters[0];
    if (!fighter) {
      throw new Error('no fighter');
    }
    state = reduce(state, {
      type: 'moveFighter',
      fighter: fighter.id,
      to: { x: 9, y: 6 },
      free: true,
    });
    const marxant = state.maps.map_riudarenes_market?.vendors.find(
      (each) => each.id === 'vendor_2',
    );
    const index = marxant?.stock.findIndex((item) => item.piece.kind === 'mount') ?? -1;
    const buy = {
      type: 'buyFromVendor',
      character: 'character_nil',
      vendor: 'vendor_2',
      item: index,
    } as const;
    const bought = reduce({ ...state, profile: 'player' }, buy);
    expect(bought.cart).toHaveLength(6);
    expect(bought.stable).toEqual({ owned: { mount_cart_6: { tier: 0 } }, riding: 'mount_cart_6' });
    expect(reduce(bought, buy)).toBe(bought);
  });

  it('is sold by the Marxant as a mount, a small and a big one', () => {
    const market = startedCampaign().maps.map_riudarenes_market;
    const carts = market?.vendors.flatMap((vendor) =>
      vendor.stock.filter((item) => item.piece.kind === 'mount'),
    );
    expect(
      carts?.map((item) => [item.piece.kind === 'mount' ? item.piece.mount : '', item.price]),
    ).toEqual([
      ['mount_cart_6', 4],
      ['mount_cart_10', 12],
    ]);
  });
});

function fail(): never {
  throw new Error('no meadow');
}

describe('leaving pieces from an empty slot (bug: an empty cart looked unusable)', () => {
  it('offers every bank piece but the devices', () => {
    expect(
      stowable([gem('gem_dust_green'), null, { kind: 'device', copies: 2 }, gem('gem_dust_blue')]),
    ).toEqual([0, 3]);
    expect(stowable([null, { kind: 'device', copies: 2 }])).toEqual([]);
  });
});
