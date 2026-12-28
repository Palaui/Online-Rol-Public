import { promptsOf, withPrompt } from '../quests/prompts.ts';
import { checkMet } from '../quests/steps.ts';
import type { GameState } from '../state/gameState.ts';
import { type Scene, sceneDone, withSceneStarted } from './scenes.ts';

function atItsPlace(state: GameState, scene: string): boolean {
  const place = state.scenes[scene]?.place;
  return place === undefined || place === state.journey.place;
}

function scenesAfter(state: GameState, quest: string): string[] {
  return Object.values(state.scenes)
    .filter((scene) => scene.after === quest && !sceneDone(state, scene.id))
    .map((scene) => scene.id)
    .filter((scene) => atItsPlace(state, scene));
}

function scenesArrivedAt(before: GameState, after: GameState): string[] {
  if (after.journey.place === null || before.journey.place === after.journey.place) {
    return [];
  }
  return Object.values(after.scenes)
    .filter(
      (scene) =>
        scene.after !== undefined &&
        scene.place === after.journey.place &&
        !scene.repeatable &&
        after.questLog[scene.after] === 'done' &&
        !sceneDone(after, scene.id),
    )
    .map((scene) => scene.id);
}

function partyReady(state: GameState): boolean {
  const characters = Object.values(state.characters);
  return characters.length > 0 && characters.every((character) => !character.creating);
}

function cueMet(state: GameState, scene: Scene): boolean {
  if (scene.opening) {
    return partyReady(state);
  }
  return scene.cue !== undefined && checkMet(state, scene.cue);
}

function scenesCued(before: GameState, after: GameState): string[] {
  return Object.values(after.scenes)
    .filter(
      (scene) =>
        (scene.cue !== undefined || scene.opening === true) &&
        !sceneDone(after, scene.id) &&
        cueMet(after, scene) &&
        !cueMet(before, scene),
    )
    .map((scene) => scene.id);
}

function sceneCalledFor(state: GameState, scene: string): GameState {
  return state.playMode === 'videogame'
    ? withSceneStarted(state, scene)
    : withPrompt(state, { id: `scene:${scene}`, kind: 'scene', scene });
}

function waitingScene(state: GameState): string | undefined {
  return Object.values(state.scenes).find(
    (scene) =>
      scene.after !== undefined &&
      !scene.repeatable &&
      state.questLog[scene.after] === 'done' &&
      !sceneDone(state, scene.id) &&
      atItsPlace(state, scene.id),
  )?.id;
}

export function withScenesAfterQuests(before: GameState, after: GameState): GameState {
  const finished =
    before.questLog === after.questLog
      ? []
      : Object.keys(after.questLog).filter(
          (quest) => after.questLog[quest] === 'done' && before.questLog[quest] !== 'done',
        );
  const due = [
    ...new Set([
      ...finished.flatMap((quest) => scenesAfter(after, quest)),
      ...scenesArrivedAt(before, after),
      ...scenesCued(before, after),
    ]),
  ];
  const called = due.reduce((state, scene) => sceneCalledFor(state, scene), after);
  const waiting = called.playMode === 'videogame' && !called.sceneRun && waitingScene(called);
  return waiting ? withSceneStarted(called, waiting) : called;
}

export function answerScenePrompt(state: GameState, id: string, accept: boolean): GameState | null {
  const prompt = promptsOf(state).find((each) => each.id === id);
  if (prompt?.kind !== 'scene') {
    return null;
  }
  if (state.profile !== 'master') {
    return state;
  }
  if (accept && state.sceneRun) {
    return state;
  }
  const answered = { ...state, prompts: promptsOf(state).filter((each) => each.id !== id) };
  return accept ? withSceneStarted(answered, prompt.scene) : answered;
}
