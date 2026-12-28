import type { Character, GameState } from '../state/gameState.ts';

export const LONGEST_LOGIN = 32;
const LOGIN = /^[a-z0-9._-]+$/;

export function cleanLogin(value: string): string {
  return value.trim().toLowerCase().slice(0, LONGEST_LOGIN);
}

export function isLogin(value: string): boolean {
  return value.length <= LONGEST_LOGIN && LOGIN.test(value);
}

export function characterOfPlayer(state: GameState, login: string): Character | undefined {
  return Object.values(state.characters).find((character) => character.player === login);
}

export function withPlayer(state: GameState, id: string, login: string | null): GameState {
  const character = state.characters[id];
  if (
    state.profile !== 'master' ||
    !character ||
    (login !== null && !isLogin(login)) ||
    (character.player ?? null) === login
  ) {
    return state;
  }
  const characters = Object.fromEntries(
    Object.entries(state.characters).map(([key, each]) => {
      const { player: _, ...unowned } = each;
      if (key === id) {
        return [key, login === null ? unowned : { ...each, player: login }];
      }
      return [key, login !== null && each.player === login ? unowned : each];
    }),
  );
  return { ...state, characters };
}
