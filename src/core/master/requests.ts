import { characterStats } from '../character/stats.ts';
import type { Stat } from '../gems/gems.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';

export const LONGEST_NOTE = 2000;
const MOST_REQUESTS = 20;
const MOST_NOTES = 200;
export const HARDEST_ROLL = 40;

interface RollResult {
  readonly face: number;
  readonly total: number;
}

export interface RollRequest {
  readonly id: string;
  readonly characters: readonly string[];
  readonly stat: Stat | null;
  readonly difficulty: number | null;
  readonly secret: boolean;
  readonly at: number;
  readonly answered: readonly string[];
  readonly results: Readonly<Record<string, RollResult>>;
}

export interface MasterNote {
  readonly id: string;
  readonly to: readonly string[];
  readonly text: string;
  readonly at: number;
}

export type MasterAction =
  | {
      readonly type: 'askRoll';
      readonly id: string;
      readonly characters: readonly string[];
      readonly stat: Stat | null;
      readonly difficulty: number | null;
      readonly secret: boolean;
      readonly at: number;
    }
  | {
      readonly type: 'answerRoll';
      readonly request: string;
      readonly character: string;
      readonly face: number;
    }
  | { readonly type: 'closeRoll'; readonly request: string }
  | {
      readonly type: 'sendNote';
      readonly id: string;
      readonly to: readonly string[];
      readonly text: string;
      readonly at: number;
    }
  | { readonly type: 'deleteNote'; readonly note: string };

function known(state: GameState, ids: readonly string[]): boolean {
  return (
    ids.length > 0 && ids.every((id) => id in state.characters) && new Set(ids).size === ids.length
  );
}

export function statBonus(state: GameState, character: string, stat: Stat | null): number {
  const being = state.characters[character];
  return being && stat ? characterStats(state, being)[stat].value : 0;
}

export function waitingRolls(state: GameState, character: string): RollRequest[] {
  return state.rollRequests.filter(
    (request) => request.characters.includes(character) && !request.answered.includes(character),
  );
}

export function notesFor(state: GameState, character: string): MasterNote[] {
  return state.notes.filter((note) => note.to.includes(character));
}

function askRoll(state: GameState, action: Extract<MasterAction, { type: 'askRoll' }>): GameState {
  const difficulty = action.difficulty;
  const fits =
    state.profile === 'master' &&
    known(state, action.characters) &&
    !state.rollRequests.some((each) => each.id === action.id) &&
    (difficulty === null ||
      (Number.isInteger(difficulty) && difficulty >= 1 && difficulty <= HARDEST_ROLL));
  if (!fits) {
    return state;
  }
  const request: RollRequest = {
    id: action.id,
    characters: action.characters,
    stat: action.stat,
    difficulty,
    secret: action.secret,
    at: action.at,
    answered: [],
    results: {},
  };
  return { ...state, rollRequests: [...state.rollRequests, request].slice(-MOST_REQUESTS) };
}

function answerRoll(
  state: GameState,
  action: Extract<MasterAction, { type: 'answerRoll' }>,
): GameState {
  const request = state.rollRequests.find((each) => each.id === action.request);
  const face = action.face;
  if (
    !request?.characters.includes(action.character) ||
    request.answered.includes(action.character) ||
    !Number.isInteger(face) ||
    face < 1 ||
    face > 20 ||
    !mayActFor(state, action.character)
  ) {
    return state;
  }
  const total = face + statBonus(state, action.character, request.stat);
  const answered: RollRequest = {
    ...request,
    answered: [...request.answered, action.character],
    results: { ...request.results, [action.character]: { face, total } },
  };
  return {
    ...state,
    rollRequests: state.rollRequests.map((each) => (each.id === request.id ? answered : each)),
  };
}

export function reduceMaster(state: GameState, action: MasterAction): GameState {
  switch (action.type) {
    case 'askRoll':
      return askRoll(state, action);
    case 'answerRoll':
      return answerRoll(state, action);
    case 'closeRoll':
      return state.profile === 'master'
        ? {
            ...state,
            rollRequests: state.rollRequests.filter((each) => each.id !== action.request),
          }
        : state;
    case 'sendNote': {
      const words = action.text.trim();
      const fits =
        state.profile === 'master' &&
        known(state, action.to) &&
        words.length > 0 &&
        words.length <= LONGEST_NOTE &&
        !state.notes.some((each) => each.id === action.id);
      return fits
        ? {
            ...state,
            notes: [
              ...state.notes,
              { id: action.id, to: action.to, text: words, at: action.at },
            ].slice(-MOST_NOTES),
          }
        : state;
    }
    case 'deleteNote':
      return state.profile === 'master'
        ? { ...state, notes: state.notes.filter((each) => each.id !== action.note) }
        : state;
  }
}

const seenBy = new WeakMap<object, Map<string, unknown>>();

function remembered<T>(source: object, key: string, make: () => T): T {
  const kept = seenBy.get(source) ?? new Map<string, unknown>();
  seenBy.set(source, kept);
  if (!kept.has(key)) {
    kept.set(key, make());
  }
  return kept.get(key) as T;
}

function sameOr<T>(all: readonly T[], kept: readonly T[]): readonly T[] {
  return kept.length === all.length && kept.every((each, at) => each === all[at]) ? all : kept;
}

function quietVoices(voices: GameState['voices']): GameState['voices'] {
  const hidden = Object.entries(voices).filter(
    ([, voice]) => !voice.shown && voice.line !== undefined,
  );
  if (hidden.length === 0) {
    return voices;
  }
  return {
    ...voices,
    ...Object.fromEntries(hidden.map(([key, { line: _, ...voice }]) => [key, voice])),
  };
}

function unpickedJourney(journey: GameState['journey']): GameState['journey'] {
  return journey.waylaid?.offered
    ? { ...journey, waylaid: { ...journey.waylaid, offered: null } }
    : journey;
}

export function forPlayer(state: GameState, character: string | null): GameState {
  return {
    ...state,
    voices: remembered(state.voices, '', () => quietVoices(state.voices)),
    journey: remembered(state.journey, '', () => unpickedJourney(state.journey)),
    notes: remembered(state.notes, character ?? '', () =>
      sameOr(state.notes, character === null ? [] : notesFor(state, character)),
    ),
    log: remembered(state.log, '', () =>
      sameOr(
        state.log,
        state.log.filter((entry) => !entry.secret),
      ),
    ),
    rollRequests: remembered(state.rollRequests, '', () =>
      sameOr(
        state.rollRequests,
        state.rollRequests.map((request) =>
          request.secret && Object.keys(request.results).length > 0
            ? remembered(request, 'hidden', () => ({ ...request, results: {} }))
            : request,
        ),
      ),
    ),
  };
}
