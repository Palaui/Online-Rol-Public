import type { BattleMap } from '../map/battleMap.ts';
import type { DecorPiece } from '../map/decor.ts';
import type { GameState } from '../state/gameState.ts';
import { ownerOf, roomStyleOf } from './bedrooms.ts';
import { homeLevel } from './homeLevels.ts';
import { ROOM_STYLES } from './roomStyles.ts';

const shownAt = new WeakMap<BattleMap, { readonly key: string; readonly map: BattleMap }>();

function fits(state: GameState, piece: DecorPiece): boolean {
  if (!piece.home) {
    return true;
  }
  const level = homeLevel(state, piece.home.room);
  return level >= piece.home.from && (piece.home.until === undefined || level < piece.home.until);
}

function styled(state: GameState, piece: DecorPiece): DecorPiece {
  if (!piece.bed) {
    return piece;
  }
  const style = ROOM_STYLES[roomStyleOf(state, ownerOf(state, piece.bed.bedroom))];
  const swap = style?.pieces[piece.bed.role];
  if (!swap) {
    return piece;
  }
  const { hue: _, ...plain } = piece;
  return {
    ...plain,
    piece: swap.piece,
    scale: piece.scale * (swap.scale ?? 1),
    ...(swap.hue === undefined ? {} : { hue: swap.hue }),
  };
}

function styleKey(state: GameState, map: BattleMap): string {
  const bedrooms = [
    ...new Set((map.decor ?? []).flatMap((piece) => (piece.bed ? [piece.bed.bedroom] : []))),
  ];
  return bedrooms.map((bedroom) => roomStyleOf(state, ownerOf(state, bedroom))).join(',');
}

export function mapAtHome(state: GameState, map: BattleMap): BattleMap {
  const decor = map.decor ?? [];
  if (!decor.some((piece) => piece.home || piece.bed)) {
    return map;
  }
  const key = `${JSON.stringify(state.home.levels)}|${styleKey(state, map)}`;
  const kept = shownAt.get(map);
  if (kept?.key === key) {
    return kept.map;
  }
  const shown = {
    ...map,
    decor: decor.filter((piece) => fits(state, piece)).map((piece) => styled(state, piece)),
  };
  shownAt.set(map, { key, map: shown });
  return shown;
}
