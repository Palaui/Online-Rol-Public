import { checkMet, type StepCheck } from '../quests/steps.ts';
import { type ReputationShift, shiftFits, withReputationShift } from '../reputation/reputation.ts';
import type { GameState } from '../state/gameState.ts';

export const VEIN_MOODS = ['overloaded', 'healing', 'weak'] as const;
export type VeinMood = (typeof VEIN_MOODS)[number];

export const JOINABLE = ['order', 'balance', 'rupture'] as const;
export type Joinable = (typeof JOINABLE)[number];
export const JOINED_REPUTATION = 30;

interface DecisionEffects {
  readonly removeFoes?: { readonly map: string; readonly templates: readonly string[] };
  readonly exitTo?: { readonly map: string; readonly from: string; readonly to: string };
  readonly veinMood?: VeinMood;
  readonly joins?: Joinable;
}

export function veinMood(state: GameState): VeinMood | null {
  return state.progress.veinMood ?? null;
}

export interface DecisionOption {
  readonly id: string;
  readonly text: string;
  readonly reputation?: ReputationShift;
  readonly effects?: DecisionEffects;
}

type DecisionStatus = 'draft' | 'open' | 'closed';

export interface Decision {
  readonly id: string;
  readonly question: string;
  readonly options: readonly DecisionOption[];
  readonly status: DecisionStatus;
  readonly votes: Readonly<Record<string, string>>;
  readonly chosen?: string;
  readonly opens?: StepCheck;
}

export const LONGEST_QUESTION = 200;
export const LONGEST_OPTION = 120;
const FEWEST_OPTIONS = 2;
export const MOST_OPTIONS = 4;

export type DecisionAction =
  | { readonly type: 'saveDecision'; readonly decision: Decision }
  | { readonly type: 'deleteDecision'; readonly decision: string }
  | { readonly type: 'openDecision'; readonly decision: string }
  | {
      readonly type: 'voteDecision';
      readonly decision: string;
      readonly character: string;
      readonly option: string;
    }
  | { readonly type: 'closeDecision'; readonly decision: string; readonly option: string };

export function decisionFits(decision: Decision): boolean {
  const question = decision.question.trim();
  const ids = decision.options.map((option) => option.id);
  return (
    question.length > 0 &&
    question.length <= LONGEST_QUESTION &&
    decision.options.length >= FEWEST_OPTIONS &&
    decision.options.length <= MOST_OPTIONS &&
    new Set(ids).size === ids.length &&
    decision.options.every(
      (option) =>
        option.text.trim().length > 0 &&
        option.text.length <= LONGEST_OPTION &&
        shiftFits(option.reputation ?? {}) &&
        (option.effects?.veinMood === undefined || VEIN_MOODS.includes(option.effects.veinMood)) &&
        (option.effects?.joins === undefined || JOINABLE.includes(option.effects.joins)),
    )
  );
}

export function voters(state: GameState): string[] {
  return Object.values(state.characters)
    .filter((character) => !character.creating && !character.waiting)
    .map((character) => character.id);
}

export function tally(decision: Decision): Readonly<Record<string, number>> {
  const counts: Record<string, number> = Object.fromEntries(
    decision.options.map((option) => [option.id, 0]),
  );
  for (const option of Object.values(decision.votes)) {
    if (option in counts) {
      counts[option] = (counts[option] ?? 0) + 1;
    }
  }
  return counts;
}

export function leading(decision: Decision): string | null {
  const counts = tally(decision);
  const best = Math.max(0, ...Object.values(counts));
  const top = decision.options.filter((option) => best > 0 && counts[option.id] === best);
  return top.length === 1 ? (top[0]?.id ?? null) : null;
}

export function decisionsDue(state: GameState): Decision[] {
  return Object.values(state.decisions).filter(
    (decision) =>
      decision.status === 'draft' &&
      decision.opens !== undefined &&
      checkMet(state, decision.opens),
  );
}

function withEffects(state: GameState, effects: DecisionEffects | undefined): GameState {
  let maps = state.maps;
  const removal = effects?.removeFoes;
  const removed = removal && maps[removal.map];
  let fight = state.fight;
  if (removal && removed) {
    maps = {
      ...maps,
      [removed.id]: {
        ...removed,
        foes: removed.foes.filter((foe) => !removal.templates.includes(foe.template)),
      },
    };
    if (fight?.exploring && fight.map === removed.id) {
      fight = {
        ...fight,
        fighters: fight.fighters.filter(
          (fighter) =>
            fighter.source.kind !== 'monster' ||
            !removal.templates.includes(fighter.source.template),
        ),
      };
    }
  }
  const relink = effects?.exitTo;
  const relinked = relink && maps[relink.map];
  if (relink && relinked && relink.to in maps) {
    maps = {
      ...maps,
      [relinked.id]: {
        ...relinked,
        exits: relinked.exits.map((exit) =>
          exit.to === relink.from ? { ...exit, to: relink.to } : exit,
        ),
      },
    };
  }
  const moved = maps === state.maps ? state : { ...state, maps, fight };
  const mooded = effects?.veinMood
    ? { ...moved, progress: { ...moved.progress, veinMood: effects.veinMood } }
    : moved;
  return effects?.joins ? withJoined(mooded, effects.joins) : mooded;
}

export function joinedGroup(state: GameState): Joinable | null {
  return state.progress.joined ?? null;
}

function withJoined(state: GameState, group: Joinable): GameState {
  const shift = Object.fromEntries(
    JOINABLE.map((faction) => [
      faction,
      (faction === group ? JOINED_REPUTATION : -JOINED_REPUTATION) -
        (state.reputation[faction] ?? 0),
    ]).filter(([, amount]) => amount !== 0),
  );
  const shifted = withReputationShift(state, shift);
  return { ...shifted, progress: { ...shifted.progress, joined: group } };
}

export function openDecisions(state: GameState): Decision[] {
  return Object.values(state.decisions).filter((decision) => decision.status === 'open');
}

function withDecision(state: GameState, decision: Decision): GameState {
  return { ...state, decisions: { ...state.decisions, [decision.id]: decision } };
}

function save(state: GameState, decision: Decision): GameState {
  const before = state.decisions[decision.id];
  if (!decisionFits(decision) || (before && before.status !== 'draft')) {
    return state;
  }
  return withDecision(state, {
    ...decision,
    question: decision.question.trim(),
    options: decision.options.map((option) => ({ ...option, text: option.text.trim() })),
    status: 'draft',
    votes: {},
  });
}

function vote(
  state: GameState,
  action: Extract<DecisionAction, { type: 'voteDecision' }>,
): GameState {
  const decision = state.decisions[action.decision];
  if (
    decision?.status !== 'open' ||
    !voters(state).includes(action.character) ||
    !decision.options.some((option) => option.id === action.option) ||
    decision.votes[action.character] === action.option
  ) {
    return state;
  }
  const voted = withDecision(state, {
    ...decision,
    votes: { ...decision.votes, [action.character]: action.option },
  });
  const now = voted.decisions[decision.id];
  const everyone = voters(voted).every((character) => now?.votes[character] !== undefined);
  const winner = now && leading(now);
  return voted.playMode === 'videogame' && everyone && winner
    ? close(voted, decision.id, winner)
    : voted;
}

function close(state: GameState, id: string, chosen: string): GameState {
  const decision = state.decisions[id];
  const option = decision?.options.find((each) => each.id === chosen);
  if (decision?.status !== 'open' || !option) {
    return state;
  }
  return withEffects(
    withReputationShift(
      withDecision(state, { ...decision, status: 'closed', chosen }),
      option.reputation ?? {},
    ),
    option.effects,
  );
}

export function reduceDecisions(state: GameState, action: DecisionAction): GameState {
  if (action.type === 'voteDecision') {
    return vote(state, action);
  }
  if (
    action.type === 'openDecision' &&
    state.playMode === 'videogame' &&
    decisionsDue(state).some((decision) => decision.id === action.decision)
  ) {
    const decision = state.decisions[action.decision];
    return decision ? withDecision(state, { ...decision, status: 'open', votes: {} }) : state;
  }
  if (state.profile !== 'master') {
    return state;
  }
  switch (action.type) {
    case 'saveDecision':
      return save(state, action.decision);
    case 'deleteDecision': {
      if (!(action.decision in state.decisions)) {
        return state;
      }
      const { [action.decision]: _, ...decisions } = state.decisions;
      return { ...state, decisions };
    }
    case 'openDecision': {
      const decision = state.decisions[action.decision];
      if (!decision || decision.status === 'open') {
        return state;
      }
      const { chosen: _, ...rest } = decision;
      return withDecision(state, { ...rest, status: 'open', votes: {} });
    }
    case 'closeDecision':
      return close(state, action.decision, action.option);
  }
}
