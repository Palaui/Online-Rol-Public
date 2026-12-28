import { waitingCharacters } from '../character/creation.ts';
import { leading, voters } from '../decisions/decisions.ts';
import { foesSeeParty } from '../fight/fight.ts';
import { type MasterPrompt, promptsOf } from '../quests/prompts.ts';
import { allStepsDone } from '../quests/steps.ts';
import type { GameState } from '../state/gameState.ts';

const TABLE_STEPS = ['admit', 'combat', 'end', 'decision', 'quest', 'enter'] as const;
type TableStep = (typeof TABLE_STEPS)[number];

type TablePrompt = Extract<MasterPrompt, { kind: 'table' }>;

function tablePrompt(step: TableStep, target?: string): TablePrompt {
  return {
    id: `table:${step}${target ? `:${target}` : ''}`,
    kind: 'table',
    step,
    ...(target ? { target } : {}),
  };
}

export function placeToOpen(state: GameState): string | null {
  const place = state.journey.place === null ? undefined : state.places[state.journey.place];
  const idle =
    state.fight === null &&
    state.sceneRun === null &&
    state.journey.proposal === undefined &&
    state.journey.heading === undefined &&
    state.journey.waylaid === undefined;
  if (!idle || !place) {
    return null;
  }
  return place.maps.some((map) => state.maps[map] !== undefined) ? place.id : null;
}

function tableDue(state: GameState): TablePrompt[] {
  const fight = state.fight;
  const opening = placeToOpen(state);
  return [
    ...(opening ? [tablePrompt('enter', opening)] : []),
    ...(waitingCharacters(state).length > 0 ? [tablePrompt('admit')] : []),
    ...(fight?.exploring && !fight.encounter && foesSeeParty(state, fight)
      ? [tablePrompt('combat')]
      : []),
    ...Object.values(state.decisions)
      .filter(
        (decision) =>
          decision.status === 'open' &&
          voters(state).length > 0 &&
          voters(state).every((character) => decision.votes[character] !== undefined) &&
          leading(decision) !== null,
      )
      .map((decision) => tablePrompt('decision', decision.id)),
    ...Object.values(state.quests)
      .filter((quest) => state.questLog[quest.id] === 'active' && allStepsDone(state, quest))
      .map((quest) => tablePrompt('quest', quest.id)),
  ];
}

export function combatPutOff(state: GameState): boolean {
  const fight = state.fight;
  return (
    state.playMode !== 'videogame' &&
    fight !== null &&
    fight.exploring &&
    !fight.encounter &&
    foesSeeParty(state, fight) &&
    !promptsOf(state).some((prompt) => prompt.kind === 'table' && prompt.step === 'combat')
  );
}

export function withTableRecommendations(before: GameState, after: GameState): GameState {
  if (after.playMode === 'videogame') {
    return after;
  }
  const due = tableDue(after);
  const dueIds = new Set(due.map((prompt) => prompt.id));
  const kept = promptsOf(after).filter(
    (prompt) => prompt.kind !== 'table' || dueIds.has(prompt.id),
  );
  const unseen = due.filter((prompt) => !kept.some((each) => each.id === prompt.id));
  const wasDue = unseen.length > 0 ? new Set(tableDue(before).map((prompt) => prompt.id)) : null;
  const fresh = unseen.filter((prompt) => !wasDue?.has(prompt.id));
  if (fresh.length === 0 && kept.length === promptsOf(after).length) {
    return after;
  }
  return { ...after, prompts: [...kept, ...fresh] };
}
