import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../../src/content/sampleCampaign.ts';
import type { Tile } from '../../../src/core/map/battleMap.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import { takeExit } from '../../../src/core/state/fightPlaces.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { restProblem } from '../../../src/core/world/rests.ts';

const enter = (state: GameState, map: string): GameState =>
  reduce(state, {
    type: 'startFight',
    map,
    characters: ['character_greta'],
    monsters: [],
    exploring: true,
  });

const standing = (state: GameState, tile: Tile): GameState =>
  state.fight
    ? {
        ...state,
        fight: {
          ...state.fight,
          fighters: state.fight.fighters.map((each) =>
            each.side === 'party' ? { ...each, tile } : each,
          ),
        },
      }
    : state;

const through = (state: GameState, tile: Tile): GameState => {
  const fight = state.fight;
  const greta = fight?.fighters.find((each) => each.side === 'party');
  if (!fight || !greta) {
    throw new Error('no party');
  }
  const there = standing(state, tile);
  return takeExit(there, there.fight ?? fight, greta.id, tile);
};

const mine = (): GameState => {
  const state = sampleCampaign();
  const greta = state.characters.character_greta;
  if (!greta) {
    throw new Error('no Greta');
  }
  return {
    ...state,
    profile: 'master',
    journey: { ...state.journey, place: 'place_old_mine' },
    characters: { ...state.characters, character_greta: { ...greta, wounds: 2 } },
  };
};

const MINE_ROOM = { x: 32, y: 2 };
const TO_LAKE = { x: 34, y: 26 };
const TO_MINE = { x: 16, y: 0 };

describe('dungeon rest rooms last the whole run (Marc 757 A)', () => {
  it('keeps a used rest room used after going down to the lake and back', () => {
    const inside = standing(enter(mine(), 'map_old_mine'), MINE_ROOM);
    const rested = reduce(inside, { type: 'rest', rest: 'short', force: false });
    expect(rested).not.toBe(inside);
    const lake = through(rested, TO_LAKE);
    expect(lake.fight?.map).toBe('map_old_mine_lake');
    expect(restProblem(lake, 'short', false)).toBe('no_rest_room');
    const back = standing(through(lake, TO_MINE), MINE_ROOM);
    expect(back.fight?.map).toBe('map_old_mine');
    expect(restProblem(back, 'short', false)).toBe('room_used');
  });

  it('lets each rest room of a dungeon be used once in the same run', () => {
    const state = mine();
    const lakeMap = state.maps.map_old_mine_lake;
    if (!lakeMap) {
      throw new Error('no lake');
    }
    const twoRooms = {
      ...state,
      maps: {
        ...state.maps,
        map_old_mine_lake: { ...lakeMap, rest: { x: 15, y: 1, width: 3, height: 2 } },
      },
    };
    const inside = standing(enter(twoRooms, 'map_old_mine'), MINE_ROOM);
    const rested = reduce(inside, { type: 'rest', rest: 'short', force: false });
    const lake = standing(through(rested, TO_LAKE), { x: 16, y: 1 });
    expect(restProblem(lake, 'short', false)).toBeNull();
    const again = reduce(lake, { type: 'rest', rest: 'short', force: false });
    expect(again.fight?.restRooms).toEqual(['map_old_mine', 'map_old_mine_lake']);
    expect(restProblem(again, 'short', false)).toBe('room_used');
  });

  it('turns an old save that rested in the room into a used room', () => {
    const inside = standing(enter(mine(), 'map_old_mine'), MINE_ROOM);
    const { restRooms: _, ...fight } = inside.fight ?? {};
    const old = { ...inside, fight: { ...fight, rested: true } };
    const restored = restoreState(JSON.stringify({ version: 72, state: old }));
    expect(restored?.fight?.restRooms).toEqual(['map_old_mine']);
  });
});
