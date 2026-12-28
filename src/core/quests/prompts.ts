import type { GameState } from '../state/gameState.ts';
import type { StepCheck } from './steps.ts';

export type MasterPrompt =
  | { readonly id: string; readonly kind: 'step'; readonly quest: string; readonly step: string }
  | {
      readonly id: string;
      readonly kind: 'says';
      readonly map: string;
      readonly person: string;
      readonly line?: string;
    }
  | { readonly id: string; readonly kind: 'scene'; readonly scene: string }
  | { readonly id: string; readonly kind: 'tutorial' }
  | { readonly id: string; readonly kind: 'guide'; readonly step: string }
  | {
      readonly id: string;
      readonly kind: 'wipe';
      readonly party: readonly string[];
      readonly map?: string;
    }
  | {
      readonly id: string;
      readonly kind: 'table';
      readonly step: string;
      readonly target?: string;
    };

const MOST_PROMPTS = 20;

export function promptsOf(state: GameState): readonly MasterPrompt[] {
  return state.prompts ?? [];
}

export function withPrompt(state: GameState, prompt: MasterPrompt): GameState {
  const kept = promptsOf(state).filter((each) => each.id !== prompt.id);
  return { ...state, prompts: [...kept, prompt].slice(-MOST_PROMPTS) };
}

export function sameCheck(one: StepCheck, other: StepCheck): boolean {
  if (one.kind === 'talk' && other.kind === 'talk') {
    return one.map === other.map && one.person === other.person;
  }
  if (one.kind === 'reach' && other.kind === 'reach') {
    return one.place === other.place;
  }
  return false;
}

export function isPrompt(value: unknown): value is MasterPrompt {
  const prompt = (value ?? {}) as Record<string, unknown>;
  if (typeof prompt.id !== 'string') {
    return false;
  }
  if (prompt.kind === 'step') {
    return typeof prompt.quest === 'string' && typeof prompt.step === 'string';
  }
  if (prompt.kind === 'tutorial') {
    return true;
  }
  if (prompt.kind === 'table') {
    return (
      typeof prompt.step === 'string' &&
      (prompt.target === undefined || typeof prompt.target === 'string')
    );
  }
  if (prompt.kind === 'wipe') {
    return (
      Array.isArray(prompt.party) &&
      prompt.party.every((id) => typeof id === 'string') &&
      (prompt.map === undefined || typeof prompt.map === 'string')
    );
  }
  if (prompt.kind === 'guide') {
    return typeof prompt.step === 'string';
  }
  if (prompt.kind === 'scene') {
    return typeof prompt.scene === 'string';
  }
  return (
    prompt.kind === 'says' && typeof prompt.map === 'string' && typeof prompt.person === 'string'
  );
}
