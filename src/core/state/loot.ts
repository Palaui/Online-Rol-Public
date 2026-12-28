import { type CharacterDraft, characterProblems, newCharacter } from '../character/newCharacter.ts';
import { withDevice } from '../gems/devices.ts';
import type { NewPiece } from './actions.ts';
import { withCharacter } from './beings.ts';
import type { GameState } from './gameState.ts';
import { newPieceFor } from './pieces.ts';

export function giveLoot(state: GameState, id: string, pieces: readonly NewPiece[]): GameState {
  const character = state.characters[id];
  const made = pieces.map((piece) => newPieceFor(state, piece));
  if (state.profile !== 'master' || !character || made.includes(null)) {
    return state;
  }
  const devices = made.flatMap((piece) => (piece?.kind === 'device' ? [piece.copies] : []));
  const kept = made.filter((piece) => piece?.kind !== 'device');
  const free = character.bank.flatMap((piece, index) => (piece === null ? [index] : []));
  if (free.length < kept.length) {
    return state;
  }
  const bank = [...character.bank];
  kept.forEach((piece, at) => {
    const index = free[at];
    if (index !== undefined) {
      bank[index] = piece;
    }
  });
  return devices.reduce(withDevice, withCharacter(state, { ...character, bank }));
}

export function createCharacter(state: GameState, draft: CharacterDraft): GameState {
  if (state.profile !== 'master' || characterProblems(draft).length > 0) {
    return state;
  }
  const character = newCharacter(state, draft);
  return { ...withCharacter(state, character), selected: character.id };
}
