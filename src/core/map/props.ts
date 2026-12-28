import type { BattleMap, Tile } from './battleMap.ts';

export const PROP_KINDS = [
  'roof',
  'fence',
  'stall',
  'barrel',
  'crate',
  'cart',
  'well',
  'table',
  'haystack',
  'tree',
  'bush',
  'pillar',
  'statue',
  'anvil',
  'shelf',
  'campfire',
  'banner',
  'rug',
  'path',
  'planks',
  'crops',
  'flowers',
  'bones',
  'altar',
  'bench',
  'brazier',
  'candles',
  'window',
  'obstacle',
] as const;
export type PropKind = (typeof PROP_KINDS)[number];

type PropFooting = 'standing' | 'mounted' | 'flat';

const MOUNTED: readonly PropKind[] = ['banner', 'window'];
const FLAT: readonly PropKind[] = ['rug', 'path', 'planks', 'crops', 'flowers', 'bones', 'candles'];

export interface MapProp {
  readonly kind: PropKind;
  readonly tile: Tile;
}

export function isPropKind(value: unknown): value is PropKind {
  return PROP_KINDS.includes(value as PropKind);
}

export function propFooting(kind: PropKind): PropFooting {
  if (MOUNTED.includes(kind)) {
    return 'mounted';
  }
  return FLAT.includes(kind) ? 'flat' : 'standing';
}

export function propNeedsWall(kind: PropKind): boolean {
  return propFooting(kind) !== 'flat';
}

export function propsOf(map: BattleMap): readonly MapProp[] {
  return map.props ?? [];
}

export function propAt(map: BattleMap, tile: Tile): MapProp | undefined {
  return propsOf(map).find((prop) => prop.tile.x === tile.x && prop.tile.y === tile.y);
}

export function propsByTile(map: BattleMap): ReadonlyMap<number, PropKind> {
  return new Map(propsOf(map).map((prop) => [prop.tile.y * map.width + prop.tile.x, prop.kind]));
}

export function propFitsGround(kind: PropKind, wall: boolean, walkable: boolean): boolean {
  return propNeedsWall(kind) ? wall : walkable;
}
