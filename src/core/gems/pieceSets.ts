export const PIECE_SETS = ['guilds'] as const;

export type PieceSet = (typeof PIECE_SETS)[number];

export function isPieceSet(value: unknown): value is PieceSet {
  return PIECE_SETS.includes(value as PieceSet);
}
