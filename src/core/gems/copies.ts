import type { Character, GameState, Piece } from '../state/gameState.ts';

function piecesIn(piece: Piece | null): Piece[] {
  if (!piece) {
    return [];
  }
  return piece.kind === 'weapon'
    ? [piece, ...piece.gems.filter((gem): gem is NonNullable<typeof gem> => gem !== null)]
    : [piece];
}

function characterPieces(character: Character): Piece[] {
  return [
    character.core,
    ...character.passives,
    ...character.weapons,
    ...character.skills,
    ...character.bank,
  ].flatMap(piecesIn);
}

function everyPiece(state: GameState): Piece[] {
  return [
    ...[...Object.values(state.characters), ...Object.values(state.monsters)].flatMap(
      characterPieces,
    ),
    ...piecesIn(state.hand),
  ];
}

export function gemCopies(state: GameState, id: string): number {
  return everyPiece(state).filter((piece) => piece.kind === 'gem' && piece.gem === id).length;
}

export function weaponCopies(state: GameState, id: string): number {
  return everyPiece(state).filter((piece) => piece.kind === 'weapon' && piece.weapon === id).length;
}
