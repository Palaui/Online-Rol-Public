import type { GameState } from '../state/gameState.ts';
import { runningStep, stagedScene, stepWaits } from './scenes.ts';
import { withParty } from './stage.ts';
import { timelineOf } from './stageTimeline.ts';

export const TYPED_LETTER_MILLISECONDS = 22;
const READING_MILLISECONDS = 2000;
const READING_MILLISECONDS_PER_LETTER = 50;

export function readingMilliseconds(text: string): number {
  return READING_MILLISECONDS + READING_MILLISECONDS_PER_LETTER * text.length;
}

export function mayGoAlone(state: GameState): boolean {
  return state.profile === 'master' || state.playMode === 'videogame';
}

export function autoDelay(state: GameState, beatsSkipped = false): number | null {
  const step = runningStep(state);
  if (!step || step.options || step.roll || stepWaits(state, step)) {
    return null;
  }
  const scene = stagedScene(state);
  const map = scene?.stage ? state.maps[scene.stage.map] : undefined;
  const before = state.sceneRun?.stage?.before;
  const beats =
    map && before && !beatsSkipped
      ? timelineOf(map, before, withParty(map, step.beats ?? [], Object.keys(state.characters)))
          .length
      : 0;
  const typing = step.text.length * TYPED_LETTER_MILLISECONDS;
  return Math.max(beats, typing) + readingMilliseconds(step.text);
}
