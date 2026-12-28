import { describe, expect, it } from 'vitest';
import { emptyWorld, type WorldMap } from '../../../src/core/world/worldMap.ts';
import { RELIEF_PER_CELL, reliefDigest, worldRelief } from '../../../src/core/world/worldRelief.ts';

function valley(): WorldMap {
  const base = emptyWorld('Vall', 16, 16);
  const rows = Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 16 }, (_, x) => {
      if (x < 2 || x > 13 || y < 2 || y > 13) {
        return '^';
      }
      return x >= 9 && x <= 11 && y >= 9 && y <= 11 ? 'o' : '.';
    }).join(''),
  );
  return {
    ...base,
    tiles: rows.join(''),
    rivers: [
      {
        id: 'river_1',
        cells: [3, 4, 5, 6, 7, 8, 9].map((x) => ({ x, y: x })),
      },
    ],
  };
}

const alphaAt = (pixels: Uint8ClampedArray, width: number, x: number, y: number) =>
  pixels[(Math.floor(y * RELIEF_PER_CELL) * width + Math.floor(x * RELIEF_PER_CELL)) * 4 + 3] ?? 0;
const blueAt = (pixels: Uint8ClampedArray, width: number, x: number, y: number) => {
  const at = (Math.floor(y * RELIEF_PER_CELL) * width + Math.floor(x * RELIEF_PER_CELL)) * 4;
  return (pixels[at + 2] ?? 0) - (pixels[at] ?? 0);
};

describe('the painted world relief (Art 2)', () => {
  it('paints the lake and the river into one water, and leaves the meadow dry', () => {
    const world = valley();
    const relief = worldRelief(world);
    expect([relief.width, relief.height]).toEqual([16 * RELIEF_PER_CELL, 16 * RELIEF_PER_CELL]);
    expect(blueAt(relief.under, relief.width, 10.5, 10.5)).toBeGreaterThan(40);
    expect(blueAt(relief.under, relief.width, 6.5, 6.5)).toBeGreaterThan(40);
    expect(blueAt(relief.under, relief.width, 5.5, 11.5)).toBeLessThan(0);
    expect(alphaAt(relief.top, relief.width, 0.5, 0.5)).toBeGreaterThan(200);
    expect(alphaAt(relief.top, relief.width, 6.5, 11.5)).toBe(0);
  });

  it('is known by a digest that changes only with the terrain or the rivers', () => {
    const world = valley();
    expect(reliefDigest(world)).toBe(reliefDigest({ ...world, name: 'Una altra' }));
    expect(reliefDigest(world)).not.toBe(reliefDigest({ ...world, rivers: [] }));
  });
});
