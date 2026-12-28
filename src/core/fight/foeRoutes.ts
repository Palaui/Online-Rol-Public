import type { Stride } from '../gems/gems.ts';
import {
  type BattleMap,
  canStand,
  chebyshev,
  footprint,
  keyTile,
  type Tile,
  tileKey,
} from '../map/battleMap.ts';
import { distanceField, type Field, inSight } from '../map/pathing.ts';
import { knownTraps, mapSeenBy } from '../map/secrets.ts';
import type { GameState } from '../state/gameState.ts';
import {
  type Fight,
  type Fighter,
  fighterSize,
  fighterTiles,
  isDown,
  nearestTile,
  occupiedTiles,
} from './fight.ts';

const CROWD_COST = 3;
const SHORE_SEARCH = 8;

export type Goal = { readonly targets: readonly Fighter[] } | { readonly tile: Tile };

export function knownFoes(
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
  foes: readonly Fighter[],
): Goal {
  if (fighter.side === 'party' || !fight.encounter) {
    return { targets: foes };
  }
  const seen = foes.filter((foe) =>
    inSight(map, nearestTile(fighter, foe.tile), nearestTile(foe, fighter.tile)),
  );
  if (seen.length > 0) {
    return { targets: seen };
  }
  return fighter.lastSeen ? { tile: fighter.lastSeen } : { targets: [] };
}

export function knowerOfFighter(fighter: Fighter): string | null {
  return fighter.source.kind === 'character' ? fighter.source.id : null;
}

export function mapFor(map: BattleMap, fighter: Fighter): BattleMap {
  return mapSeenBy(map, knowerOfFighter(fighter));
}

function besideTiles(target: Fighter, size: number): Tile[] {
  const theirs = fighterTiles(target);
  const taken = new Set(theirs.map(tileKey));
  const found = new Map<string, Tile>();
  for (const tile of theirs) {
    for (let dy = -size; dy <= 1; dy += 1) {
      for (let dx = -size; dx <= 1; dx += 1) {
        const spot = { x: tile.x + dx, y: tile.y + dy };
        const covered = footprint(spot, size);
        const touches = covered.some((each) => chebyshev(each, tile) <= 1);
        if (touches && covered.every((each) => !taken.has(tileKey(each)))) {
          found.set(tileKey(spot), spot);
        }
      }
    }
  }
  return [...found.values()];
}

function standingNear(map: BattleMap, target: Fighter, size: number, stride: Stride): Tile[] {
  const fits = (tile: Tile) => canStand(map, tile, size, stride);
  const beside = besideTiles(target, size);
  if (beside.some(fits)) {
    return beside;
  }
  const body = fighterTiles(target);
  for (let ring = 2; ring <= SHORE_SEARCH; ring += 1) {
    const found = new Map<string, Tile>();
    for (const part of body) {
      for (let dy = -ring; dy <= ring; dy += 1) {
        for (let dx = -ring; dx <= ring; dx += 1) {
          const spot = { x: part.x + dx, y: part.y + dy };
          const gap = Math.min(...body.map((each) => chebyshev(each, spot)));
          if (gap === ring && fits(spot)) {
            found.set(tileKey(spot), spot);
          }
        }
      }
    }
    if (found.size > 0) {
      return [...found.values()];
    }
  }
  return beside;
}

export function routeField(
  state: GameState,
  fight: Fight,
  map: BattleMap,
  fighter: Fighter,
  goal: Goal,
  stride: Stride,
  slack: number,
): Field {
  const size = fighterSize(fighter);
  const crowdedTiles = fight.fighters
    .filter(
      (other) => other.id !== fighter.id && other.side === fighter.side && !isDown(state, other),
    )
    .flatMap((other) => fighterTiles(other));
  const crowded = new Set(crowdedTiles.map(tileKey));
  const seen = mapFor(map, fighter);
  const blocked = [
    ...occupiedTiles(state, fight, fighter.id),
    ...knownTraps(map, knowerOfFighter(fighter)),
  ]
    .filter((key) => !crowded.has(key))
    .map(keyTile);
  const seeds =
    'tile' in goal
      ? [goal.tile]
      : goal.targets.flatMap((target) => standingNear(seen, target, size, stride));
  return distanceField(
    seen,
    seeds,
    { blocked, crowded: crowdedTiles, crowdCost: CROWD_COST },
    stride,
    size,
    { from: fighter.tile, slack },
  );
}
