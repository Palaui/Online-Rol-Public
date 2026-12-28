import type { Character, GameState } from './gameState.ts';

export function beingOf(state: GameState, id: string): Character | undefined {
  return state.characters[id] ?? state.monsters[id];
}

export function mayActFor(state: GameState, character: string): boolean {
  return state.profile === 'master' || state.selected === character;
}

export function characterName(state: GameState, id: string): string {
  return state.characters[id]?.name ?? '?';
}

export function withBeing(state: GameState, being: Character): GameState {
  const monster = state.monsters[being.id];
  if (monster) {
    return { ...state, monsters: { ...state.monsters, [being.id]: { ...monster, ...being } } };
  }
  return { ...state, characters: { ...state.characters, [being.id]: being } };
}

export function withCharacter(state: GameState, character: Character): GameState {
  return { ...state, characters: { ...state.characters, [character.id]: character } };
}
