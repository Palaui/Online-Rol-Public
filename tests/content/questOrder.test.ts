import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import type { Quest } from '../../src/core/quests/quests.ts';

const quests = sampleCampaign().quests;

function needs(quest: Quest, seen = new Set<string>()): Set<string> {
  for (const id of quest.requires ?? []) {
    const required = quests[id];
    if (required && !seen.has(id)) {
      seen.add(id);
      needs(required, seen);
    }
  }
  return seen;
}

describe('main quest order', () => {
  it('waits for every main quest of a lower order in its chapter', () => {
    const main = Object.values(quests).filter((quest) => quest.main);
    for (const quest of main) {
      const before = main.filter(
        (other) =>
          other.main?.chapter === quest.main?.chapter &&
          (other.main?.order ?? 0) < (quest.main?.order ?? 0),
      );
      expect([...needs(quest)].sort(), quest.id).toEqual(
        expect.arrayContaining(before.map((other) => other.id)),
      );
    }
  });
});
