import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { dustOf, isTierOne } from '../../../src/core/gems/tiers.ts';
import { GEM_PRICE, itemPrice, pieceValue, WEAPON_PRICE } from '../../../src/core/shops/shops.ts';

const state = sampleCampaign();

describe('prices follow the coins (answers 466 A to 469 A)', () => {
  it('make a gem worth one and a half coins and a weapon twice the gem', () => {
    expect([0, 1, 2, 3].map((rarity) => itemPrice(GEM_PRICE, rarity, 0))).toEqual([2, 3, 6, 18]);
    expect([0, 1, 2, 3].map((rarity) => itemPrice(WEAPON_PRICE, rarity, 0))).toEqual([
      3, 6, 12, 36,
    ]);
  });

  it('rank coins below gems and gems below weapons of the same colour', () => {
    for (const rarity of [0, 1, 2, 3]) {
      const coin = Object.values(state.gems).find(
        (gem) => gem.type === 'money' && gem.rarity === rarity,
      );
      expect(coin ? pieceValue(state, { kind: 'gem', gem: coin.id }) : 0).toBeLessThan(
        itemPrice(GEM_PRICE, rarity, 0),
      );
      expect(itemPrice(GEM_PRICE, rarity, 0)).toBeLessThan(itemPrice(WEAPON_PRICE, rarity, 0));
    }
  });

  it('add half as much again for every tier, rounding up', () => {
    expect(itemPrice(GEM_PRICE, 1, 1)).toBe(5);
    expect(itemPrice(GEM_PRICE, 1, 2)).toBe(7);
    expect(itemPrice(WEAPON_PRICE, 1, 1)).toBe(9);
    const tierOne = Object.values(state.gems).find((gem) => isTierOne(state, 'gem', gem.id));
    if (!tierOne) {
      throw new Error('no tier 1 gem');
    }
    expect(pieceValue(state, { kind: 'gem', gem: tierOne.id })).toBe(
      itemPrice(GEM_PRICE, tierOne.rarity, 1),
    );
  });

  it('make dust worth the coin of its colour', () => {
    for (const rarity of [0, 1, 2, 3]) {
      const dust = dustOf(state, rarity);
      const coin = Object.values(state.gems).find(
        (gem) => gem.type === 'money' && gem.rarity === rarity,
      );
      if (dust && coin) {
        expect(pieceValue(state, { kind: 'gem', gem: dust })).toBe(
          pieceValue(state, { kind: 'gem', gem: coin.id }),
        );
      }
    }
  });

  it('never sells a gem or weapon in a shop below its value', () => {
    const vendors = [
      ...Object.values(state.maps).flatMap((map) => map.vendors),
      ...Object.values(state.scenes).flatMap((scene) => scene.vendors),
    ];
    for (const vendor of vendors) {
      for (const item of vendor.stock) {
        if (item.piece.kind === 'gem' || item.piece.kind === 'weapon') {
          expect(item.price, `${vendor.name}`).toBeGreaterThanOrEqual(
            pieceValue(state, item.piece),
          );
        }
      }
    }
  });
});
