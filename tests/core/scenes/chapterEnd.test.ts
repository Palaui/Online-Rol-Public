import { describe, expect, it } from 'vitest';
import { isGameState } from '../../../src/core/save/saveChecks.ts';
import {
  chapterEnded,
  chaptersEnded,
  runningStep,
  type Scene,
  sceneFits,
} from '../../../src/core/scenes/scenes.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const closing: Scene = {
  id: 'scene_closing',
  place: 'place_old_bridge',
  start: 'talk',
  repeatable: false,
  vendors: [],
  steps: [
    { id: 'talk', text: 'El batlle parla.', next: 'end' },
    {
      id: 'end',
      text: 'La vall respira.',
      next: null,
      effects: [{ kind: 'chapter', chapter: 1 }],
    },
  ],
};

describe('the end of a chapter (answer 608 A)', () => {
  it('is a scene step that marks the chapter as ended, once', () => {
    const master = { ...startedCampaign(), profile: 'master' as const };
    expect(sceneFits(master, closing)).toBe(true);
    const zero = closing.steps.map((step) =>
      step.effects ? { ...step, effects: [{ kind: 'chapter' as const, chapter: 0 }] } : step,
    );
    expect(sceneFits(master, { ...closing, steps: zero })).toBe(false);
    const started = play(
      master,
      { type: 'saveScene', scene: closing },
      { type: 'startScene', scene: closing.id },
    );
    expect(chapterEnded(runningStep(started))).toBeNull();
    const ending = play(started, { type: 'sceneNext' });
    expect(chapterEnded(runningStep(ending))).toBe(1);
    expect(chaptersEnded(ending)).toEqual([1]);
    expect(isGameState(ending)).toBe(true);
    const again = play(
      play(ending, { type: 'sceneNext' }),
      { type: 'startScene', scene: closing.id },
      { type: 'sceneNext' },
    );
    expect(chaptersEnded(again)).toEqual([1]);
  });
});
