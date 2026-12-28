import { describe, expect, it } from 'vitest';
import type { BattleMap } from '../../../src/core/map/battleMap.ts';
import type { RoadEncounter } from '../../../src/core/map/roadEncounter.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import {
  fittingRoadMaps,
  pickedRoadMap,
  roadChance,
} from '../../../src/core/world/roadEncounters.ts';
import { isNight } from '../../../src/core/world/sun.ts';
import { MINUTES_PER_DAY, MINUTES_PER_HOUR } from '../../../src/core/world/travelTime.ts';
import { startedCampaign } from '../../content/startingParty.ts';

const DAY_ROAD: RoadEncounter = { when: 'day', roads: 'any', weight: 1, restDays: 2 };
const NIGHT_ROAD: RoadEncounter = { when: 'night', roads: 'wild', weight: 1, restDays: 0 };

function withRoads(mode: GameState['playMode'] = 'role'): GameState {
  const base = startedCampaign();
  const road = (id: string, encounter: RoadEncounter): BattleMap => ({
    ...(base.maps[id] ?? fail(id)),
    road: encounter,
  });
  return {
    ...base,
    profile: 'master',
    playMode: mode,
    places: Object.fromEntries(
      Object.entries(base.places).map(([id, place]) => [id, { ...place, discovered: true }]),
    ),
    maps: {
      ...Object.fromEntries(
        Object.entries(base.maps).map(([id, map]) => {
          const { road: _, ...plain } = map;
          return [id, plain];
        }),
      ),
      map_goat_meadow: road('map_goat_meadow', DAY_ROAD),
      map_tavern_cellar: road('map_tavern_cellar', NIGHT_ROAD),
    },
  };
}

function fail(id: string): never {
  throw new Error(`no ${id}`);
}

const TO_MILL = { type: 'travel', path: 'path_4' } as const;

describe('road encounters (answers 408 to 411, 421 to 424)', () => {
  it('are rare beside towns, likelier on wild roads and at night', () => {
    const state = withRoads();
    const near = state.paths.path_4 ?? fail('path_4');
    const wild = state.paths.path_9 ?? fail('path_9');
    expect(roadChance(state, near)).toBe(5);
    expect(roadChance(state, wild)).toBe(15);
    const night = { ...state, journey: { ...state.journey, time: 22 * MINUTES_PER_HOUR } };
    expect(isNight(night.journey.time)).toBe(true);
    expect(roadChance(night, wild)).toBe(20);
  });

  it('only offer the road maps that fit the hour and the road, weighted', () => {
    const state = withRoads();
    const near = state.paths.path_4 ?? fail('path_4');
    expect(fittingRoadMaps(state, near).map((map) => map.id)).toEqual(['map_goat_meadow']);
    const night = { ...state, journey: { ...state.journey, time: 23 * MINUTES_PER_HOUR } };
    expect(fittingRoadMaps(night, near)).toEqual([]);
    const wild = state.paths.path_9 ?? fail('path_9');
    expect(fittingRoadMaps(night, wild).map((map) => map.id)).toEqual(['map_tavern_cellar']);
    const two = [state.maps.map_goat_meadow, state.maps.map_tavern_cellar] as BattleMap[];
    expect(pickedRoadMap(two, 0.2)?.id).toBe('map_goat_meadow');
    expect(pickedRoadMap(two, 0.7)?.id).toBe('map_tavern_cellar');
  });

  it('in role play stop the party and let the master pick one, or none', () => {
    const state = withRoads();
    const missed = reduce(state, { ...TO_MILL, roll: 6, pick: 0 });
    expect(missed.journey.place).toBe('place_lake_mill');
    const stopped = reduce(state, { ...TO_MILL, roll: 5, pick: 0 });
    expect(stopped.journey.place).toBe('place_riudarenes');
    expect(stopped.journey.waylaid).toEqual({ path: 'path_4', offered: 'map_goat_meadow' });
    expect(reduce(stopped, { ...TO_MILL, roll: 99 })).toBe(stopped);
    const calm = reduce(stopped, { type: 'meetOnRoad', map: null });
    expect(calm.journey.place).toBe('place_lake_mill');
    expect(calm.journey.waylaid).toBeUndefined();
    expect(calm.fight).toBeNull();
    const met = reduce(stopped, { type: 'meetOnRoad', map: 'map_tavern_cellar' });
    expect(met.journey.place).toBe('place_lake_mill');
    expect(met.fight?.map).toBe('map_tavern_cellar');
    expect(met.fight?.exploring).toBe(true);
    expect(met.log.map((entry) => entry.kind)).toContain('waylaid');
  });

  it('in the videogame start the picked one at once, and rest for its days after', () => {
    const state = withRoads('videogame');
    const met = reduce(state, { ...TO_MILL, roll: 1, pick: 0 });
    expect(met.fight?.map).toBe('map_goat_meadow');
    expect(met.progress.roadMet?.map_goat_meadow).toBe(met.journey.time);
    const back = { ...met, fight: null };
    const near = back.paths.path_4 ?? fail('path_4');
    expect(fittingRoadMaps(back, near)).toEqual([]);
    const later = {
      ...back,
      journey: { ...back.journey, time: back.journey.time + 2 * MINUTES_PER_DAY },
    };
    expect(fittingRoadMaps(later, near).map((map) => map.id)).toEqual(['map_goat_meadow']);
  });

  it('can be turned off or forced by the master only', () => {
    const quiet = reduce(withRoads(), { type: 'quietRoads', quiet: true });
    expect(reduce(quiet, { ...TO_MILL, roll: 1, pick: 0 }).journey.place).toBe('place_lake_mill');
    const forced = reduce(withRoads(), { type: 'waylay' });
    expect(forced.journey.waylaid).toEqual({ path: null, offered: null });
    const opened = reduce(forced, { type: 'meetOnRoad', map: 'map_goat_meadow' });
    expect(opened.journey.place).toBe('place_riudarenes');
    expect(opened.fight?.map).toBe('map_goat_meadow');
    const player = { ...withRoads(), profile: 'player' as const };
    expect(reduce(player, { type: 'waylay' })).toBe(player);
  });

  it('are set from the map editor, and only with fitting values', () => {
    const state = withRoads();
    const set = reduce(state, { type: 'roadMap', map: 'map_mill_ground', road: DAY_ROAD });
    expect(set.maps.map_mill_ground?.road).toEqual(DAY_ROAD);
    expect(
      reduce(state, { type: 'roadMap', map: 'map_mill_ground', road: { ...DAY_ROAD, weight: 0 } }),
    ).toBe(state);
    expect(
      reduce(set, { type: 'roadMap', map: 'map_mill_ground', road: null }).maps.map_mill_ground
        ?.road,
    ).toBeUndefined();
  });
});

describe('road encounters on a longer route (review)', () => {
  const TO_CAVE = { type: 'travelTo', place: 'place_bat_cave' } as const;

  it('keeps the route after the master lets the party go on, and drops it when a map opens', () => {
    const stopped = reduce(withRoads(), { ...TO_CAVE, roll: 1, pick: 0 });
    expect(stopped.journey.waylaid?.path).toBe('path_8');
    const calm = reduce(stopped, { type: 'meetOnRoad', map: null });
    expect(calm.journey.place).toBe('place_old_bridge');
    expect(calm.journey.heading?.to).toBe('place_bat_cave');
    const met = reduce(stopped, { type: 'meetOnRoad', map: 'map_goat_meadow' });
    expect(met.fight?.map).toBe('map_goat_meadow');
    expect(met.journey.heading).toBeUndefined();
  });

  it('in the videogame opens the map without asking to go on', () => {
    const met = reduce(withRoads('videogame'), { ...TO_CAVE, roll: 1, pick: 0 });
    expect(met.fight?.map).toBe('map_goat_meadow');
    expect(met.journey.heading).toBeUndefined();
  });

  it('settles a stop left from role play when the game turns into a videogame', () => {
    const stopped = reduce(withRoads(), { ...TO_MILL, roll: 1, pick: 0 });
    const game = reduce(stopped, { type: 'setPlayMode', mode: 'videogame' });
    expect(game.journey.waylaid).toBeUndefined();
    expect(game.fight?.map).toBe('map_goat_meadow');
  });
});

describe('a vendor met on the road (answer 514 A)', () => {
  it('opens with the pieces drawn for that meeting', () => {
    const base = { ...startedCampaign(), profile: 'master' as const };
    const met = [{ type: 'waylay' }, { type: 'meetOnRoad', map: 'map_road_merchant' }] as const;
    const after = met.reduce<GameState>(reduce, base);
    const stock = after.maps.map_road_merchant?.vendors[0]?.stock ?? [];
    expect(after.fight?.map).toBe('map_road_merchant');
    expect(stock.filter((item) => item.drawn)).toHaveLength(3);
  });
});
