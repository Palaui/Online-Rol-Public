import type { DecorPiece } from '../core/map/decor.ts';
import catalogue from './decor.json';

export interface CatalogueEntry {
  readonly key: string;
  readonly group: string;
  readonly name: string;
  readonly w: number;
  readonly h: number;
}

export const DECOR_CATALOGUE = catalogue as readonly CatalogueEntry[];
const BY_KEY = new Map(DECOR_CATALOGUE.map((entry) => [entry.key, entry]));
export const DECOR_GROUPS = [...new Set(DECOR_CATALOGUE.map((entry) => entry.group))];

export function decorEntry(piece: string): CatalogueEntry | undefined {
  return BY_KEY.get(piece);
}

export function decorSize(piece: DecorPiece): { readonly w: number; readonly h: number } {
  const entry = BY_KEY.get(piece.piece);
  return { w: (entry?.w ?? 1) * piece.scale, h: (entry?.h ?? 1) * piece.scale };
}
