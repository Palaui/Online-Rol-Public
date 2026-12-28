import { describe, expect, it } from 'vitest';
import { stepDone } from '../../src/core/quests/steps.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { startedCampaign } from './startingParty.ts';

describe('the goats of the meadow (answer 739 A)', () => {
  it('are driven off only when the whole meadow is won, not after the first goat', () => {
    const state: GameState = reduce(
      { ...startedCampaign(), profile: 'master' },
      { type: 'acceptQuest', quest: 'quest_goat_meadow' },
    );
    const quest = state.quests.quest_goat_meadow;
    const step = quest?.steps.find((each) => each.id === 'goats');
    if (!quest || !step) {
      throw new Error('no goat quest');
    }
    const oneGoat = {
      ...state,
      progress: {
        ...state.progress,
        beaten: [...(state.progress.beaten ?? []), 'monster_wild_goat'],
      },
    };
    expect(stepDone(oneGoat, quest, step)).toBe(false);
    const won = { ...state, progress: { ...state.progress, wonMaps: ['map_goat_meadow'] } };
    expect(stepDone(won, quest, step)).toBe(true);
    expect(quest.description).not.toMatch(/Tres cabres/);
  });
});
