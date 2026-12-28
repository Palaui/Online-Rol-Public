import type { Tile } from '../map/battleMap.ts';
import type { GameState } from '../state/gameState.ts';

export function withPlacesFound(state: GameState, places: readonly string[]): GameState {
  const hidden = places.filter((id) => state.places[id] && !state.places[id]?.discovered);
  if (hidden.length === 0) {
    return state;
  }
  const shown = new Set(hidden);
  const known = (id: string) => shown.has(id) || (state.places[id]?.discovered ?? false);
  return {
    ...state,
    places: Object.fromEntries(
      Object.entries(state.places).map(([id, place]) => [
        id,
        shown.has(id) ? { ...place, discovered: true } : place,
      ]),
    ),
    paths: Object.fromEntries(
      Object.entries(state.paths).map(([id, path]) => {
        const opens =
          (shown.has(path.from) || shown.has(path.to)) && known(path.from) && known(path.to);
        return [id, opens ? { ...path, discovered: true } : path];
      }),
    ),
  };
}

function seenFrom(state: GameState, place: string): string[] {
  return Object.values(state.paths)
    .filter((path) => !path.hidden && (path.from === place || path.to === place))
    .map((path) => (path.from === place ? path.to : path.from));
}

export function withSurroundings(state: GameState, place: string): GameState {
  const found = withPlacesFound(state, seenFrom(state, place));
  const open = Object.values(found.paths).filter(
    (path) =>
      !path.hidden &&
      !path.discovered &&
      (path.from === place || path.to === place) &&
      found.places[path.from]?.discovered === true &&
      found.places[path.to]?.discovered === true,
  );
  if (open.length === 0) {
    return found;
  }
  return {
    ...found,
    paths: {
      ...found.paths,
      ...Object.fromEntries(open.map((path) => [path.id, { ...path, discovered: true }])),
    },
  };
}

const PASSING_REACH = 3;

function reachFromLine(point: Tile, from: Tile, to: Tile): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = dx * dx + dy * dy;
  const along =
    length === 0
      ? 0
      : Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length));
  return Math.hypot(point.x - (from.x + along * dx), point.y - (from.y + along * dy));
}

function passedBy(state: GameState, from: string, to: string): string[] {
  const start = state.places[from]?.tile;
  const end = state.places[to]?.tile;
  if (!start || !end) {
    return [];
  }
  const onARoad = (id: string) =>
    Object.values(state.paths).some((path) => !path.hidden && (path.from === id || path.to === id));
  return Object.values(state.places)
    .filter(
      (place) =>
        !place.discovered &&
        onARoad(place.id) &&
        reachFromLine(place.tile, start, end) <= PASSING_REACH,
    )
    .map((place) => place.id);
}

export function withPassedBy(state: GameState, from: string, to: string): GameState {
  return withPlacesFound(state, passedBy(state, from, to));
}
