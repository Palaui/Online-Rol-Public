import type { GameState } from '../state/gameState.ts';
import type { PlaceKind, WorldPath } from './places.ts';
import { type RoadPoint, roadNetwork } from './roads.ts';
import { type WorldTerrain, worldTerrainAt } from './worldMap.ts';

export const PATH_GROUNDS = ['road', 'field', 'mountain'] as const;
export type PathGround = (typeof PATH_GROUNDS)[number];

const SETTLED: readonly PlaceKind[] = ['city', 'village', 'castle', 'temple', 'tower'];
const TOWNS: readonly PlaceKind[] = ['city', 'village'];
const HIGH: readonly WorldTerrain[] = ['mountains', 'snow'];
const STEEP_SHARE = 1 / 3;

let shownKey = '';
let roads = new Map<string, RoadPoint[]>();

export function isPathGround(value: unknown): value is PathGround {
  return PATH_GROUNDS.some((ground) => ground === value);
}

function roadsOf(state: GameState): Map<string, RoadPoint[]> {
  const links = Object.values(state.paths).flatMap((path) => {
    const from = state.places[path.from];
    const to = state.places[path.to];
    return from && to
      ? [
          {
            id: path.id,
            from: from.tile,
            to: to.tile,
            major: SETTLED.includes(from.kind) && SETTLED.includes(to.kind),
          },
        ]
      : [];
  });
  const key = `${state.world.width}x${state.world.height}|${state.world.tiles}|${links
    .map((link) => `${link.id}:${link.from.x},${link.from.y}>${link.to.x},${link.to.y}`)
    .join(';')}`;
  if (key !== shownKey) {
    shownKey = key;
    roads = roadNetwork(state.world, links);
  }
  return roads;
}

export function workedOutGround(state: GameState, path: WorldPath): PathGround {
  const terrains = (roadsOf(state).get(path.id) ?? []).map((point) =>
    worldTerrainAt(state.world, { x: Math.floor(point.x), y: Math.floor(point.y) }),
  );
  const hills = terrains.filter((terrain) => terrain === 'hills').length;
  if (
    terrains.some((terrain) => terrain !== null && HIGH.includes(terrain)) ||
    (terrains.length > 0 && hills / terrains.length >= STEEP_SHARE)
  ) {
    return 'mountain';
  }
  const ends = [state.places[path.from], state.places[path.to]];
  return ends.some((place) => place && TOWNS.includes(place.kind)) ? 'road' : 'field';
}

export function groundOf(state: GameState, path: WorldPath): PathGround {
  return path.ground ?? workedOutGround(state, path);
}
