import {
  type BattleMap,
  canWalk,
  type Facing,
  facingStep,
  type Tile,
  terrainAt,
} from '../../core/map/battleMap.ts';

const FACING_ORDER: readonly Facing[] = ['down', 'right', 'left', 'up'];

export const FACING_ANGLES: Readonly<Record<Facing, number>> = {
  down: 0,
  left: 90,
  up: 180,
  right: 270,
};

export function mountedFacing(map: BattleMap, tile: Tile): Facing | null {
  return (
    FACING_ORDER.find((facing) => {
      const step = facingStep(facing);
      return canWalk(terrainAt(map, { x: tile.x + step.x, y: tile.y + step.y }));
    }) ?? null
  );
}
