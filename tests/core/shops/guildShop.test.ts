import { describe, expect, it } from 'vitest';
import { withReputationShift } from '../../../src/core/reputation/reputation.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { tradeFor } from '../../../src/core/state/shops.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const HALL = 'map_riudarenes_market';

function inTheHall(): { state: GameState; character: string } {
  const started = reduce(
    { ...startedCampaign(), profile: 'master' },
    {
      type: 'startFight',
      map: HALL,
      characters: Object.keys(startedCampaign().characters),
      monsters: [],
      exploring: true,
    },
  );
  const fight = started.fight;
  const first = fight?.fighters[0];
  if (!fight || !first || first.source.kind !== 'character') {
    throw new Error('no exploration');
  }
  const character = first.source.id;
  const being = started.characters[character];
  const rich = being
    ? {
        ...being,
        bank: being.bank.map((_, slot) =>
          slot === 0 ? { kind: 'gem' as const, gem: 'gem_money_gold' } : null,
        ),
      }
    : being;
  return {
    character,
    state: {
      ...started,
      profile: 'player',
      characters: rich ? { ...started.characters, [character]: rich } : started.characters,
      fight: {
        ...fight,
        fighters: fight.fighters.map((each, index) =>
          index === 0 ? { ...each, tile: { x: 44, y: 8 } } : each,
        ),
      },
    },
  };
}

describe('the guild shop (answer 490)', () => {
  it('sells the goods of a rank only once the party has reached it', () => {
    const { state, character } = inTheHall();
    const hall = state.maps[HALL];
    const vendor = hall?.vendors.find((each) => each.name === 'Mestra dels gremis');
    if (!vendor) {
      throw new Error('no guild master');
    }
    const tabard = vendor.stock.findIndex((item) => item.rank === undefined);
    const ranked = vendor.stock.findIndex((item) => item.rank === 1);
    const buy = (now: GameState, item: number) =>
      tradeFor(now, { type: 'buyFromVendor', character, vendor: vendor.id, item });
    expect(buy(state, tabard)).not.toHaveProperty('problem');
    expect(buy(state, ranked)).toEqual({ problem: 'rank' });
    const climbed = withReputationShift(state, { guilds: 5 });
    expect(buy(climbed, ranked)).not.toHaveProperty('problem');
  });
});

describe('the Casa dels gremis (Marc: «hauria de ser com la taberna, obert en el mapa»)', () => {
  it('stands open in the market, with the guild master, the guild folk and a board inside', () => {
    const market = startedCampaign().maps[HALL];
    const inside = (tile: { x: number; y: number }) => tile.x >= 37 && tile.x <= 45;
    expect(
      market?.vendors.some((each) => each.name === 'Mestra dels gremis' && inside(each.tile)),
    ).toBe(true);
    expect(
      market?.people.filter((each) => each.id.startsWith('person_guild_')).length,
    ).toBeGreaterThanOrEqual(5);
    expect(market?.people.filter((each) => each.trade === 'board').length).toBe(2);
    expect(startedCampaign().maps.map_guild_hall).toBeUndefined();
  });
});
