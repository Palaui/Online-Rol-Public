import { describe, expect, it } from 'vitest';
import { voters } from '../../../src/core/decisions/decisions.ts';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { FIRST_QUEST, lessonDue } from '../../../src/core/tutorial/lessons.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const take: Action = { type: 'acceptQuest', quest: FIRST_QUEST };

function inMode(mode: 'videogame' | 'role'): GameState {
  return { ...startedCampaign(), profile: 'master', playMode: mode };
}

describe('Quim teaches the first quest (answer 618 A)', () => {
  it('turns on by itself in the videogame when the first quest is taken', () => {
    const state = play(inMode('videogame'), take);
    expect(state.tutorial?.on).toBe(true);
    expect(lessonDue(state, null)).toBe('travel');
    expect(isGameState(state)).toBe(true);
  });

  it('asks the master in role mode, and stays quiet if the master says no', () => {
    const asked = play(inMode('role'), take);
    expect(asked.tutorial).toBeUndefined();
    const prompt = promptsOf(asked).find((each) => each.kind === 'tutorial');
    expect(prompt).toBeDefined();
    const yes = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: true });
    expect(lessonDue(yes, null)).toBe('travel');
    const no = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: false });
    expect(no.tutorial?.on).toBe(false);
    expect(lessonDue(no, null)).toBeNull();
  });

  it('keeps a lesson for the players when the master closes theirs in role mode (playtest)', () => {
    const asked = play(inMode('role'), take);
    const prompt = promptsOf(asked).find((each) => each.kind === 'tutorial');
    const on = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: true });
    const closed = play(on, { type: 'lessonSeen', lesson: 'travel' });
    expect(lessonDue(closed, null)).toBeNull();
    for (const character of voters(on)) {
      expect(lessonDue(closed, character)).toBe('travel');
    }
  });

  it('closes a lesson for every character at once in the videogame', () => {
    const solo = { ...play(inMode('videogame'), take), profile: 'player' as const };
    const closed = play(solo, { type: 'lessonSeen', lesson: 'travel' });
    for (const character of voters(solo)) {
      expect(lessonDue(closed, character)).toBeNull();
    }
  });

  it('keeps a lesson for each player until they have read it, and moves on with the quest', () => {
    const state = play(inMode('videogame'), take);
    const [first, ...rest] = voters(state);
    const one = play(state, { type: 'lessonSeen', lesson: 'travel', character: first ?? '' });
    expect(lessonDue(one, first ?? '')).toBeNull();
    expect(lessonDue(one, rest[0] ?? '')).toBe('travel');
    const all = play(
      one,
      ...rest.map((character): Action => ({ type: 'lessonSeen', lesson: 'travel', character })),
    );
    expect(lessonDue(all, null)).toBeNull();
    const exploring = play(all, {
      type: 'startFight',
      map: 'map_goat_meadow',
      characters: voters(all),
      monsters: [],
      exploring: true,
    });
    expect(lessonDue(exploring, null)).toBe('explore');
    const beaten = {
      ...all,
      progress: { ...all.progress, beaten: [...all.progress.beaten, 'monster_wild_goat'] },
    };
    expect(lessonDue(beaten, null)).toBe('handin');
  });
});
