import type { Person } from '../map/people.ts';
import { personOn } from '../map/people.ts';
import { questStatus, sayingOf } from '../quests/quests.ts';
import type { GameState } from '../state/gameState.ts';
import type { Topic } from './topics.ts';

export const LONGEST_LINE = 400;

export interface Voice {
  readonly shown: boolean;
  readonly line?: string;
}

export type VoiceAction =
  | {
      readonly type: 'showVoice';
      readonly map: string;
      readonly person: string;
      readonly shown: boolean;
    }
  | {
      readonly type: 'sayNow';
      readonly map: string;
      readonly person: string;
      readonly line: string;
    };

export function voiceKey(map: string, person: string): string {
  return `${map}/${person}`;
}

export function openTopics(state: GameState, person: Person): Topic[] {
  return (person.topics ?? []).filter(
    (topic) =>
      topic.after === undefined ||
      state.profile === 'master' ||
      questStatus(state, topic.after) === 'done',
  );
}

export function voiceOpenToPlayers(state: GameState, map: string, person: string): boolean {
  return state.playMode === 'videogame' || state.voices[voiceKey(map, person)]?.shown === true;
}

export function voiceShown(state: GameState, map: string, person: string): boolean {
  return state.profile === 'master' || voiceOpenToPlayers(state, map, person);
}

export function lineOf(state: GameState, map: string, person: Person): string | null {
  const voice = state.voices[voiceKey(map, person.id)];
  return voice?.line ?? sayingOf(state, map, person) ?? null;
}

export function reduceVoices(state: GameState, action: VoiceAction): GameState {
  const person = personOn(state, action.map, action.person);
  if (state.profile !== 'master' || !person) {
    return state;
  }
  const key = voiceKey(action.map, action.person);
  const voice = state.voices[key] ?? { shown: false };
  if (action.type === 'showVoice') {
    return voice.shown === action.shown
      ? state
      : { ...state, voices: { ...state.voices, [key]: { ...voice, shown: action.shown } } };
  }
  const line = action.line.trim();
  if (line.length === 0) {
    const { line: _, ...kept } = voice;
    return voice.line === undefined
      ? state
      : { ...state, voices: { ...state.voices, [key]: kept } };
  }
  if (line.length > LONGEST_LINE) {
    return state;
  }
  return { ...state, voices: { ...state.voices, [key]: { shown: true, line } } };
}
