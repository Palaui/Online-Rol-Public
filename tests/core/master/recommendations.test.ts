import { describe, expect, it } from 'vitest';
import { voters } from '../../../src/core/decisions/decisions.ts';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const ids = (state: GameState) => promptsOf(state).map((each) => each.id);
const role = (): GameState => ({ ...startedCampaign(), profile: 'master', playMode: 'role' });
const DECISION = 'decision_ferran_deal';

describe('master recommendations where the videogame acts alone (answer 635 A)', () => {
  it('recommends closing a decision once everyone voted, and drops it once closed', () => {
    const open = play(role(), { type: 'openDecision', decision: DECISION });
    const voted = play(
      open,
      ...voters(open).map(
        (character): Action => ({
          type: 'voteDecision',
          decision: DECISION,
          character,
          option: 'deal',
        }),
      ),
    );
    expect(ids(voted)).toContain(`table:decision:${DECISION}`);
    const closed = play(voted, { type: 'closeDecision', decision: DECISION, option: 'deal' });
    expect(ids(closed)).not.toContain(`table:decision:${DECISION}`);
  });

  it('recommends completing a quest with every step done, and stays quiet after Ara no', () => {
    const taken = play(role(), { type: 'acceptQuest', quest: 'quest_goat_meadow' });
    const ready = play(
      taken,
      { type: 'tickQuestStep', quest: 'quest_goat_meadow', step: 'goats', done: true },
      { type: 'tickQuestStep', quest: 'quest_goat_meadow', step: 'tomas', done: true },
    );
    const id = 'table:quest:quest_goat_meadow';
    expect(ids(ready)).toContain(id);
    const later = play(ready, { type: 'answerPrompt', prompt: id, accept: false });
    expect(
      ids(
        play(later, {
          type: 'roll',
          roll: {
            who: 'x',
            at: 0,
            reason: '',
            spec: { count: 1, sides: 20, modifier: 0 },
            faces: [3],
          },
        }),
      ),
    ).not.toContain(id);
  });

  it('never shows them in the videogame, which does it by itself', () => {
    const game: GameState = { ...role(), playMode: 'videogame' };
    const open = play(game, { type: 'openDecision', decision: DECISION });
    expect(ids(open).some((id) => id.startsWith('table:'))).toBe(false);
  });
});
