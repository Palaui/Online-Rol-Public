import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER, sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { tradeFor } from '../../../src/core/state/shops.ts';

const MARKET = 'map_riudarenes_market';
const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

function atTheMerchant(): { state: GameState; item: number } {
  const base = { ...sampleCampaign(), profile: 'master' as const };
  const aina = base.characters[SAMPLE_CHARACTER];
  const merchant = base.maps[MARKET]?.vendors.find((vendor) => vendor.id === 'vendor_2');
  if (!aina || !merchant) {
    throw new Error('missing');
  }
  const item = merchant.stock.findIndex(
    (stocked) => stocked.piece.kind === 'look' && stocked.piece.look === 'look_silver',
  );
  const bank = aina.bank.map((_, slot) =>
    slot === 0 ? { kind: 'gem' as const, gem: 'gem_money_gold' } : null,
  );
  const state = play(
    { ...base, characters: { ...base.characters, [SAMPLE_CHARACTER]: { ...aina, bank } } },
    {
      type: 'startFight',
      map: MARKET,
      characters: [SAMPLE_CHARACTER],
      monsters: [],
      exploring: true,
    },
    { type: 'moveFighter', fighter: 'fighter_1', to: { x: 9, y: 4 }, free: true },
  );
  return { state, item };
}

describe('looks for sale (Content 4)', () => {
  it('are bought with coins and kept by the buyer, not in the bank', () => {
    const { state, item } = atTheMerchant();
    const buy: Action = {
      type: 'buyFromVendor',
      character: SAMPLE_CHARACTER,
      vendor: 'vendor_2',
      item,
    };
    const bought = play(state, buy);
    const aina = bought.characters[SAMPLE_CHARACTER];
    expect(aina?.owned).toEqual(['look_silver']);
    expect(
      aina?.bank.some((piece) => piece?.kind === 'gem' && piece.gem === 'gem_money_gold'),
    ).toBe(false);
    expect(tradeFor(bought, buy)).toEqual({ problem: 'already_owned' });
  });

  it('are sold in more than one market, each with its own', () => {
    const state = sampleCampaign();
    const sellers = Object.values(state.maps).filter((map) =>
      map.vendors.some((vendor) => vendor.stock.some((stocked) => stocked.piece.kind === 'look')),
    );
    expect(sellers.length).toBeGreaterThanOrEqual(3);
  });

  it('never sells a look that is a reward, even if a vendor still stocks it', () => {
    const { state, item } = atTheMerchant();
    const silver = state.looks.look_silver;
    if (!silver) {
      throw new Error('missing look');
    }
    const rewarded = {
      ...state,
      looks: {
        ...state.looks,
        look_silver: { ...silver, reward: { kind: 'place' as const, id: 'place_riudarenes' } },
      },
    };
    expect(
      tradeFor(rewarded, {
        type: 'buyFromVendor',
        character: SAMPLE_CHARACTER,
        vendor: 'vendor_2',
        item,
      }),
    ).toEqual({ problem: 'not_for_sale' });
  });
});
