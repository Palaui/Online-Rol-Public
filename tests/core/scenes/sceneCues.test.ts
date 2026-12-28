import { describe, expect, it } from 'vitest';
import { promptsOf } from '../../../src/core/quests/prompts.ts';
import { withScenesAfterQuests } from '../../../src/core/scenes/sceneAfter.ts';
import { type Scene, sceneAt, sceneFits } from '../../../src/core/scenes/scenes.ts';
import type { Action } from '../../../src/core/state/actions.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);

const talk: Scene = {
  id: 'scene_test_talk',
  place: 'place_riudarenes',
  start: 'one',
  repeatable: false,
  vendors: [],
  cue: { kind: 'talk', map: 'map_riudarenes_market', person: 'person_mayor' },
  steps: [{ id: 'one', text: 'En Gener us explica la vall.', next: null }],
};

const opening: Scene = {
  id: 'scene_test_opening',
  place: 'place_riudarenes',
  start: 'one',
  repeatable: false,
  vendors: [],
  opening: true,
  steps: [{ id: 'one', text: 'Arribeu a Estanyol.', next: null }],
};

function campaign(mode: 'videogame' | 'role'): GameState {
  return play(
    { ...startedCampaign(), profile: 'master', playMode: mode },
    { type: 'saveScene', scene: talk },
  );
}

describe('scenes with a cue', () => {
  it('can share a place with its own scene and need a cue that exists', () => {
    const state = campaign('videogame');
    expect(sceneFits(state, talk)).toBe(true);
    expect(sceneAt(state, 'place_riudarenes')?.id).not.toBe(talk.id);
    const lost = {
      ...talk,
      cue: { kind: 'talk' as const, map: 'map_riudarenes_market', person: 'person_nobody' },
    };
    expect(sceneFits(state, lost)).toBe(false);
  });

  it('start the first time their cue is met: by itself in the videogame, as a card at a table', () => {
    const talked = (state: GameState): GameState => ({
      ...state,
      journey: { ...state.journey, talked: ['map_riudarenes_market/person_mayor'] },
    });
    const alone = campaign('videogame');
    const started = withScenesAfterQuests(alone, talked(alone));
    expect(started.sceneRun?.scene).toBe(talk.id);
    const done = play(started, { type: 'sceneNext' });
    expect(done.sceneRun).toBeNull();
    expect(play(done, { type: 'sceneNext' }).sceneRun).toBeNull();
    const table = campaign('role');
    const asked = withScenesAfterQuests(table, talked(table));
    expect(asked.sceneRun).toBeNull();
    expect(promptsOf(asked).some((prompt) => prompt.kind === 'scene')).toBe(true);
  });

  it('opens a campaign once the party is made', () => {
    const base = startedCampaign();
    const making = {
      ...base,
      profile: 'master' as const,
      playMode: 'videogame' as const,
      scenes: { ...base.scenes, [opening.id]: opening },
      characters: Object.fromEntries(
        Object.entries(base.characters).map(([id, character]) => [
          id,
          { ...character, creating: true },
        ]),
      ),
    };
    const waiting = withScenesAfterQuests(making, making);
    expect(waiting.sceneRun).toBeNull();
    const ready = withScenesAfterQuests(making, {
      ...making,
      characters: Object.fromEntries(
        Object.entries(making.characters).map(([id, character]) => [
          id,
          { ...character, creating: false },
        ]),
      ),
    });
    expect(ready.sceneRun?.scene).toBe(opening.id);
  });
});
