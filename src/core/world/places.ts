import { LONGEST_DESCRIPTION, nextId } from '../gems/editing.ts';
import type { MapStyle } from '../map/battleMap.ts';
import { LONGEST_MAP_NAME, type Tile } from '../map/battleMap.ts';
import { generateBattleMap, styleFor } from '../map/generator.ts';
import { mapFromText } from '../map/mapText.ts';
import type { GameState } from '../state/gameState.ts';
import type { PathGround } from './pathGround.ts';
import { isRegion, type Region, regionOf } from './regions.ts';
import { travelFits } from './travelTime.ts';
import { isLand, LONGEST_WORLD_NAME, worldTerrainAt } from './worldMap.ts';

export const PLACE_KINDS = [
  'city',
  'village',
  'castle',
  'dungeon',
  'mine',
  'ruins',
  'tower',
  'temple',
  'camp',
  'farm',
  'shrine',
  'well',
  'fold',
  'anchor',
] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export const LARGEST_REVEAL = 12;

export interface Place {
  readonly id: string;
  readonly name: string;
  readonly kind: PlaceKind;
  readonly tile: Tile;
  readonly description: string;
  readonly notes: string;
  readonly discovered: boolean;
  readonly maps: readonly string[];
  readonly sign?: PlaceSign;
  readonly region?: Region;
}

export interface WorldPath {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly minutes: number;
  readonly discovered: boolean;
  readonly hidden?: boolean;
  readonly ground?: PathGround;
}

export type PlaceDraft = Omit<Place, 'id' | 'tile' | 'maps'>;

export function isStop(place: Place): boolean {
  return place.maps.length === 0;
}

export const LONGEST_NOTES = 2000;
export const PLACE_SIGNS = ['danger', 'refuge', 'rumour'] as const;
export type PlaceSign = (typeof PLACE_SIGNS)[number];

export const SIGN_ICONS: Readonly<Record<PlaceSign, string>> = {
  danger: '☠',
  refuge: '🛡',
  rumour: '❔',
};

export function signFits(sign: unknown): boolean {
  return sign === undefined || PLACE_SIGNS.includes(sign as PlaceSign);
}

type PlaceProblem = 'name_missing' | 'description_too_long' | 'unknown_type' | 'unknown_sign';

export type PlaceAction =
  | { readonly type: 'addPlace'; readonly tile: Tile; readonly place: PlaceDraft }
  | { readonly type: 'savePlace'; readonly id: string; readonly place: PlaceDraft }
  | { readonly type: 'deletePlace'; readonly id: string }
  | {
      readonly type: 'addPath';
      readonly from: string;
      readonly to: string;
      readonly minutes: number;
    }
  | {
      readonly type: 'savePath';
      readonly id: string;
      readonly minutes: number;
      readonly discovered: boolean;
      readonly hidden?: boolean;
      readonly ground?: PathGround | null;
    }
  | { readonly type: 'deletePath'; readonly id: string }
  | { readonly type: 'revealZone'; readonly centre: Tile; readonly radius: number }
  | {
      readonly type: 'linkPlaceMap';
      readonly place: string;
      readonly map: string;
      readonly linked: boolean;
    }
  | { readonly type: 'generatePlaceMap'; readonly place: string; readonly seed: number };

export function placeProblems(draft: PlaceDraft): PlaceProblem[] {
  const name = draft.name.trim();
  return [
    ...(name.length === 0 || name.length > LONGEST_WORLD_NAME ? ['name_missing' as const] : []),
    ...(draft.description.length > LONGEST_DESCRIPTION || draft.notes.length > LONGEST_NOTES
      ? ['description_too_long' as const]
      : []),
    ...(PLACE_KINDS.includes(draft.kind) ? [] : ['unknown_type' as const]),
    ...(signFits(draft.sign) ? [] : ['unknown_sign' as const]),
  ];
}

export function placeAt(state: GameState, tile: Tile): Place | undefined {
  return Object.values(state.places).find(
    (place) => place.tile.x === tile.x && place.tile.y === tile.y,
  );
}

export function placeName(state: GameState, id: string | null | undefined): string {
  return (id && state.places[id]?.name) || '?';
}

export function pathSeen(state: GameState, path: WorldPath): boolean {
  return (
    path.discovered &&
    state.places[path.from]?.discovered === true &&
    state.places[path.to]?.discovered === true
  );
}

function joined(state: GameState, from: string, to: string): boolean {
  return Object.values(state.paths).some(
    (path) => (path.from === from && path.to === to) || (path.from === to && path.to === from),
  );
}

function add(state: GameState, tile: Tile, draft: PlaceDraft): GameState {
  if (placeProblems(draft).length > 0 || !isLand(worldTerrainAt(state.world, tile))) {
    return state;
  }
  if (placeAt(state, tile)) {
    return state;
  }
  const id = nextId(state.places, 'place');
  const place = { ...draft, id, tile, name: draft.name.trim(), maps: [] };
  return { ...state, places: { ...state.places, [id]: place } };
}

function save(state: GameState, id: string, draft: PlaceDraft): GameState {
  const place = state.places[id];
  if (!place || placeProblems(draft).length > 0) {
    return state;
  }
  const saved = {
    ...place,
    name: draft.name.trim(),
    kind: draft.kind,
    description: draft.description,
    notes: draft.notes,
    discovered: draft.discovered,
    region: isRegion(draft.region) ? draft.region : regionOf(place),
  };
  const { sign: _, ...plain } = saved;
  return {
    ...state,
    places: {
      ...state.places,
      [id]: draft.sign === undefined ? plain : { ...plain, sign: draft.sign },
    },
  };
}

function remove(state: GameState, id: string): GameState {
  const { [id]: removed, ...places } = state.places;
  if (!removed) {
    return state;
  }
  const paths = Object.fromEntries(
    Object.entries(state.paths).filter(([, path]) => path.from !== id && path.to !== id),
  );
  return { ...state, places, paths };
}

function addPath(state: GameState, from: string, to: string, minutes: number): GameState {
  if (from === to || !state.places[from] || !state.places[to] || !travelFits(minutes)) {
    return state;
  }
  if (joined(state, from, to)) {
    return state;
  }
  const id = nextId(state.paths, 'path');
  const path = { id, from, to, minutes, discovered: true };
  return { ...state, paths: { ...state.paths, [id]: path } };
}

function reveal(state: GameState, centre: Tile, radius: number): GameState {
  if (!Number.isInteger(radius) || radius < 1 || radius > LARGEST_REVEAL) {
    return state;
  }
  const inside = (tile: Tile) => (tile.x - centre.x) ** 2 + (tile.y - centre.y) ** 2 <= radius ** 2;
  const places = Object.fromEntries(
    Object.entries(state.places).map(([id, place]) => [
      id,
      inside(place.tile) ? { ...place, discovered: true } : place,
    ]),
  );
  const paths = Object.fromEntries(
    Object.entries(state.paths).map(([id, path]) => {
      const from = places[path.from];
      const to = places[path.to];
      const touches = (from && inside(from.tile)) || (to && inside(to.tile));
      return [id, touches ? { ...path, discovered: true } : path];
    }),
  );
  return { ...state, places, paths };
}

function withPlace(state: GameState, place: Place): GameState {
  return { ...state, places: { ...state.places, [place.id]: place } };
}

function link(state: GameState, id: string, map: string, linked: boolean): GameState {
  const place = state.places[id];
  if (!place || !(map in state.maps) || place.maps.includes(map) === linked) {
    return state;
  }
  const maps = linked ? [...place.maps, map] : place.maps.filter((each) => each !== map);
  return withPlace(state, { ...place, maps });
}

export function placeStyle(state: GameState, place: Place): MapStyle {
  return styleFor(place.kind, worldTerrainAt(state.world, place.tile));
}

function generate(state: GameState, id: string, seed: number): GameState {
  const place = state.places[id];
  if (!place || !Number.isInteger(seed)) {
    return state;
  }
  const mapId = nextId(state.maps, 'map');
  const name = `${place.name} ${place.maps.length + 1}`.slice(0, LONGEST_MAP_NAME);
  const map = mapFromText(mapId, generateBattleMap(placeStyle(state, place), seed, name));
  return withPlace(
    { ...state, maps: { ...state.maps, [mapId]: map } },
    { ...place, maps: [...place.maps, mapId] },
  );
}

export function reducePlaces(state: GameState, action: PlaceAction): GameState {
  switch (action.type) {
    case 'addPlace':
      return add(state, action.tile, action.place);
    case 'savePlace':
      return save(state, action.id, action.place);
    case 'deletePlace':
      return remove(state, action.id);
    case 'addPath':
      return addPath(state, action.from, action.to, action.minutes);
    case 'savePath': {
      const found = state.paths[action.id];
      if (!found || !travelFits(action.minutes)) {
        return state;
      }
      const { ground: _, ...unset } = found;
      const path =
        action.ground === undefined
          ? found
          : action.ground === null
            ? unset
            : { ...found, ground: action.ground };
      return {
        ...state,
        paths: {
          ...state.paths,
          [action.id]: {
            ...path,
            minutes: action.minutes,
            discovered: action.discovered,
            hidden: action.hidden ?? path.hidden,
          },
        },
      };
    }
    case 'deletePath': {
      const { [action.id]: removed, ...paths } = state.paths;
      return removed ? { ...state, paths } : state;
    }
    case 'revealZone':
      return reveal(state, action.centre, action.radius);
    case 'linkPlaceMap':
      return link(state, action.place, action.map, action.linked);
    case 'generatePlaceMap':
      return generate(state, action.place, action.seed);
  }
}

export function partyTile(state: GameState): Tile | null {
  const here = state.journey.place === null ? undefined : state.places[state.journey.place];
  return here?.tile ?? null;
}
