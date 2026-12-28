import { describe, expect, it } from 'vitest';
import { SAMPLE_CHARACTER } from '../../../src/content/sampleCampaign.ts';
import {
  familyWeapons,
  rankRewardKey,
  withRankRewards,
} from '../../../src/core/reputation/rankRewards.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const at = (state: GameState, guilds: number): GameState => ({
  ...state,
  reputation: { ...state.reputation, guilds },
});

describe('a family weapon for reaching F+ with the guilds (answer 531 B)', () => {
  it('lets every character choose one blue family weapon, once', () => {
    const base = startedCampaign();
    const reached = withRankRewards(at(base, 0), at(base, 5));
    const key = rankRewardKey(1);
    for (const character of Object.keys(base.characters)) {
      const reward = reached.rewards[character]?.find((each) => each.quest === key);
      expect(reward?.choices).toEqual([familyWeapons(base)]);
    }
    expect(familyWeapons(base)).toHaveLength(12);
    const higher = at(reached, 9);
    expect(withRankRewards(at(reached, 0), higher)).toBe(higher);
  });

  it('gives nothing below F+', () => {
    const base = startedCampaign();
    const below = at(base, 4);
    expect(withRankRewards(at(base, 0), below)).toBe(below);
  });

  it('is claimed like any reward, the chosen weapon going to the bank', () => {
    const base = startedCampaign();
    const reached = { ...withRankRewards(at(base, 0), at(base, 5)), profile: 'master' as const };
    const claimed = reduce(reached, {
      type: 'claimReward',
      character: SAMPLE_CHARACTER,
      quest: rankRewardKey(1),
      picks: [0],
      merges: [],
    });
    const chosen = familyWeapons(base)[0];
    const owned = claimed.characters[SAMPLE_CHARACTER];
    expect(chosen && [...(owned?.bank ?? []), ...(owned?.weapons ?? [])]).toContainEqual(chosen);
    expect(
      claimed.rewards[SAMPLE_CHARACTER]?.some((each) => each.quest === rankRewardKey(1)) ?? false,
    ).toBe(false);
  });

  it('then sells them, dear, at the guild from rank E', () => {
    const base = startedCampaign();
    const mistress = base.maps.map_riudarenes_market?.vendors.find(
      (each) => each.name === 'Mestra dels gremis',
    );
    const family = (mistress?.stock ?? []).filter(
      (item) =>
        item.piece.kind === 'weapon' &&
        familyWeapons(base).some(
          (each) =>
            each.kind === 'weapon' &&
            item.piece.kind === 'weapon' &&
            each.weapon === item.piece.weapon,
        ),
    );
    expect(family).toHaveLength(12);
    expect(family.every((item) => item.rank === 2 && item.price === 90)).toBe(true);
  });
});

describe('another family weapon for reaching E with the guilds (answer 663)', () => {
  it('offers each character the blue family weapons they do not hold yet', () => {
    const base = startedCampaign();
    const [owned] = familyWeapons(base);
    const hero = base.characters[SAMPLE_CHARACTER];
    if (!owned || !hero) {
      throw new Error('no family weapon');
    }
    const holding = {
      ...base,
      characters: {
        ...base.characters,
        [SAMPLE_CHARACTER]: { ...hero, bank: [owned, ...hero.bank.slice(1)] },
      },
      progress: { ...base.progress, rankRewards: [1] },
    };
    const reached = withRankRewards(at(holding, 9), at(holding, 10));
    const reward = reached.rewards[SAMPLE_CHARACTER]?.find(
      (each) => each.quest === rankRewardKey(2),
    );
    expect(reward?.choices[0]).toHaveLength(11);
    expect(reward?.choices[0]).not.toContainEqual(owned);
    expect(reached.progress.rankRewards).toEqual([1, 2]);
  });

  it('gives both picks when one mission climbs past F+ and E at once', () => {
    const base = startedCampaign();
    const reached = withRankRewards(at(base, 4), at(base, 11));
    const keys = reached.rewards[SAMPLE_CHARACTER]?.map((each) => each.quest);
    expect(keys).toEqual(expect.arrayContaining([rankRewardKey(1), rankRewardKey(2)]));
  });
});

describe('a purple family weapon for reaching E+ with the guilds (answer 663)', () => {
  it('lets every character choose one purple family weapon of any family', () => {
    const base = startedCampaign();
    const reached = withRankRewards(at(base, 14), at(base, 15));
    const reward = reached.rewards[SAMPLE_CHARACTER]?.find(
      (each) => each.quest === rankRewardKey(3),
    );
    expect(familyWeapons(base, 3)).toHaveLength(12);
    expect(reward?.choices).toEqual([familyWeapons(base, 3)]);
  });
});
