import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { type Tile, terrainAt } from '../../src/core/map/battleMap.ts';
import type { Action } from '../../src/core/state/actions.ts';
import type { GameState } from '../../src/core/state/gameState.ts';
import { reduce } from '../../src/core/state/reduce.ts';
import { VEIN_HOME, veinHearts } from '../../src/core/world/vein.ts';

const play = (state: GameState, ...actions: Action[]) => actions.reduce(reduce, state);
const near = (a: Tile, b: Tile) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= 1;

function exploring(map: string): GameState {
  const base = { ...sampleCampaign(), profile: 'master' as const };
  return play(base, {
    type: 'startFight',
    map,
    characters: [Object.keys(base.characters)[0] ?? ''],
    monsters: [],
    exploring: true,
  });
}

function through(state: GameState, stair: Tile): GameState {
  const beside = [
    { x: stair.x + 1, y: stair.y },
    { x: stair.x - 1, y: stair.y },
    { x: stair.x, y: stair.y + 1 },
    { x: stair.x, y: stair.y - 1 },
  ];
  for (const to of beside) {
    const moved = play(state, { type: 'moveFighter', fighter: 'fighter_1', to, free: true });
    if (moved.fight?.fighters[0]?.tile.x === to.x && moved.fight.fighters[0].tile.y === to.y) {
      return play(moved, { type: 'takeExit', fighter: 'fighter_1', tile: stair });
    }
  }
  return state;
}

describe('the Racó de la Vena (Content 2.0)', () => {
  const home = sampleCampaign().maps[VEIN_HOME];

  it('has a heart of four vein stones in the hall', () => {
    expect(home && veinHearts(home.exits)).toHaveLength(1);
  });

  it('joins every stair and hatch to its twin on the other floor', () => {
    const stairs = (home?.exits ?? []).filter((exit) => exit.to !== null);
    expect(stairs.map((exit) => exit.to).sort()).toEqual([
      'map_vein_home_cellar',
      'map_vein_home_cellar',
      'map_vein_home_upper',
      'map_vein_home_upper',
    ]);
    for (const stair of stairs) {
      const there = through(exploring(VEIN_HOME), stair.tile);
      expect([stair.id, there.fight?.map]).toEqual([stair.id, stair.to]);
      const landed = there.fight?.fighters[0]?.tile ?? { x: -9, y: -9 };
      expect([stair.id, near(landed, stair.tile)]).toEqual([stair.id, true]);
      const back = through(there, stair.tile);
      expect([stair.id, back.fight?.map]).toEqual([stair.id, VEIN_HOME]);
    }
  });

  it('gives the four players’ bedrooms the same thirty squares, whatever their shape (answer 589)', () => {
    const maps = sampleCampaign().maps;
    const bedrooms = [
      { map: 'map_vein_home_upper', inside: { x: 12, y: 18 } },
      { map: 'map_vein_home_upper', inside: { x: 31, y: 18 } },
      { map: 'map_vein_home_top', inside: { x: 12, y: 17 } },
      { map: 'map_vein_home_top', inside: { x: 31, y: 18 } },
    ];
    for (const { map, inside } of bedrooms) {
      const floor = maps[map];
      if (!floor) {
        throw new Error(`no ${map}`);
      }
      const seen = new Set<string>();
      const open: Tile[] = [inside];
      while (open.length > 0) {
        const tile = open.pop() ?? inside;
        const key = `${tile.x},${tile.y}`;
        if (seen.has(key) || terrainAt(floor, tile) !== 'floor') {
          continue;
        }
        seen.add(key);
        open.push(
          { x: tile.x + 1, y: tile.y },
          { x: tile.x - 1, y: tile.y },
          { x: tile.x, y: tile.y + 1 },
          { x: tile.x, y: tile.y - 1 },
        );
      }
      expect([map, inside, seen.size]).toEqual([map, inside, 30]);
    }
  });
});
