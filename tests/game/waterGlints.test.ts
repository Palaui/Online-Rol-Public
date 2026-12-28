import { describe, expect, it } from 'vitest';
import { sampleCampaign } from '../../src/content/sampleCampaign.ts';
import { isWater, worldTerrainAt } from '../../src/core/world/worldMap.ts';
import { reliefDigest } from '../../src/core/world/worldRelief.ts';
import { glintAt, waterGlints } from '../../src/game/world/waterGlints.ts';

describe('glints on the world map’s water (answer 614 A)', () => {
  const world = sampleCampaign().world;

  it('puts a few dozen glints on lakes and rivers only, always in the same places', () => {
    const glints = waterGlints(world);
    expect(glints.length).toBeGreaterThan(10);
    expect(glints.length).toBeLessThanOrEqual(70);
    const rivers = new Set(
      world.rivers.flatMap((river) => river.cells.map((c) => `${c.x},${c.y}`)),
    );
    for (const glint of glints) {
      const tile = { x: Math.floor(glint.x), y: Math.floor(glint.y) };
      expect(isWater(worldTerrainAt(world, tile)) || rivers.has(`${tile.x},${tile.y}`)).toBe(true);
    }
    expect(waterGlints(world)).toEqual(glints);
  });

  it('flashes briefly and stays dark the rest of the time', () => {
    const values = Array.from({ length: 400 }, (_, at) => glintAt(at * 16, 0.4));
    expect(Math.max(...values)).toBeLessThanOrEqual(1);
    expect(values.filter((value) => value === 0).length).toBeGreaterThan(150);
    expect(values.filter((value) => value > 0.5).length).toBeLessThan(120);
  });

  it('are placed again when water is painted or a river moves, even on a world of the same size', () => {
    const painted = {
      ...world,
      tiles: `${world.tiles[0] === '~' ? '.' : '~'}${world.tiles.slice(1)}`,
    };
    expect(reliefDigest(painted)).not.toBe(reliefDigest(world));
    const [river, ...rest] = world.rivers;
    const moved = river
      ? { ...world, rivers: [{ ...river, cells: river.cells.slice(1) }, ...rest] }
      : world;
    expect(reliefDigest(moved)).not.toBe(reliefDigest(world));
  });
});
