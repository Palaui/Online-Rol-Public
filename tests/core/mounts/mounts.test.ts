import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  maySwapMounts,
  mountBank,
  mountSpeed,
  travelFactor,
  withMountFound,
  withMountOwned,
  withRiding,
} from '../../../src/core/mounts/mounts.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState, Piece } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { withBeatenReveals } from '../../../src/core/world/beatenReveals.ts';

const state = sampleCampaign();
const dust: Piece = { kind: 'gem', gem: 'gem_dust_green' };
const mount = (id: string) => {
  const found = state.mounts[id];
  if (!found) {
    throw new Error(`no ${id}`);
  }
  return found;
};
const path = (from: string, to: string) => {
  const found = Object.values(state.paths).find(
    (each) => state.places[each.from]?.name === from && state.places[each.to]?.name === to,
  );
  if (!found) {
    throw new Error('no path');
  }
  return found;
};

describe('mounts (Concept Mounts)', () => {
  it('grow a little with each tier, most in what they are good at (answer 684 A)', () => {
    const cart = mount('mount_cart_10');
    const horse = mount('mount_valley_horse');
    expect([0, 1, 2, 3].map((tier) => mountBank(cart, tier))).toEqual([10, 11, 12, 13]);
    expect([0, 1, 2, 3].map((tier) => mountSpeed(cart, tier))).toEqual([1, 1.05, 1.1, 1.15]);
    expect([0, 1, 2, 3].map((tier) => mountSpeed(horse, tier))).toEqual([2, 2.1, 2.2, 2.3]);
    expect([0, 1, 2, 3].map((tier) => mountBank(horse, tier))).toEqual([2, 2, 3, 3]);
    expect(mountSpeed(horse, 7)).toBe(2.3);
  });

  it('take a path at their speed only on a ground they ride, else at walking pace (683)', () => {
    const riding = withMountOwned(state, 'mount_valley_horse');
    expect(travelFactor(riding, path('Estanyol', 'Pont Vell'))).toBe(2);
    expect(travelFactor(riding, path('Cova de la Font Negra', 'La Vena Blava'))).toBe(1);
    expect(travelFactor(state, path('Estanyol', 'Pont Vell'))).toBe(1);
  });

  it('are ridden when bought, carrying over what fits, the rest waiting in the old bags', () => {
    const small = {
      ...withMountOwned(state, 'mount_cart_6'),
      cart: [dust, dust, dust, null, null, null],
    };
    const horse = withMountOwned(small, 'mount_valley_horse');
    expect(horse.stable.riding).toBe('mount_valley_horse');
    expect(horse.cart).toEqual([dust, dust]);
    expect(horse.stable.owned.mount_cart_6?.bags).toEqual([dust]);
  });

  it('keep their own bags when swapped at the Racó (672 A)', () => {
    const small = {
      ...withMountOwned(state, 'mount_cart_6'),
      cart: [dust, null, null, null, null, null],
    };
    const both = withMountOwned(small, 'mount_mule');
    const emptied = { ...both, cart: [null, null, null, null] };
    const back = withRiding(emptied, 'mount_cart_6', false);
    expect(back.cart).toEqual([null, null, null, null, null, null]);
    const again: GameState = { ...back, cart: [dust, dust, null, null, null, null] };
    const mule = withRiding(again, 'mount_mule', false);
    expect(mule.cart).toEqual([null, null, null, null]);
    expect(withRiding(mule, 'mount_cart_6', false).cart).toEqual([
      dust,
      dust,
      null,
      null,
      null,
      null,
    ]);
  });

  it('keep the better tier when found again', () => {
    const owned = withMountOwned(state, 'mount_mule');
    const better = withMountOwned(owned, 'mount_mule', 1);
    expect(better.stable.owned.mount_mule?.tier).toBe(1);
    expect(withMountOwned(better, 'mount_mule', 0)).toBe(better);
  });

  it('turn an old save’s cart into the cart mount it was', () => {
    const { mounts: _, stable: __, ...old } = { ...state, cart: Array(10).fill(null) };
    const restored = restoreState(JSON.stringify({ version: 67, state: old }));
    expect(restored?.stable).toEqual({
      owned: { mount_cart_10: { tier: 0 } },
      riding: 'mount_cart_10',
    });
  });
});

describe('swapping mounts at the Racó (answer 672 A)', () => {
  it('only works inside the Racó and with more than one mount', () => {
    const two = withMountOwned(withMountOwned(state, 'mount_cart_6'), 'mount_mule');
    expect(reduce(two, { type: 'rideMount', mount: 'mount_cart_6' })).toBe(two);
    const home = reduce(
      { ...two, profile: 'master' },
      {
        type: 'startFight',
        map: 'map_vein_home',
        characters: Object.keys(two.characters),
        monsters: [],
        exploring: true,
      },
    );
    expect(maySwapMounts(home)).toBe(true);
    expect(reduce(home, { type: 'rideMount', mount: 'mount_cart_6' }).stable.riding).toBe(
      'mount_cart_6',
    );
  });
});

describe('finding a mount (Marc, 2026-11-03)', () => {
  it('keeps the higher tier by itself and tells the old and the new', () => {
    const found = withMountFound(state, 'mount_mule', 0);
    expect(found.mountNews).toEqual({ mount: 'mount_mule', from: null, to: 0 });
    const better = withMountFound(found, 'mount_mule', 1);
    expect(better.stable.owned.mount_mule?.tier).toBe(1);
    expect(better.mountNews).toEqual({ mount: 'mount_mule', from: 0, to: 1 });
    const worse = withMountFound(better, 'mount_mule', 0);
    expect(worse.stable.owned.mount_mule?.tier).toBe(1);
    expect(reduce(worse, { type: 'mountNewsSeen' }).mountNews).toBeNull();
  });
});

describe('mounts in the book (answer 682 A)', () => {
  it('are made and changed by the master only, within their limits', () => {
    const draft = {
      name: 'Ase vell',
      description: '',
      icon: 'mule' as const,
      level: 1,
      speed: 1.1,
      bank: 3,
      grounds: ['road' as const],
      strength: 'bank' as const,
      price: 3,
    };
    const made = reduce({ ...state, profile: 'master' }, { type: 'saveMount', mount: draft });
    const added = Object.values(made.mounts).find((each) => each.name === 'Ase vell');
    expect(added?.bank).toBe(3);
    expect(reduce({ ...state, profile: 'player' }, { type: 'saveMount', mount: draft })).toEqual({
      ...state,
      profile: 'player',
    });
    const wrong = reduce(
      { ...state, profile: 'master' },
      { type: 'saveMount', mount: { ...draft, speed: 9 } },
    );
    expect(Object.keys(wrong.mounts)).toHaveLength(Object.keys(state.mounts).length);
  });
});

describe('taming a beast (answer 673 A)', () => {
  it('gives its mount when the fight against it is won', () => {
    const fought = reduce(
      { ...state, profile: 'master' },
      {
        type: 'startFight',
        map: 'map_road_wild_horse',
        characters: Object.keys(state.characters),
        monsters: [],
      },
    );
    const fight = fought.fight;
    if (!fight) {
      throw new Error('no fight');
    }
    const won: GameState = {
      ...fought,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each) =>
          each.side === 'foes' ? { ...each, wounds: 99 } : each,
        ),
      },
    };
    const after = withBeatenReveals(
      won,
      { ...won, fight: null },
      {
        type: 'endFight',
        pieces: [],
        rolls: [],
      },
    );
    expect(after.stable.owned.mount_valley_horse?.tier).toBe(1);
    expect(after.mountNews).toEqual({ mount: 'mount_valley_horse', from: null, to: 1 });
  });
});
