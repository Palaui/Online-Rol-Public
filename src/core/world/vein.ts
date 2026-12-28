import { type MapExit, type Tile, tileKey } from '../map/battleMap.ts';
import type { GameState } from '../state/gameState.ts';
import type { Place } from './places.ts';

export const VEIN_HOME = 'map_vein_home';
export const VEIN_HOME_MAPS: readonly string[] = [
  'map_vein_home_cellar',
  VEIN_HOME,
  'map_vein_home_upper',
  'map_vein_home_top',
];

export function inVeinHome(state: GameState): boolean {
  return state.fight?.exploring === true && VEIN_HOME_MAPS.includes(state.fight.map);
}

export type VeinAction = { readonly type: 'shutVein'; readonly shut: boolean };

export function veinHearts(exits: readonly MapExit[]): Tile[] {
  const veins = new Set(exits.filter((exit) => exit.vein).map((exit) => tileKey(exit.tile)));
  const used = new Set<string>();
  const hearts: Tile[] = [];
  const sorted = exits
    .filter((exit) => exit.vein)
    .map((exit) => exit.tile)
    .sort((a, b) => a.y - b.y || a.x - b.x);
  for (const tile of sorted) {
    const block = [
      tile,
      { x: tile.x + 1, y: tile.y },
      { x: tile.x, y: tile.y + 1 },
      { x: tile.x + 1, y: tile.y + 1 },
    ];
    const keys = block.map(tileKey);
    if (keys.every((key) => veins.has(key) && !used.has(key))) {
      hearts.push(tile);
      for (const key of keys) {
        used.add(key);
      }
    }
  }
  return hearts;
}

function veinOpen(state: GameState): boolean {
  return state.journey.veinShut !== true && VEIN_HOME in state.maps;
}

function isAnchor(place: Place | undefined): place is Place {
  return place?.kind === 'anchor' && place.maps.includes(VEIN_HOME);
}

export function veinAnchors(state: GameState): Place[] {
  return Object.values(state.places).filter((place) => isAnchor(place) && place.discovered);
}

function placeOfMap(state: GameState, map: string): Place | undefined {
  return Object.values(state.places).find((place) => place.maps.includes(map));
}

export function anchorPathsNear(state: GameState, map: string): string[] {
  const here = placeOfMap(state, map);
  if (!here || map === VEIN_HOME) {
    return [];
  }
  return Object.values(state.paths)
    .filter((path) => {
      const other = path.from === here.id ? path.to : path.to === here.id ? path.from : null;
      return other !== null && isAnchor(state.places[other]);
    })
    .map((path) => path.id);
}

export function withAnchorsFound(state: GameState, map: string): GameState {
  const ways = anchorPathsNear(state, map);
  const here = placeOfMap(state, map);
  if (ways.length === 0 || !here) {
    return state;
  }
  const places = { ...state.places };
  const paths = { ...state.paths };
  for (const id of ways) {
    const path = state.paths[id];
    const anchor = path && places[path.from === here.id ? path.to : path.from];
    if (path && anchor) {
      paths[id] = { ...path, discovered: true };
      places[anchor.id] = { ...anchor, discovered: true };
    }
  }
  return { ...state, places, paths };
}

export function veinLeads(state: GameState, from: string): boolean {
  return from === VEIN_HOME
    ? veinAnchors(state).length > 0
    : anchorPathsNear(state, from).length > 0;
}

export function withPartyOut(state: GameState, anchor?: string): GameState {
  const anchors = veinAnchors(state);
  const chosen = anchor === undefined ? anchors[0] : anchors.find((each) => each.id === anchor);
  return chosen
    ? { ...state, fight: null, journey: { ...state.journey, place: chosen.id } }
    : state;
}

export function mayEnterVein(state: GameState, map: string): boolean {
  return map !== VEIN_HOME || state.profile === 'master' || veinOpen(state);
}

export function reduceVein(state: GameState, action: VeinAction): GameState {
  if (state.profile !== 'master') {
    return state;
  }
  const { veinShut: _, ...journey } = state.journey;
  return { ...state, journey: action.shut ? { ...journey, veinShut: true } : journey };
}
