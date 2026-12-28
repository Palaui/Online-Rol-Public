import type { Fight, Fighter } from '../fight/fight.ts';
import type { GameState, Profile } from './gameState.ts';

export const PLAY_MODES = ['role', 'videogame'] as const;
export type PlayMode = (typeof PLAY_MODES)[number];

export function profileFor(mode: PlayMode): Profile {
  return mode === 'videogame' ? 'player' : 'master';
}

export function mayChangeMode(state: GameState): boolean {
  return state.profile === 'master' || state.playMode !== 'role';
}

export function directs(state: GameState): boolean {
  return state.profile === 'master' || state.playMode === 'videogame';
}

export function withPlayMode(state: GameState, mode: PlayMode): GameState {
  return PLAY_MODES.includes(mode) && mayChangeMode(state)
    ? { ...state, playMode: mode, profile: profileFor(mode) }
    : state;
}

export function actsFor(state: GameState, fight: Fight, fighter: Fighter): boolean {
  if (state.profile === 'master') {
    return true;
  }
  if (state.playMode === 'videogame') {
    return fighter.side === 'party' || !fight.exploring;
  }
  return fighter.source.kind === 'character' && fighter.source.id === state.selected;
}
