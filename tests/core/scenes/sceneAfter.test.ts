import { describe, expect, it } from 'vitest';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import { type Scene, sceneFits } from '../../../src/core/scenes/scenes.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const QUEST = 'quest_goat_meadow';
const END = 'decision_engolidor_end';

const council: Scene = {
  id: 'scene_council',
  place: 'place_old_bridge',
  start: 'gather',
  repeatable: false,
  vendors: [],
  after: QUEST,
  steps: [
    {
      id: 'gather',
      text: 'La plaça s’omple de gent.',
      next: 'plain',
      branches: [
        { decision: END, option: 'finish', next: 'dead' },
        { decision: END, option: 'spare', next: 'alive' },
      ],
    },
    { id: 'plain', text: 'Ningú no sap què ha passat.', next: null },
    { id: 'dead', text: 'L’Engolidor és mort.', next: null },
    { id: 'alive', text: 'L’Engolidor dorm.', next: null },
  ],
};

function withCouncil(mode: 'videogame' | 'role', chosen?: string): GameState {
  const base = { ...startedCampaign(), profile: 'master' as const };
  const decision = base.decisions[END];
  const decided =
    chosen && decision
      ? { ...base.decisions, [END]: { ...decision, status: 'closed' as const, chosen } }
      : base.decisions;
  const saved = play(
    { ...base, decisions: decided },
    { type: 'saveScene', scene: council },
    { type: 'acceptQuest', quest: QUEST },
    { type: 'placeParty', place: 'place_old_bridge' },
  );
  return { ...saved, playMode: mode };
}

const finish: Action = { type: 'completeQuest', quest: QUEST };

describe('scenes that follow a quest (answers 608 A and 612 A)', () => {
  it('fit only with a known quest and known decision answers', () => {
    const state = withCouncil('videogame');
    expect(sceneFits(state, council)).toBe(true);
    expect(sceneFits(state, { ...council, after: 'quest_nowhere' })).toBe(false);
    const wrong = council.steps.map((step) =>
      step.branches
        ? { ...step, branches: [{ decision: END, option: 'hug', next: 'dead' }] }
        : step,
    );
    expect(sceneFits(state, { ...council, steps: wrong })).toBe(false);
  });

  it('never start on arrival, only once the quest is handed in', () => {
    const state = withCouncil('videogame');
    const away = play(state, { type: 'placeParty', place: 'place_riudarenes' });
    expect(play(away, { type: 'placeParty', place: 'place_old_bridge' }).sceneRun).toBeNull();
    const done = play(state, finish);
    expect(done.sceneRun?.scene).toBe('scene_council');
    expect(isGameState(done)).toBe(true);
  });

  it('wait for the party to reach their place (bug: the council began at the mine)', () => {
    const away = play(withCouncil('videogame'), { type: 'placeParty', place: 'place_riudarenes' });
    const done = play(away, finish);
    expect(done.sceneRun).toBeNull();
    expect(play(done, { type: 'placeParty', place: 'place_old_bridge' }).sceneRun?.scene).toBe(
      'scene_council',
    );
    const role = play(
      withCouncil('role'),
      { type: 'placeParty', place: 'place_riudarenes' },
      finish,
    );
    expect(promptsOf(role).some((each) => each.kind === 'scene')).toBe(false);
    const there = play(role, { type: 'placeParty', place: 'place_old_bridge' });
    expect(promptsOf(there).find((each) => each.kind === 'scene')).toMatchObject({
      scene: 'scene_council',
    });
  });

  it('ask the master in role mode, and start when the master says yes', () => {
    const done = play(withCouncil('role'), finish);
    expect(done.sceneRun).toBeNull();
    const prompt = promptsOf(done).find((each) => each.kind === 'scene');
    expect(prompt).toMatchObject({ scene: 'scene_council' });
    const later = play(done, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: false });
    expect(later.sceneRun).toBeNull();
    expect(promptsOf(later).filter((each) => each.kind === 'scene')).toHaveLength(0);
    const now = play(done, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: true });
    expect(now.sceneRun?.step).toBe('gather');
  });

  it('wait for a running scene to end instead of being lost', () => {
    const busy = (mode: 'videogame' | 'role') => {
      const state = withCouncil(mode);
      return { ...state, sceneRun: { scene: 'scene_other', step: 'any' } } as GameState;
    };
    const waited = play(busy('videogame'), finish);
    expect(waited.sceneRun?.scene).toBe('scene_other');
    const freed = play(
      { ...waited, sceneRun: null },
      { type: 'placeParty', place: 'place_old_bridge' },
    );
    expect(freed.sceneRun?.scene).toBe('scene_council');
    const asked = play(busy('role'), finish);
    const prompt = promptsOf(asked).find((each) => each.kind === 'scene');
    const tried = play(asked, { type: 'answerPrompt', prompt: prompt?.id ?? '', accept: true });
    expect(promptsOf(tried).some((each) => each.kind === 'scene')).toBe(true);
  });

  it('take the way of what the group decided, or the plain one when nothing was', () => {
    const next = (state: GameState) => play(state, { type: 'sceneNext' }).sceneRun?.step;
    expect(next(play(withCouncil('videogame', 'finish'), finish))).toBe('dead');
    expect(next(play(withCouncil('videogame', 'spare'), finish))).toBe('alive');
    expect(next(play(withCouncil('videogame'), finish))).toBe('plain');
  });
});
