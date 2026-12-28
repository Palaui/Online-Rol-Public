import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import {
  guildGain,
  guildRankFloor,
  guildRankName,
  guildRankOf,
  partyGuildRank,
  withReputationShift,
} from '../../../src/core/reputation/reputation.ts';
import { restoreState, serializeState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const master = (): GameState => ({ ...sampleCampaign(), profile: 'master' });

describe('reputation with the guilds (Mechanics 4.11)', () => {
  it('names every five points with a rank, from F to U++', () => {
    expect(
      [-20, 0, 4, 5, 10, 15, 17, 50, 55, 60, 70, 85, 89, 90, 95, 99, 100].map((points) =>
        guildRankName(guildRankOf(points)),
      ),
    ).toEqual([
      'F',
      'F',
      'F',
      'F+',
      'E',
      'E+',
      'E+',
      'A',
      'A+',
      'S',
      'SS',
      'SSS+',
      'SSS+',
      'U',
      'U+',
      'U+',
      'U++',
    ]);
    expect([0, 1, 3, 18, 19, 20].map(guildRankFloor)).toEqual([0, 5, 15, 90, 95, 100]);
  });

  it('gives 3 points for a mission of the party rank, 2 for one rank below and 1 for lower', () => {
    const ePlus = guildRankOf(17);
    expect(guildGain(ePlus, ePlus)).toBe(3);
    expect(guildGain(ePlus, guildRankOf(10))).toBe(2);
    expect(guildGain(ePlus, guildRankOf(5))).toBe(1);
    expect(guildGain(ePlus, 0)).toBe(1);
    expect(guildGain(0, 2)).toBe(3);
  });

  it('starts at F, unknown, and writes the rank in the log once it moves', () => {
    const state = master();
    expect(state.reputation.guilds).toBeUndefined();
    expect(partyGuildRank(state)).toBe(0);
    const met = reduce(state, { type: 'shiftReputation', faction: 'guilds', amount: 5 });
    expect(met.log.at(-2)).toMatchObject({
      kind: 'faction_met',
      params: { faction: 'guilds', standing: 'F+', points: 5 },
    });
    const more = reduce(met, { type: 'shiftReputation', faction: 'guilds', amount: 10 });
    expect(more.log.at(-2)).toMatchObject({
      kind: 'reputation',
      params: { faction: 'guilds', standing: 'E+', points: 15, amount: '+10' },
    });
    expect(
      restoreState(serializeState(withReputationShift(state, { guilds: 8 })))?.reputation,
    ).toEqual({ guilds: 8 });
  });

  it('writes a rank-up in the log when the party climbs a rank, and lists the missions it opens', async () => {
    const { guildUnlocks } = await import('../../../src/core/reputation/guildUnlocks.ts');
    const state = master();
    const three = reduce(state, { type: 'shiftReputation', faction: 'guilds', amount: 3 });
    expect(three.log.some((entry) => entry.kind === 'guild_rank_up')).toBe(false);
    const five = reduce(three, { type: 'shiftReputation', faction: 'guilds', amount: 2 });
    expect(five.log.at(-1)).toMatchObject({ kind: 'guild_rank_up', params: { rank: 'F+' } });
    expect(guildUnlocks(five, 1).quests.every((quest) => quest.guild === 1)).toBe(true);
    expect(guildUnlocks(five, 1).quests.length).toBeGreaterThan(0);
    expect(guildUnlocks(five, 1).goods.every((item) => item.rank === 1)).toBe(true);
    expect(guildUnlocks(five, 1).goods.length).toBeGreaterThan(0);
  });
});
