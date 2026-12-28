import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { questFits } from '../../../src/core/quests/quests.ts';
import { stepDone } from '../../../src/core/quests/steps.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';

const beating = (state: GameState, ...beaten: string[]): GameState => ({
  ...state,
  progress: { ...state.progress, beaten: [...state.progress.beaten, ...beaten] },
});

describe('a quest step with another way to be done', () => {
  const state = sampleCampaign();
  const quest = state.quests.quest_old_mine;
  const step = quest?.steps.find((each) => each.id === 'engolidor');
  if (!quest || !step) {
    throw new Error('no Mina Vella');
  }

  it('lets the Mina Vella end on the Rupturistes’ way, beating the Order’s captain instead', () => {
    expect(questFits(state, quest)).toBe(true);
    expect(stepDone(state, quest, step)).toBe(false);
    expect(stepDone(beating(state, 'monster_engolidor'), quest, step)).toBe(true);
    expect(stepDone(beating(state, 'monster_order_captain'), quest, step)).toBe(true);
    expect(isGameState(state)).toBe(true);
  });

  it('needs a first check before another way', () => {
    const { check: _, ...alone } = step;
    expect(questFits(state, { ...quest, steps: [alone] })).toBe(false);
  });
});
