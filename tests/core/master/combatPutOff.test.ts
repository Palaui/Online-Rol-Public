import { describe, expect, it } from 'vitest';
import { combatPutOff } from '../../../src/core/master/recommendations.ts';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { arena } from '../fight/arena.ts';
import { HERO } from '../state/testCampaign.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

describe('a combat the master put off (answer 688 A)', () => {
  it('keeps a way to begin it once «Ara no» was answered', () => {
    const seen = play(
      { ...arena(), playMode: 'role' },
      {
        type: 'startFight',
        map: 'field',
        characters: [HERO],
        monsters: [{ template: 'wolf', count: 1 }],
        exploring: true,
      },
      { type: 'moveFighter', fighter: 'fighter_1', to: { x: 2, y: 2 }, free: true },
      { type: 'moveFighter', fighter: 'fighter_2', to: { x: 3, y: 2 }, free: true },
    );
    const card = promptsOf(seen).find((each) => each.kind === 'table');
    expect(card).toMatchObject({ step: 'combat' });
    expect(combatPutOff(seen)).toBe(false);
    const later = play(seen, { type: 'answerPrompt', prompt: card?.id ?? '', accept: false });
    expect(combatPutOff(later)).toBe(true);
    const begun = play(later, { type: 'beginCombat' });
    expect(begun.fight?.exploring).toBe(false);
    expect(combatPutOff(begun)).toBe(false);
  });
});
