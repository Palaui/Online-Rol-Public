import { describe, expect, it } from 'vitest';
import { sampleWorld } from '../../../src/content/sampleWorld.ts';
import { restoreState } from '../../../src/core/save/save.ts';
import type { GameState } from '../../../src/core/state/gameState.ts';
import { reduce } from '../../../src/core/state/reduce.ts';
import { drainage } from '../../../src/core/world/drainage.ts';
import { generatedRivers, riverAt, withRiverFrom } from '../../../src/core/world/rivers.ts';
import {
  isWater,
  readWorldText,
  type WorldMap,
  worldFromText,
  worldTerrainAt,
  worldToText,
} from '../../../src/core/world/worldMap.ts';
import { testCampaign } from '../state/testCampaign.ts';

function valley(): WorldMap {
  const rows = Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 20 }, (__, x) => {
      if (x === 0 || x === 19 || y === 0 || y === 15) {
        return '~';
      }
      if (x === 12 && y >= 6 && y <= 7) {
        return 'o';
      }
      return x >= 15 && y >= 5 && y <= 10 ? '^' : '.';
    }).join(''),
  );
  return worldFromText({ name: 'Vall', rows });
}

const key = (cell: { x: number; y: number } | undefined) => (cell ? `${cell.x},${cell.y}` : '');

const ends = (world: WorldMap, river: { cells: readonly { x: number; y: number }[] }) => {
  const last = river.cells[river.cells.length - 1];
  return last ? isWater(worldTerrainAt(world, last)) : false;
};

describe('rivers and lakes (Mechanics 6.5)', () => {
  it('flow downhill from where they start until they reach water', () => {
    const world = withRiverFrom(valley(), { x: 16, y: 7 });
    const [river] = world.rivers;
    expect(river?.cells[0]).toEqual({ x: 16, y: 7 });
    expect(river && ends(world, river)).toBe(true);
    expect(withRiverFrom(world, { x: 0, y: 0 })).toBe(world);
  });

  it('join another river they meet, and are removed by touching them', () => {
    let world = withRiverFrom(valley(), { x: 17, y: 8 });
    world = withRiverFrom(world, { x: 16, y: 6 });
    const [first, second] = world.rivers;
    const last = second?.cells[second.cells.length - 1];
    expect(
      last &&
        (isWater(worldTerrainAt(world, last)) ||
          first?.cells.some((cell) => cell.x === last.x && cell.y === last.y)),
    ).toBe(true);
    const touched = first?.cells[1];
    expect(touched && riverAt(world, touched)?.id).toBeDefined();
  });

  it('are generated as a few networks whose branches join before the sea, one leaving every lake', () => {
    const world = valley();
    const rivers = generatedRivers(world, 3);
    expect(generatedRivers(world, 3)).toEqual(rivers);
    const mouths = new Set(
      rivers
        .filter((river) => {
          const last = river.cells.at(-1);
          return last && worldTerrainAt(world, last) === 'sea';
        })
        .map((river) => key(river.cells.at(-1))),
    );
    expect(mouths.size).toBeGreaterThan(0);
    expect(mouths.size).toBeLessThanOrEqual(3);
    const cells = new Set(rivers.flatMap((river) => river.cells.map(key)));
    expect(rivers.every((river) => ends(world, river) || cells.has(key(river.cells.at(-1))))).toBe(
      true,
    );
    expect(
      rivers.some((river) => river.cells[0] && worldTerrainAt(world, river.cells[0]) === 'lake'),
    ).toBe(true);
    expect(generatedRivers(world, 0)).toEqual([]);
  });

  it('flow into every lake and out of it', () => {
    const world = valley();
    const rivers = generatedRivers(world, 1);
    const lake = (cell: { x: number; y: number } | undefined) =>
      cell ? worldTerrainAt(world, cell) === 'lake' : false;
    expect(rivers.some((river) => lake(river.cells.at(-1)))).toBe(true);
    expect(rivers.some((river) => lake(river.cells[0]))).toBe(true);
  });

  it('start in the mountains and run down to the lower land', () => {
    const world = valley();
    const flow = drainage(world);
    const longest = [...generatedRivers(world, 3)].sort(
      (a, b) => b.cells.length - a.cells.length,
    )[0];
    const source = longest?.cells[0];
    expect(source && worldTerrainAt(world, source)).not.toBe('plains');
    const heights = (longest?.cells ?? []).map(
      (cell) => flow.height[cell.y * flow.width + cell.x] ?? 0,
    );
    expect(
      heights.every((height, index) => index === 0 || height <= (heights[index - 1] ?? 0)),
    ).toBe(true);
  });

  it('come and go with the world text, and old saves have none', () => {
    const world = sampleWorld();
    const read = readWorldText(worldToText(world));
    expect(typeof read === 'object' && worldFromText(read)).toEqual(world);
    const { world: current, ...rest } = testCampaign();
    const { rivers: _, ...oldWorld } = current;
    const restored = restoreState(
      JSON.stringify({ version: 21, state: { ...rest, world: oldWorld } }),
    );
    expect(restored?.world.rivers).toEqual([]);
  });

  it('are drawn and generated only by the master', () => {
    const master: GameState = { ...testCampaign(), profile: 'master', world: valley() };
    const drawn = reduce(master, { type: 'addRiver', tile: { x: 16, y: 7 } });
    expect(drawn.world.rivers).toHaveLength(1);
    const player = { ...master, profile: 'player' as const };
    expect(reduce(player, { type: 'addRiver', tile: { x: 16, y: 7 } })).toBe(player);
    expect(reduce(drawn, { type: 'generateRivers', count: 0 }).world.rivers).toEqual([]);
  });
});
