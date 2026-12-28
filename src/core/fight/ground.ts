import {
  type BattleMap,
  canWalk,
  type GroundKind,
  type Tile,
  terrainAt,
  tileKey,
} from '../map/battleMap.ts';

export const GROUND_ROUNDS = 2;
export const FIRE_DAMAGE = 3;

export function burning(map: BattleMap, tile: Tile): boolean {
  return map.scorched?.[tileKey(tile)]?.kind === 'fire';
}

export function withGround(
  map: BattleMap,
  tiles: readonly Tile[],
  kind: GroundKind,
  until: number,
): BattleMap {
  const marked = tiles.filter((tile) => canWalk(terrainAt(map, tile)));
  if (marked.length === 0) {
    return map;
  }
  return {
    ...map,
    scorched: {
      ...map.scorched,
      ...Object.fromEntries(marked.map((tile) => [tileKey(tile), { kind, until }])),
    },
  };
}

export function withGroundExpired(map: BattleMap, round: number): BattleMap {
  const marks = Object.entries(map.scorched ?? {});
  const kept = marks.filter(([, mark]) => mark.until >= round);
  if (kept.length === marks.length) {
    return map;
  }
  const { scorched: _, ...bare } = map;
  return kept.length > 0 ? { ...bare, scorched: Object.fromEntries(kept) } : bare;
}

export function withoutGround(map: BattleMap): BattleMap {
  if (!map.scorched) {
    return map;
  }
  const { scorched: _, ...bare } = map;
  return bare;
}
