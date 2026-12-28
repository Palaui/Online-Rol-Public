import { describe, expect, it } from 'vitest';
import { emptyWorld } from '../../src/core/world/worldMap.ts';
import { edgeShade } from '../../src/game/world/worldEdge.ts';

describe('the world’s misty edge (Art 1.4e)', () => {
  it('leaves the middle clear and swallows the very edge', () => {
    const world = emptyWorld('', 40, 40);
    expect(edgeShade(world, world.width / 2, world.height / 2)).toBe(0);
    expect(edgeShade(world, 0, world.height / 2)).toBe(1);
    expect(edgeShade(world, world.width, world.height)).toBe(1);
  });

  it('wobbles, so the edge is not a straight line', () => {
    const world = emptyWorld('', 40, 40);
    const shades = Array.from({ length: 40 }, (_, y) => edgeShade(world, 3, y + 5));
    expect(new Set(shades.map((shade) => shade.toFixed(2))).size).toBeGreaterThan(5);
  });
});
