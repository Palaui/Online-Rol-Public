import type { Tile } from '../map/battleMap.ts';
import { isExplored } from '../map/fog.ts';
import type { GameState } from '../state/gameState.ts';
import { wasBeaten } from '../world/progress.ts';
import { sameCheck, withPrompt } from './prompts.ts';
import type { Quest } from './quests.ts';

export type StepCheck =
  | { readonly kind: 'seen'; readonly map: string; readonly tile: Tile }
  | { readonly kind: 'beaten'; readonly template: string }
  | { readonly kind: 'talk'; readonly map: string; readonly person: string }
  | { readonly kind: 'reach'; readonly place: string }
  | { readonly kind: 'won'; readonly map: string };

export const STEP_CHECK_KINDS = ['seen', 'beaten', 'talk', 'reach', 'won'] as const;

export interface QuestStep {
  readonly id: string;
  readonly text: string;
  readonly check?: StepCheck;
  readonly or?: StepCheck;
}

export function stepChecks(step: QuestStep): StepCheck[] {
  return [...(step.check ? [step.check] : []), ...(step.or ? [step.or] : [])];
}

export const LONGEST_STEP_TEXT = 80;
export const MOST_QUEST_STEPS = 8;

export function ticked(state: GameState, quest: string): readonly string[] {
  return state.questSteps[quest] ?? [];
}

function checkDone(state: GameState, check: StepCheck): boolean {
  if (check.kind === 'beaten') {
    return wasBeaten(state, check.template);
  }
  if (check.kind === 'won') {
    return state.progress.wonMaps.includes(check.map);
  }
  if (check.kind === 'talk' || check.kind === 'reach') {
    return false;
  }
  const map = state.maps[check.map];
  return map !== undefined && isExplored(map, check.tile);
}

export function checkMet(state: GameState, check: StepCheck): boolean {
  if (check.kind === 'talk') {
    return (state.journey.talked ?? []).includes(`${check.map}/${check.person}`);
  }
  if (check.kind === 'reach') {
    return state.journey.place === check.place;
  }
  return checkDone(state, check);
}

export function stepDone(state: GameState, quest: Quest, step: QuestStep): boolean {
  return (
    ticked(state, quest.id).includes(step.id) ||
    stepChecks(step).some((each) => checkDone(state, each))
  );
}

export function stepsDone(state: GameState, quest: Quest): number {
  return quest.steps.filter((step) => stepDone(state, quest, step)).length;
}

export function allStepsDone(state: GameState, quest: Quest): boolean {
  return quest.steps.length > 0 && stepsDone(state, quest) === quest.steps.length;
}

function withTick(state: GameState, quest: string, step: string): GameState {
  const before = ticked(state, quest);
  return before.includes(step)
    ? state
    : { ...state, questSteps: { ...state.questSteps, [quest]: [...before, step] } };
}

export function withMet(state: GameState, check: StepCheck): GameState {
  let next = state;
  for (const quest of Object.values(state.quests)) {
    if (state.questLog[quest.id] !== 'active') {
      continue;
    }
    quest.steps.forEach((step, index) => {
      if (!stepChecks(step).some((each) => sameCheck(each, check)) || stepDone(next, quest, step)) {
        return;
      }
      if (!quest.steps.slice(0, index).every((before) => stepDone(next, quest, before))) {
        return;
      }
      next =
        next.playMode === 'videogame'
          ? withTick(next, quest.id, step.id)
          : withPrompt(next, {
              id: `step:${quest.id}/${step.id}`,
              kind: 'step',
              quest: quest.id,
              step: step.id,
            });
    });
  }
  return next;
}

export function withStepTicked(
  state: GameState,
  questId: string,
  step: string,
  done: boolean,
): GameState {
  const quest = state.quests[questId];
  if (state.profile !== 'master' || !quest?.steps.some((each) => each.id === step)) {
    return state;
  }
  const before = ticked(state, questId);
  if (before.includes(step) === done) {
    return state;
  }
  const after = done ? [...before, step] : before.filter((id) => id !== step);
  return { ...state, questSteps: { ...state.questSteps, [questId]: after } };
}

export function stepFits(state: GameState, step: QuestStep): boolean {
  const text = step.text.trim();
  if (text.length === 0 || text.length > LONGEST_STEP_TEXT) {
    return false;
  }
  return (
    (step.or === undefined || step.check !== undefined) &&
    stepChecks(step).every((check) => checkFits(state, check))
  );
}

function checkFits(state: GameState, check: StepCheck): boolean {
  switch (check.kind) {
    case 'beaten':
      return check.template in state.monsters;
    case 'seen':
      return check.map in state.maps;
    case 'talk':
      return (state.maps[check.map]?.people ?? []).some((person) => person.id === check.person);
    case 'reach':
      return check.place in state.places;
    case 'won':
      return check.map in state.maps;
  }
}
