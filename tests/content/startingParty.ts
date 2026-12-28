import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { ARM, FEET, HAND, HEART, SKIN, STRING } from '../../src/content/startGems.ts';
import { promptsOf } from '../../src/core/quests/prompts.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';

export const STARTING_CHOICES: Readonly<
  Record<string, { readonly passives: readonly string[]; readonly weapon: number }>
> = {
  character_nil: { passives: [HEART, HEART, SKIN, SKIN, ARM, HAND], weapon: 0 },
  character_lluc: { passives: [HEART, FEET, HAND, HAND, STRING, STRING], weapon: 1 },
  character_greta: { passives: [HEART, HEART, HEART, SKIN, SKIN, ARM], weapon: 3 },
  character_berta: { passives: [ARM, ARM, HAND, HEART, HEART, SKIN], weapon: 2 },
};

export function startedCampaign(): GameState {
  const actions: Action[] = [
    ...Object.entries(STARTING_CHOICES).map(
      ([character, choice]): Action => ({ type: 'chooseStart', character, ...choice }),
    ),
    ...Object.keys(STARTING_CHOICES).map(
      (character): Action => ({ type: 'finishCreation', character }),
    ),
  ];
  const state = actions.reduce(reduce, { ...sampleCampaign(), profile: 'master' as const });
  if (Object.values(state.characters).some((character) => character.creating)) {
    throw new Error('the starting party is not finished');
  }
  return withCuedScenesSeen(state);
}

export function withCuedScenesSeen(state: GameState): GameState {
  const cued = Object.values(state.scenes)
    .filter((scene) => scene.cue !== undefined || scene.opening === true)
    .map((scene) => scene.id);
  return {
    ...state,
    sceneRun: state.sceneRun && cued.includes(state.sceneRun.scene) ? null : state.sceneRun,
    prompts: promptsOf(state).filter(
      (prompt) => prompt.kind !== 'scene' || !cued.includes(prompt.scene),
    ),
    scenesDone: [...new Set([...state.scenesDone, ...cued])],
  };
}
