import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { guildRankName } from '../../src/core/reputation/reputation.ts';

const state = sampleCampaign();
const missions = Object.values(state.quests).filter((quest) => quest.guild !== undefined);

function bossOf(questId: string): string | undefined {
  const quest = state.quests[questId];
  const step = quest?.steps.find((each) => each.check?.kind === 'beaten');
  return step?.check?.kind === 'beaten' ? step.check.template : undefined;
}

describe('the guild missions (Content 2.0)', () => {
  it('hang on the board of Estanyol, three for each rank so far', () => {
    expect(missions.length).toBeGreaterThan(0);
    for (const quest of missions) {
      expect(quest.giver).toEqual({ map: 'map_riudarenes_market', person: 'person_guild_board' });
      expect(quest.main).toBeUndefined();
      expect(quest.thanks).toBeTruthy();
    }
    const ranks = missions.map((quest) => guildRankName(quest.guild ?? 0));
    for (const rank of new Set(ranks)) {
      expect(ranks.filter((each) => each === rank).length).toBeLessThanOrEqual(3);
    }
  });

  it('end each in a boss that waits on a map and always drops its own skill', () => {
    for (const quest of missions) {
      const template = bossOf(quest.id) ?? '';
      const boss = state.monsters[template];
      expect(boss?.boss, quest.id).toBeDefined();
      const placed = Object.values(state.maps).some((map) =>
        map.foes.some((foe) => foe.template === template),
      );
      expect(placed, quest.id).toBe(true);
      const sure = boss?.loot.find((row) => row.from === 1 && row.to === 20);
      const reward = sure?.rewards[0];
      expect(reward?.kind, quest.id).toBe('gem');
      const gem = reward?.kind === 'gem' ? state.gems[reward.gem] : undefined;
      expect(gem?.type, quest.id).toBe('skill');
      expect(gem?.rarity ?? 0, quest.id).toBeGreaterThanOrEqual(1);
    }
  });

  it('leave a note where the boss waits that tells how it fights', () => {
    for (const quest of missions) {
      const template = bossOf(quest.id) ?? '';
      const map = Object.values(state.maps).find((each) =>
        each.foes.some((foe) => foe.template === template),
      );
      expect(
        map?.secrets.some((secret) => secret.kind === 'mark'),
        quest.id,
      ).toBe(true);
    }
  });
});
