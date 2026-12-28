import { type Decision, decisionFits, voters } from '../decisions/decisions.ts';
import { DIE_SIDES } from '../loot/loot.ts';
import { HIGHEST_TIER, withMountFound } from '../mounts/mounts.ts';
import type { StepCheck } from '../quests/steps.ts';
import { type ReputationShift, withReputationShift } from '../reputation/reputation.ts';
import { type Vendor, withLookOwned } from '../shops/shops.ts';
import type { NewPiece } from '../state/actions.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { newPieceFor } from '../state/pieces.ts';
import { spoilsAfter } from '../state/spoils.ts';
import { withPlacesFound } from '../world/discovery.ts';
import { DAY_PARTS, type DayPart, fitsDayPart } from '../world/sun.ts';
import { type SceneFace, sceneFaceFits } from './sceneFaces.ts';
import {
  type Beat,
  beatsFit,
  placesAfter,
  type Stage,
  type StagePlaces,
  type StageRun,
  stageFits,
  stageMap,
  startingPlaces,
  withParty,
  withScenery,
} from './stage.ts';

interface SceneOption {
  readonly id: string;
  readonly text: string;
  readonly next: string | null;
}

interface SceneRoll {
  readonly about: string;
  readonly difficulty: number;
  readonly pass: string | null;
  readonly fail: string | null;
}

export interface SceneBranch {
  readonly decision: string;
  readonly option: string;
  readonly next: string | null;
}

export type SceneEffect =
  | { readonly kind: 'give'; readonly pieces: readonly NewPiece[] }
  | { readonly kind: 'quest'; readonly quest: string }
  | { readonly kind: 'reveal'; readonly places: readonly string[] }
  | { readonly kind: 'reputation'; readonly shift: ReputationShift }
  | { readonly kind: 'heal' }
  | { readonly kind: 'shop'; readonly vendor: string }
  | { readonly kind: 'look'; readonly look: string }
  | { readonly kind: 'chapter'; readonly chapter: number }
  | { readonly kind: 'mount'; readonly mount: string; readonly tier: number };

export interface SceneStep {
  readonly id: string;
  readonly speaker?: string;
  readonly text: string;
  readonly next?: string | null;
  readonly options?: readonly SceneOption[];
  readonly roll?: SceneRoll;
  readonly effects?: readonly SceneEffect[];
  readonly branches?: readonly SceneBranch[];
  readonly decision?: Decision;
  readonly beats?: readonly Beat[];
}

export interface Scene {
  readonly id: string;
  readonly place: string;
  readonly start: string;
  readonly steps: readonly SceneStep[];
  readonly repeatable: boolean;
  readonly when?: DayPart;
  readonly after?: string;
  readonly vendors: readonly Vendor[];
  readonly doneText?: string;
  readonly faces?: Readonly<Record<string, SceneFace>>;
  readonly stage?: Stage;
  readonly cue?: StepCheck;
  readonly opening?: boolean;
}

export interface SceneRun {
  readonly scene: string;
  readonly step: string;
  readonly pressed: readonly string[];
  readonly votes: Readonly<Record<string, string>>;
  readonly rolls: Readonly<Record<string, number>>;
  readonly stage?: StageRun;
}

export const DONE_STEP = '*done';
export const LONGEST_SCENE_TEXT = 800;
export const LONGEST_SPEAKER = 30;
export const LONGEST_SCENE_OPTION = 120;
export const MOST_SCENE_STEPS = 80;
export const MOST_SCENE_OPTIONS = 4;
export const LOWEST_SCENE_DIFFICULTY = 5;
export const HIGHEST_SCENE_DIFFICULTY = 25;
export const MOST_SCENE_BRANCHES = 6;
const LAST_CHAPTER = 99;

export function chapterEnded(step: SceneStep | null): number | null {
  const effect = step?.effects?.find((each) => each.kind === 'chapter');
  return effect?.kind === 'chapter' ? effect.chapter : null;
}

export function chaptersEnded(state: GameState): readonly number[] {
  return state.progress.chapters ?? [];
}

export function sceneDecisions(scene: Scene): Decision[] {
  return scene.steps.flatMap((step) => (step.decision ? [step.decision] : []));
}

function branchFits(state: GameState, scene: Scene, branch: SceneBranch): boolean {
  const decision =
    [scene, ...Object.values(state.scenes)]
      .flatMap(sceneDecisions)
      .find((each) => each.id === branch.decision) ?? state.decisions[branch.decision];
  return decision?.options.some((option) => option.id === branch.option) === true;
}

function stepDecisionFits(state: GameState, scene: Scene, step: SceneStep): boolean {
  const decision = step.decision;
  if (!decision) {
    return true;
  }
  const declared = sceneDecisions(scene).filter((each) => each.id === decision.id);
  return (
    decisionFits(decision) &&
    declared.length === 1 &&
    step.options === undefined &&
    step.roll === undefined &&
    (state.decisions[decision.id] === undefined ||
      sceneDecisions(state.scenes[scene.id] ?? { ...scene, steps: [] }).some(
        (one) => one.id === decision.id,
      ))
  );
}

export function sceneFits(state: GameState, scene: Scene): boolean {
  const ids = scene.steps.map((step) => step.id);
  const known = (target: string | null | undefined) =>
    target === null || target === undefined || ids.includes(target);
  const others = Object.values(state.scenes).filter(
    (each) => each.id !== scene.id && each.place === scene.place && ownScene(each),
  );
  return (
    scene.place in state.places &&
    (!ownScene(scene) || others.length === 0) &&
    (scene.cue === undefined || cueFits(state, scene.cue)) &&
    (scene.when === undefined || DAY_PARTS.includes(scene.when)) &&
    (scene.after === undefined || scene.after in state.quests) &&
    scene.steps.length > 0 &&
    (scene.stage === undefined || stageFits(state, scene.stage)) &&
    scene.steps.length <= MOST_SCENE_STEPS &&
    new Set(ids).size === ids.length &&
    ids.includes(scene.start) &&
    (scene.doneText ?? '').length <= LONGEST_SCENE_TEXT &&
    Object.entries(scene.faces ?? {}).every(
      ([speaker, face]) =>
        scene.steps.some((step) => step.speaker === speaker) && sceneFaceFits(state, scene, face),
    ) &&
    scene.steps.every(
      (step) =>
        step.text.trim().length > 0 &&
        step.text.length <= LONGEST_SCENE_TEXT &&
        (step.speaker ?? '').length <= LONGEST_SPEAKER &&
        known(step.next) &&
        (step.options === undefined ||
          (step.options.length >= 2 &&
            step.options.length <= MOST_SCENE_OPTIONS &&
            step.options.every(
              (option) =>
                option.text.trim().length > 0 &&
                option.text.length <= LONGEST_SCENE_OPTION &&
                known(option.next),
            ))) &&
        (step.branches === undefined ||
          (step.options === undefined &&
            step.roll === undefined &&
            step.branches.length <= MOST_SCENE_BRANCHES &&
            step.branches.every(
              (branch) => branchFits(state, scene, branch) && known(branch.next),
            ))) &&
        stepDecisionFits(state, scene, step) &&
        (step.beats === undefined || beatsFit(state, scene.stage, step.beats)) &&
        (step.roll === undefined ||
          (step.roll.difficulty >= LOWEST_SCENE_DIFFICULTY &&
            step.roll.difficulty <= HIGHEST_SCENE_DIFFICULTY &&
            known(step.roll.pass) &&
            known(step.roll.fail))) &&
        (step.effects ?? []).every((effect) =>
          effect.kind === 'quest'
            ? effect.quest in state.quests
            : effect.kind === 'reveal'
              ? effect.places.every((place) => place in state.places)
              : effect.kind === 'shop'
                ? scene.vendors.some((vendor) => vendor.id === effect.vendor)
                : effect.kind === 'give'
                  ? effect.pieces.every((piece) => newPieceFor(state, piece) !== null)
                  : effect.kind === 'look'
                    ? effect.look in state.looks
                    : effect.kind === 'chapter'
                      ? Number.isInteger(effect.chapter) &&
                        effect.chapter >= 1 &&
                        effect.chapter <= LAST_CHAPTER
                      : effect.kind === 'mount'
                        ? effect.mount in state.mounts &&
                          Number.isInteger(effect.tier) &&
                          effect.tier >= 0 &&
                          effect.tier <= HIGHEST_TIER
                        : true,
        ),
    )
  );
}

export type SceneAction =
  | { readonly type: 'sceneNext'; readonly character?: string }
  | { readonly type: 'sceneVote'; readonly option: string; readonly character?: string }
  | { readonly type: 'sceneRoll'; readonly character?: string; readonly roll: number }
  | { readonly type: 'startScene'; readonly scene: string }
  | { readonly type: 'leaveScene' }
  | { readonly type: 'saveScene'; readonly scene: Scene }
  | { readonly type: 'deleteScene'; readonly scene: string };

export function ownScene(scene: Scene): boolean {
  return scene.cue === undefined && scene.opening !== true;
}

function cueFits(state: GameState, cue: StepCheck): boolean {
  switch (cue.kind) {
    case 'seen':
    case 'won':
      return cue.map in state.maps;
    case 'talk':
      return state.maps[cue.map]?.people.some((person) => person.id === cue.person) === true;
    case 'beaten':
      return cue.template in state.monsters;
    case 'reach':
      return cue.place in state.places;
  }
}

export function sceneAt(state: GameState, place: string): Scene | undefined {
  return Object.values(state.scenes).find((scene) => scene.place === place && ownScene(scene));
}

export function sceneDone(state: GameState, scene: string): boolean {
  return state.scenesDone.includes(scene);
}

export function runningStep(state: GameState): SceneStep | null {
  const run = state.sceneRun;
  const scene = run ? state.scenes[run.scene] : undefined;
  if (!run || !scene) {
    return null;
  }
  if (run.step === DONE_STEP) {
    return { id: DONE_STEP, text: scene.doneText ?? '', next: null };
  }
  return scene.steps.find((step) => step.id === run.step) ?? null;
}

export function sceneVendor(state: GameState, vendor: string): Vendor | null {
  const step = runningStep(state);
  const scene = state.sceneRun ? state.scenes[state.sceneRun.scene] : undefined;
  const offered = step?.effects?.some(
    (effect) => effect.kind === 'shop' && effect.vendor === vendor,
  );
  return offered ? (scene?.vendors.find((each) => each.id === vendor) ?? null) : null;
}

function healed(state: GameState): GameState {
  return {
    ...state,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => [id, { ...character, wounds: 0 }]),
    ),
  };
}

function withEffect(state: GameState, effect: SceneEffect): GameState {
  switch (effect.kind) {
    case 'give': {
      const made = effect.pieces
        .map((piece) => newPieceFor(state, piece))
        .filter((piece): piece is Piece => piece !== null);
      return { ...state, spoils: spoilsAfter(state, made) };
    }
    case 'quest':
      return effect.quest in state.quests && state.questLog[effect.quest] === undefined
        ? withPlacesFound(
            { ...state, questLog: { ...state.questLog, [effect.quest]: 'active' } },
            state.quests[effect.quest]?.reveals ?? [],
          )
        : state;
    case 'reveal':
      return withPlacesFound(state, effect.places);
    case 'reputation':
      return withReputationShift(state, effect.shift);
    case 'heal':
      return healed(state);
    case 'shop':
      return state;
    case 'look':
      return Object.keys(state.characters).reduce(
        (given, character) => withLookOwned(given, character, effect.look),
        state,
      );
    case 'mount':
      return withMountFound(state, effect.mount, effect.tier);
    case 'chapter':
      return chaptersEnded(state).includes(effect.chapter)
        ? state
        : {
            ...state,
            progress: {
              ...state.progress,
              chapters: [...chaptersEnded(state), effect.chapter].sort((a, b) => a - b),
            },
          };
  }
}

function enter(state: GameState, scene: Scene, stepId: string | null): GameState {
  const step = stepId === null ? undefined : scene.steps.find((each) => each.id === stepId);
  if (!step) {
    return finish(state, scene);
  }
  const previous = state.sceneRun?.scene === scene.id ? state.sceneRun.stage?.after : undefined;
  const run: SceneRun = { scene: scene.id, step: step.id, pressed: [], votes: {}, rolls: {} };
  const staged = withStageRun({ ...state, sceneRun: run }, scene, step, previous);
  return (step.effects ?? []).reduce(withEffect, withStepDecision(staged, step));
}

function withStageRun(
  state: GameState,
  scene: Scene,
  step: SceneStep,
  previous: StagePlaces | undefined,
): GameState {
  const map = stageMap(state, scene.stage);
  const run = state.sceneRun;
  if (!scene.stage || !map || !run) {
    return state;
  }
  const before = previous ?? startingPlaces(state, map, scene.stage);
  const beats = withParty(map, step.beats ?? [], Object.keys(state.characters));
  const scenery = withScenery(map, beats);
  const stage: StageRun = {
    before,
    after: placesAfter(before, beats),
    ...(scenery.removed.length > 0 ? { removed: scenery.removed } : {}),
  };
  return {
    ...state,
    maps: scenery.map === map ? state.maps : { ...state.maps, [map.id]: scenery.map },
    sceneRun: { ...run, stage },
  };
}

export function stagedScene(state: GameState): Scene | null {
  const run = state.sceneRun;
  const scene = run ? state.scenes[run.scene] : undefined;
  return scene?.stage && run?.stage && stageMap(state, scene.stage) ? scene : null;
}

function withStepDecision(state: GameState, step: SceneStep): GameState {
  const decision = step.decision;
  if (!decision || state.decisions[decision.id]?.status === 'closed') {
    return state;
  }
  const { chosen: _, ...open } = decision;
  return {
    ...state,
    decisions: { ...state.decisions, [decision.id]: { ...open, status: 'open', votes: {} } },
  };
}

export function stepWaits(state: GameState, step: SceneStep): boolean {
  return step.decision !== undefined && state.decisions[step.decision.id]?.status !== 'closed';
}

function finish(state: GameState, scene: Scene): GameState {
  const done =
    scene.repeatable || state.scenesDone.includes(scene.id)
      ? state.scenesDone
      : [...state.scenesDone, scene.id];
  return { ...state, sceneRun: null, scenesDone: done };
}

export function withSceneStarted(state: GameState, id: string): GameState {
  const scene = state.scenes[id];
  return scene && !state.sceneRun ? enter(state, scene, scene.start) : state;
}

function branchTaken(state: GameState, step: SceneStep): SceneBranch | undefined {
  return step.branches?.find(
    (each) =>
      state.decisions[each.decision]?.status === 'closed' &&
      state.decisions[each.decision]?.chosen === each.option,
  );
}

export function withSceneOnArrival(state: GameState, place: string): GameState {
  const scene = sceneAt(state, place);
  if (
    !scene ||
    scene.after !== undefined ||
    state.sceneRun ||
    (scene.when !== undefined && !fitsDayPart(scene.when, state.journey.time))
  ) {
    return state;
  }
  if (sceneDone(state, scene.id) && !scene.repeatable) {
    return scene.doneText
      ? {
          ...state,
          sceneRun: { scene: scene.id, step: DONE_STEP, pressed: [], votes: {}, rolls: {} },
        }
      : state;
  }
  return enter(state, scene, scene.start);
}

function everyone(state: GameState, who: readonly string[]): boolean {
  const party = voters(state);
  return party.length > 0 && party.every((character) => who.includes(character));
}

function canAct(state: GameState, character: string | undefined): boolean {
  return character === undefined ? state.profile === 'master' : voters(state).includes(character);
}

function leader(votes: Readonly<Record<string, string>>): string | null {
  const counts = new Map<string, number>();
  for (const option of Object.values(votes)) {
    counts.set(option, (counts.get(option) ?? 0) + 1);
  }
  const best = Math.max(0, ...counts.values());
  const top = [...counts].filter(([, count]) => count === best);
  return top.length === 1 ? (top[0]?.[0] ?? null) : null;
}

function next(state: GameState, character: string | undefined): GameState {
  const run = state.sceneRun;
  const scene = run && state.scenes[run.scene];
  const step = runningStep(state);
  if (!run || !scene || !step || step.options || step.roll || stepWaits(state, step)) {
    return state;
  }
  if (character !== undefined) {
    const pressed = run.pressed.includes(character) ? run.pressed : [...run.pressed, character];
    if (!everyone(state, pressed)) {
      return { ...state, sceneRun: { ...run, pressed } };
    }
  }
  return run.step === DONE_STEP
    ? { ...state, sceneRun: null }
    : enter(state, scene, (branchTaken(state, step) ?? step).next ?? null);
}

function vote(state: GameState, option: string, character: string | undefined): GameState {
  const run = state.sceneRun;
  const scene = run && state.scenes[run.scene];
  const chosen = runningStep(state)?.options?.find((each) => each.id === option);
  if (!run || !scene || !chosen) {
    return state;
  }
  if (character === undefined) {
    return enter(state, scene, chosen.next);
  }
  const votes = { ...run.votes, [character]: option };
  const winner = everyone(state, Object.keys(votes)) ? leader(votes) : null;
  const picked = runningStep(state)?.options?.find((each) => each.id === winner);
  return picked ? enter(state, scene, picked.next) : { ...state, sceneRun: { ...run, votes } };
}

function roll(state: GameState, character: string | undefined, value: number): GameState {
  const run = state.sceneRun;
  const scene = run && state.scenes[run.scene];
  const check = runningStep(state)?.roll;
  if (
    !run ||
    !scene ||
    !check ||
    (character !== undefined && run.rolls[character] !== undefined) ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > DIE_SIDES
  ) {
    return state;
  }
  const rolls = character === undefined ? run.rolls : { ...run.rolls, [character]: value };
  if (character !== undefined && !everyone(state, Object.keys(rolls))) {
    return { ...state, sceneRun: { ...run, rolls } };
  }
  const best = Math.max(value, ...Object.values(rolls));
  return enter(state, scene, best >= check.difficulty ? check.pass : check.fail);
}

export function reduceScenes(state: GameState, action: SceneAction): GameState {
  switch (action.type) {
    case 'sceneNext':
      return canAct(state, action.character) ? next(state, action.character) : state;
    case 'sceneVote':
      return canAct(state, action.character) ? vote(state, action.option, action.character) : state;
    case 'sceneRoll':
      return canAct(state, action.character) ? roll(state, action.character, action.roll) : state;
    case 'startScene':
      return state.profile === 'master' ? withSceneStarted(state, action.scene) : state;
    case 'leaveScene':
      return state.profile === 'master' && state.sceneRun ? { ...state, sceneRun: null } : state;
    case 'saveScene':
      return state.profile === 'master' && sceneFits(state, action.scene)
        ? { ...state, scenes: { ...state.scenes, [action.scene.id]: action.scene } }
        : state;
    case 'deleteScene': {
      if (state.profile !== 'master' || !(action.scene in state.scenes)) {
        return state;
      }
      const { [action.scene]: _, ...scenes } = state.scenes;
      return {
        ...state,
        scenes,
        sceneRun: state.sceneRun?.scene === action.scene ? null : state.sceneRun,
      };
    }
  }
}
