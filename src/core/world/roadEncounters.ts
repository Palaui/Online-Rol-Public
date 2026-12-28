import { voters } from '../decisions/decisions.ts';
import type { BattleMap } from '../map/battleMap.ts';
import type { RoadKind } from '../map/roadEncounter.ts';
import { restocked } from '../shops/travellingStock.ts';
import type { Action } from '../state/actions.ts';
import type { GameState } from '../state/gameState.ts';
import type { WorldPath } from './places.ts';
import { fitsDayPart, isNight } from './sun.ts';
import { MINUTES_PER_DAY } from './travelTime.ts';

const NEAR_CHANCE = 5;
const WILD_CHANCE = 15;
const NIGHT_CHANCE = 5;
const TOWNS = ['city', 'village'];

export interface Waylaid {
  readonly path: string | null;
  readonly offered: string | null;
}

export type RoadAction =
  | { readonly type: 'waylay' }
  | { readonly type: 'meetOnRoad'; readonly map: string | null }
  | { readonly type: 'quietRoads'; readonly quiet: boolean };

export interface RoadDice {
  readonly roll?: number;
  readonly pick?: number;
}

export function roadKind(state: GameState, path: WorldPath): Exclude<RoadKind, 'any'> {
  const ends = [state.places[path.from], state.places[path.to]];
  return ends.some((place) => place && TOWNS.includes(place.kind)) ? 'near' : 'wild';
}

export function roadChance(state: GameState, path: WorldPath): number {
  const base = roadKind(state, path) === 'near' ? NEAR_CHANCE : WILD_CHANCE;
  return base + (isNight(state.journey.time) ? NIGHT_CHANCE : 0);
}

function rested(state: GameState, map: BattleMap): boolean {
  const met = state.progress.roadMet?.[map.id];
  const days = map.road?.restDays ?? 0;
  return met === undefined || state.journey.time - met >= days * MINUTES_PER_DAY;
}

export function roadMaps(state: GameState): BattleMap[] {
  return Object.values(state.maps)
    .filter((map) => map.road !== undefined)
    .sort((a, b) => a.name.localeCompare(b.name, 'ca'));
}

export function fittingRoadMaps(state: GameState, path: WorldPath | null): BattleMap[] {
  const kind = path ? roadKind(state, path) : null;
  return roadMaps(state).filter((map) => {
    const road = map.road;
    return (
      road !== undefined &&
      road.weight > 0 &&
      fitsDayPart(road.when, state.journey.time) &&
      (road.roads === 'any' || kind === null || road.roads === kind) &&
      rested(state, map)
    );
  });
}

export function pickedRoadMap(maps: readonly BattleMap[], pick: number): BattleMap | null {
  const total = maps.reduce((sum, map) => sum + (map.road?.weight ?? 0), 0);
  let left = Math.min(Math.max(pick, 0), 0.999999) * total;
  for (const map of maps) {
    left -= map.road?.weight ?? 0;
    if (left < 0) {
      return map;
    }
  }
  return null;
}

function withWaylaid(state: GameState, waylaid: Waylaid | null): GameState {
  const { waylaid: _, ...journey } = state.journey;
  return { ...state, journey: waylaid ? { ...journey, waylaid } : journey };
}

export function waylaidOnPath(state: GameState, path: WorldPath, dice: RoadDice): GameState | null {
  if (state.journey.quiet || dice.roll === undefined || dice.roll > roadChance(state, path)) {
    return null;
  }
  const offered = pickedRoadMap(fittingRoadMaps(state, path), dice.pick ?? 0);
  if (!offered) {
    return null;
  }
  return withWaylaid(state, { path: path.id, offered: offered.id });
}

type Play = (state: GameState, action: Action) => GameState;

function meet(state: GameState, mapId: string | null, play: Play): GameState {
  const waylaid = state.journey.waylaid;
  if (!waylaid) {
    return state;
  }
  const calm = withWaylaid(state, null);
  const travelled = waylaid.path ? play(calm, { type: 'travel', path: waylaid.path }) : calm;
  const map = mapId ? travelled.maps[mapId] : undefined;
  if (!map?.road) {
    const heading = state.journey.heading;
    return heading && travelled.journey.place !== heading.to
      ? { ...travelled, journey: { ...travelled.journey, heading: { to: heading.to, votes: {} } } }
      : travelled;
  }
  const fresh: GameState = {
    ...travelled,
    maps: {
      ...travelled.maps,
      [map.id]: {
        ...map,
        found: {},
        sprung: [],
        vendors: map.vendors.map((vendor) => restocked(travelled, vendor, map.id)),
      },
    },
    progress: {
      ...travelled.progress,
      wonMaps: travelled.progress.wonMaps.filter((each) => each !== map.id),
      roadMet: { ...travelled.progress.roadMet, [map.id]: travelled.journey.time },
    },
  };
  return play(fresh, {
    type: 'startFight',
    map: map.id,
    characters: voters(fresh),
    monsters: [],
    exploring: true,
  });
}

export function settledForVideogame(state: GameState, play: Play): GameState {
  const waylaid = state.journey.waylaid;
  return state.playMode === 'videogame' && waylaid ? meet(state, waylaid.offered, play) : state;
}

export function reduceRoads(state: GameState, action: RoadAction, play: Play): GameState {
  if (state.profile !== 'master') {
    return state;
  }
  switch (action.type) {
    case 'quietRoads': {
      const { quiet: _, ...journey } = state.journey;
      return { ...state, journey: action.quiet ? { ...journey, quiet: true } : journey };
    }
    case 'waylay':
      return state.fight || state.journey.waylaid
        ? state
        : withWaylaid(state, { path: null, offered: null });
    case 'meetOnRoad':
      return meet(state, action.map, play);
  }
}
