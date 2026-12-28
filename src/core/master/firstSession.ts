import { isCreating, isWaiting, reduceCreation } from '../character/creation.ts';
import { voters } from '../decisions/decisions.ts';
import { promptsOf, withPrompt } from '../quests/prompts.ts';
import { questStatus, reduceQuests } from '../quests/quests.ts';
import type { GameState } from '../state/gameState.ts';
import { FIRST_QUEST } from '../tutorial/lessons.ts';

export const GUIDE_STEPS = ['players', 'built', 'inside', 'quest', 'quim'] as const;
type GuideStep = (typeof GUIDE_STEPS)[number];

const RECOMMENDED: readonly GuideStep[] = ['quest'];

export function guideNeeded(state: GameState): boolean {
  return (
    state.playMode !== 'videogame' &&
    FIRST_QUEST in state.quests &&
    questStatus(state, FIRST_QUEST) !== 'done'
  );
}

export function stepDone(state: GameState, step: GuideStep): boolean {
  const characters = Object.values(state.characters);
  switch (step) {
    case 'players':
      return (
        characters.length > 0 &&
        (state.playMode !== 'role' || characters.every((each) => each.player !== undefined))
      );
    case 'built':
      return characters.length > 0 && !characters.some(isCreating);
    case 'inside':
      return stepDone(state, 'built') && !characters.some(isWaiting);
    case 'quest':
      return questStatus(state, FIRST_QUEST) !== null;
    case 'quim':
      return state.tutorial !== undefined;
  }
}

function due(state: GameState, step: GuideStep): boolean {
  if (step === 'inside') {
    return characters(state).some(isWaiting);
  }
  return (
    step === 'quest' &&
    stepDone(state, 'inside') &&
    voters(state).length > 0 &&
    questStatus(state, FIRST_QUEST) === null
  );
}

function characters(state: GameState) {
  return Object.values(state.characters);
}

export function withGuidePrompts(before: GameState, after: GameState): GameState {
  if (!guideNeeded(after)) {
    return after;
  }
  return RECOMMENDED.filter((step) => due(after, step) && !due(before, step)).reduce(
    (state, step) => withPrompt(state, { id: `guide:${step}`, kind: 'guide', step }),
    after,
  );
}

export function answerGuidePrompt(state: GameState, id: string, accept: boolean): GameState | null {
  const prompt = promptsOf(state).find((each) => each.id === id);
  if (prompt?.kind !== 'guide') {
    return null;
  }
  if (state.profile !== 'master') {
    return state;
  }
  const answered = { ...state, prompts: promptsOf(state).filter((each) => each.id !== id) };
  if (!accept) {
    return answered;
  }
  return prompt.step === 'inside'
    ? reduceCreation(answered, { type: 'admitEveryone' })
    : reduceQuests(answered, { type: 'acceptQuest', quest: FIRST_QUEST });
}
