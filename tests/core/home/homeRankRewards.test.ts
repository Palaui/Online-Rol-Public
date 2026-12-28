import { describe, expect, it } from 'vitest';
import { nextUpgrade } from '../../../src/core/home/home.ts';
import { homeRewardRank, withRankRewards } from '../../../src/core/reputation/rankRewards.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const at = (state: GameState, guilds: number): GameState => ({
  ...state,
  reputation: { ...state.reputation, guilds },
});

describe('house rooms the guild gives (answer 587)', () => {
  it('gives the storage and the garden at F+, and the alchemy room at E', () => {
    const base = startedCampaign();
    const plus = withRankRewards(at(base, 0), at(base, 5));
    expect(plus.home.earned).toEqual(['storage:1', 'garden:1']);
    const e = withRankRewards(plus, at(plus, 10));
    expect(e.home.earned).toEqual(['storage:1', 'garden:1', 'alchemy:1']);
    expect(nextUpgrade(e, 'alchemy')?.earned).toBe(true);
  });

  it('gives them all at once when the party jumps ranks', () => {
    const base = startedCampaign();
    const jumped = withRankRewards(at(base, 0), at(base, 12));
    expect(jumped.home.earned).toHaveLength(3);
  });

  it('gives nothing for a room already built', () => {
    const base = startedCampaign();
    const built = { ...base, home: { ...base.home, levels: { storage: 1 } } };
    const plus = withRankRewards(at(built, 0), at(built, 5));
    expect(plus.home.earned).toEqual(['garden:1']);
  });

  it('only for level 1, the rest are still bought', () => {
    expect(homeRewardRank('garden', 1)).toBe(1);
    expect(homeRewardRank('alchemy', 1)).toBe(2);
    expect(homeRewardRank('garden', 2)).toBeNull();
    expect(homeRewardRank('forge', 1)).toBeNull();
  });
});
