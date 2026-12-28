import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import { guideNeeded, stepDone } from '../../../src/core/master/firstSession.ts';
import { withTableRecommendations } from '../../../src/core/master/recommendations.ts';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const PARTY = ['character_nil', 'character_lluc', 'character_greta', 'character_berta'];

function table(mark: 'waiting' | 'creating' | 'inside'): GameState {
  const base = sampleCampaign();
  const characters = Object.fromEntries(
    Object.entries(base.characters).map(([id, character]) => {
      const { creating: _, ...built } = character;
      const extra =
        mark === 'waiting'
          ? { waiting: true as const }
          : mark === 'creating'
            ? { creating: true as const }
            : {};
      return [id, { ...built, player: id, ...extra }];
    }),
  );
  return { ...base, characters, profile: 'master', playMode: 'role' };
}

describe('the master’s first session guide (answer 619 A)', () => {
  it('ticks its steps as the table gets ready, only until the first quest is done', () => {
    const waiting = table('waiting');
    expect(guideNeeded(waiting)).toBe(true);
    expect(stepDone(waiting, 'players')).toBe(true);
    expect(stepDone(waiting, 'built')).toBe(true);
    expect(stepDone(waiting, 'inside')).toBe(false);
    expect(stepDone(table('creating'), 'built')).toBe(false);
    expect(guideNeeded({ ...waiting, playMode: 'videogame' })).toBe(false);
    expect(
      guideNeeded({ ...waiting, questLog: { ...waiting.questLog, quest_goat_meadow: 'done' } }),
    ).toBe(false);
  });

  it('recommends letting them in once someone waits, as a master card', () => {
    const asked = withTableRecommendations(table('creating'), table('waiting'));
    const admit = promptsOf(asked).find((each) => each.id === 'table:admit');
    expect(admit).toBeDefined();
    const inside = play(asked, { type: 'admitEveryone' });
    expect(stepDone(inside, 'inside')).toBe(true);
    expect(promptsOf(inside).some((each) => each.id === 'table:admit')).toBe(false);
  });

  it('then recommends the first quest, and gives it on yes', () => {
    const lastIn = play(
      table('waiting'),
      ...PARTY.map((character): Action => ({ type: 'admitCharacter', character })),
    );
    const give = promptsOf(lastIn).find((each) => each.id === 'guide:quest');
    expect(give).toBeDefined();
    const given = play(lastIn, { type: 'answerPrompt', prompt: give?.id ?? '', accept: true });
    expect(given.questLog.quest_goat_meadow).toBe('active');
    expect(stepDone(given, 'quest')).toBe(true);
    expect(isGameState(given)).toBe(true);
  });
});
