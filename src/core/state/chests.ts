import type { BattleMap, Secret } from '../map/battleMap.ts';
import { withSprung } from '../map/secrets.ts';
import { reduceReveal } from '../reveal/reveal.ts';
import type { GameState, Piece } from './gameState.ts';
import { newPieceFor } from './pieces.ts';
import { spoilsAfter } from './spoils.ts';

export function withChestOpened(state: GameState, map: BattleMap, chest: Secret): GameState {
  const found = chest.contents
    .map((piece) => newPieceFor(state, piece))
    .filter((piece): piece is Piece => piece !== null);
  return {
    ...state,
    maps: { ...state.maps, [map.id]: withSprung(map, chest.id) },
    spoils: spoilsAfter(state, found),
  };
}

export function withBookRead(state: GameState, map: BattleMap, book: Secret): GameState {
  const read = { ...state, maps: { ...state.maps, [map.id]: withSprung(map, book.id) } };
  const lesson = book.teaches;
  return lesson
    ? reduceReveal(read, {
        type: 'revealFamily',
        kind: 'monster',
        family: lesson.family,
        upTo: lesson.upTo,
      })
    : read;
}
