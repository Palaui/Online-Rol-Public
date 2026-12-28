import { describe, expect, it } from 'vitest';
import { autoDelay, mayGoAlone, readingMilliseconds } from '../../../src/core/scenes/sceneAuto.ts';
import { runningStep } from '../../../src/core/scenes/scenes.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

function playing(scene: string): GameState {
  return reduce(
    { ...startedCampaign(), profile: 'master', sceneRun: null },
    { type: 'startScene', scene },
  );
}

describe('the automatic mode of scenes (answer 926 A)', () => {
  it('waits for the beats and the text, then leaves time to read', () => {
    const state = playing('scene_estanyol_arrival');
    const step = runningStep(state);
    const delay = autoDelay(state);
    if (!step || delay === null) {
      throw new Error('no step');
    }
    expect(delay).toBeGreaterThan(readingMilliseconds(step.text));
    expect(autoDelay(state, true)).toBeLessThan(delay);
  });

  it('stops at answers', () => {
    const fold = reduce(
      { ...startedCampaign(), profile: 'master', sceneRun: null },
      { type: 'startScene', scene: 'scene_shepherd_fold' },
    );
    const asked = reduce(fold, { type: 'sceneNext' });
    expect(runningStep(asked)?.options).toBeDefined();
    expect(autoDelay(asked)).toBeNull();
  });

  it('is for the master, or anyone in the videogame', () => {
    const state = startedCampaign();
    expect(mayGoAlone({ ...state, profile: 'master' })).toBe(true);
    expect(mayGoAlone({ ...state, profile: 'player', playMode: 'role' })).toBe(false);
    expect(mayGoAlone({ ...state, profile: 'player', playMode: 'videogame' })).toBe(true);
  });
});
