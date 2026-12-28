import { describe, expect, it } from 'vitest';
import { riverSinks } from '../../../src/core/world/rivers.ts';
import { worldFromText } from '../../../src/core/world/worldMap.ts';

const rows = Array.from({ length: 16 }, (_, y) => (y === 15 ? '~'.repeat(16) : '.'.repeat(16)));

describe('sinkholes (Mechanics 6.5)', () => {
  it('swallow a river that ends on land without joining another', () => {
    const world = worldFromText({
      name: 'Engolidor',
      rows,
      rivers: [
        [
          [2, 2],
          [3, 3],
          [4, 4],
        ],
        [
          [8, 10],
          [8, 11],
          [8, 12],
          [8, 13],
          [8, 14],
          [8, 15],
        ],
        [
          [6, 9],
          [7, 10],
          [8, 11],
        ],
      ],
    });
    const [sunk, toSea, joining] = world.rivers;
    expect(sunk && riverSinks(world, sunk)).toBe(true);
    expect(toSea && riverSinks(world, toSea)).toBe(false);
    expect(joining && riverSinks(world, joining)).toBe(false);
  });
});
