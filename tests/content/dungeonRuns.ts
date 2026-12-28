import type { DungeonStep } from '../../src/core/fight/dungeonRun.ts';
import type { BattleMap, Tile } from '../../src/core/map/battleMap.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { BAT_CAVE_ROOMS, BLACK_SPRING_ROOMS, OLD_MINE_ROOMS } from './fixtures/dungeonRooms.ts';

function veinPart(vein: BattleMap, id: string, keep: (tile: Tile) => boolean): BattleMap {
  return { ...vein, id, foes: vein.foes.filter((foe) => keep(foe.tile)) };
}

export function withDungeonRooms(state: GameState): GameState {
  const vein = state.maps.map_blue_vein;
  const hall = BLACK_SPRING_ROOMS.find((room) => room.id === 'map_black_spring_hall');
  if (!vein || !hall) {
    throw new Error('missing dungeon maps');
  }
  const rooms: BattleMap[] = [
    ...BAT_CAVE_ROOMS,
    ...OLD_MINE_ROOMS,
    ...BLACK_SPRING_ROOMS,
    {
      ...hall,
      id: 'black_spring_old_buck',
      foes: hall.foes.filter((foe) => foe.template === 'monster_old_buck'),
    },
    veinPart(vein, 'vein_first_hall', (tile) => tile.x < 18 && tile.y < 8),
    veinPart(vein, 'vein_quartz_room', (tile) => tile.x >= 18 && tile.y < 9),
    veinPart(vein, 'vein_low_pools', (tile) => tile.x < 20 && tile.y >= 9 && tile.y < 16),
    veinPart(vein, 'vein_side_room', (tile) => tile.x >= 20 && tile.y >= 9 && tile.y < 16),
    veinPart(vein, 'vein_heart', (tile) => tile.y >= 16),
  ];
  return {
    ...state,
    maps: { ...state.maps, ...Object.fromEntries(rooms.map((room) => [room.id, room])) },
  };
}

export const DUNGEON_RUNS: Readonly<Record<string, readonly DungeonStep[]>> = {
  blackSpring: [
    { map: 'map_black_spring_mouth' },
    { map: 'black_spring_old_buck', partyAt: { x: 21, y: 10 } },
    { map: 'map_black_spring_well' },
  ],
  batCave: [
    { map: 'map_bat_cave_mouth' },
    { map: 'map_bat_cave_upper' },
    { map: 'map_bat_cave_lower', restAfter: true },
    { map: 'map_bat_cave_nest' },
  ],
  oldMine: [
    { map: 'map_old_mine_entrance' },
    { map: 'map_old_mine_galleries' },
    { map: 'map_old_mine_shaft' },
    { map: 'map_old_mine_foreman', restAfter: true },
    { map: 'map_old_mine_lake' },
  ],
  oldMineOrder: [
    { map: 'map_old_mine_entrance' },
    { map: 'map_old_mine_galleries' },
    { map: 'map_old_mine_shaft' },
    { map: 'map_old_mine_foreman', restAfter: true },
    { map: 'map_old_mine_lake_order' },
  ],
  blueVein: [
    { map: 'vein_first_hall' },
    { map: 'vein_quartz_room', partyAt: { x: 21, y: 4 }, restAfter: true },
    { map: 'vein_low_pools', partyAt: { x: 8, y: 12 } },
    { map: 'vein_side_room', partyAt: { x: 21, y: 12 } },
    { map: 'vein_heart', partyAt: { x: 8, y: 18 } },
  ],
};
