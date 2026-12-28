import type { GameState, GemPiece, Piece } from '../state/gameState.ts';
import { type GemType, STATS, type Stat, type Stride } from './gems.ts';

export const HONE_BONUS = 1;
const HONE_EFFECTS = ['sureFooted'] as const;
type HoneEffect = (typeof HONE_EFFECTS)[number];
export type Hone = Stat | HoneEffect;

const HONEABLE: readonly GemType[] = ['core', 'playerPassive', 'weaponPassive'];

export function isStat(value: unknown): value is Stat {
  return STATS.some((stat) => stat === value);
}

export function isHone(value: unknown): value is Hone {
  return isStat(value) || HONE_EFFECTS.some((effect) => effect === value);
}

export function honedBonus(piece: GemPiece, stat: Stat): number {
  return piece.honed === stat ? HONE_BONUS : 0;
}

export function honedStride(piece: GemPiece): Stride {
  return piece.honed === 'sureFooted' ? 'sureFooted' : 'walking';
}

export function honed(
  state: GameState,
  piece: Piece | null | undefined,
  hone: Hone,
): GemPiece | null {
  const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
  return piece?.kind === 'gem' && gem && piece.honed === undefined && HONEABLE.includes(gem.type)
    ? { ...piece, honed: hone }
    : null;
}
