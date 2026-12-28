import { describe, expect, it } from 'vitest';
import { type BattleMap, emptyMap } from '../../../src/core/map/battleMap.ts';
import { stepsBetween, WALK_STEP_MILLISECONDS } from '../../../src/core/map/pathing.ts';

function mapOf(rows: readonly string[]): BattleMap {
  const width = rows[0]?.length ?? 0;
  return { ...emptyMap('map_test', 'Prova', width, rows.length), tiles: rows.join('') };
}

describe('a token walks its path tile by tile (Season 26, answer 821 A)', () => {
  it('goes around a wall one tile at a time instead of gliding through it', () => {
    const map = mapOf(['.....', '.###.', '.....']);
    const steps = stepsBetween(map, { x: 0, y: 1 }, { x: 4, y: 1 });
    expect(steps).toHaveLength(6);
    expect(steps.at(-1)).toEqual({ x: 4, y: 1 });
    for (const [index, tile] of steps.entries()) {
      const before = index === 0 ? { x: 0, y: 1 } : steps[index - 1];
      expect(Math.abs(tile.x - (before?.x ?? 0)) + Math.abs(tile.y - (before?.y ?? 0))).toBe(1);
      expect(tile.y === 1 && tile.x > 0 && tile.x < 4).toBe(false);
    }
    expect(WALK_STEP_MILLISECONDS).toBe(200);
  });

  it('has nothing to walk when it stays, and goes straight when no path is found', () => {
    const map = mapOf(['..#..']);
    expect(stepsBetween(map, { x: 0, y: 0 }, { x: 0, y: 0 })).toEqual([]);
    expect(stepsBetween(map, { x: 0, y: 0 }, { x: 4, y: 0 })).toEqual([{ x: 4, y: 0 }]);
  });
});
