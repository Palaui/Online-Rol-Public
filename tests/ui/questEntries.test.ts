import { describe, expect, it } from 'vitest';
import type { Quest } from '../../src/core/quests/quests.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { giverLine, nextStepText, readyBanner, visibleQuests } from '../../src/ui/questEntries.ts';
import { startedCampaign } from '../content/startingParty.ts';

describe('quest log (Screens 8.8)', () => {
  it('lists the main quests first, in their order, then the side ones', () => {
    const ids = visibleQuests(startedCampaign()).map((quest) => quest.id);
    expect(ids.slice(0, 7)).toEqual([
      'quest_goat_meadow',
      'quest_old_bridge',
      'quest_black_spring',
      'quest_lost_miner',
      'quest_letter',
      'quest_old_mine',
      'quest_weavers_door',
    ]);
    expect(ids.filter((id) => !id.startsWith('quest_guild_'))).toHaveLength(11);
  });

  it('names the first step still to do', () => {
    const state = startedCampaign();
    const letter = state.quests.quest_letter as Quest;
    expect(nextStepText(state, letter)).toBe('Arribar a l’Ermita de Santa Bruma');
    const ticked: GameState = {
      ...state,
      questSteps: { quest_letter: [letter.steps[0]?.id ?? ''] },
    };
    expect(nextStepText(ticked, letter)).toBe('Donar la carta a Fra Simó');
  });

  it('names no giver for a quest nobody gave (chapter 1 playtest: an empty «Ho encarrega:»)', () => {
    const state = startedCampaign();
    const door = state.quests.quest_weavers_door as Quest;
    const letter = state.quests.quest_letter as Quest;
    expect(giverLine(state, door)).toBeNull();
    expect(readyBanner(state, door)).toBe('⭐ Tots els passos fets!');
    expect(giverLine(state, letter)).toMatch(/^Encàrrec de .+/);
  });
});
