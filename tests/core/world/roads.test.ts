import { describe, expect, it } from 'vitest';
import { roadBetween, roadMiddle, roadNetwork } from '../../../src/core/world/roads.ts';
import { emptyWorld, type WorldMap } from '../../../src/core/world/worldMap.ts';

function lakeBetween(): WorldMap {
  const rows = Array.from({ length: 12 }, (_, y) =>
    Array.from({ length: 12 }, (_, x) => (x >= 4 && x <= 7 && y >= 2 && y <= 8 ? 'o' : '.')).join(
      '',
    ),
  );
  return { ...emptyWorld('Llac', 12, 12), tiles: rows.join('') };
}

describe('world roads (Art 2)', () => {
  it('runs from place to place around a lake instead of through it', () => {
    const world = lakeBetween();
    const road = roadBetween(world, { x: 1, y: 5 }, { x: 10, y: 5 });
    expect(road[0]).toEqual({ x: 1.5, y: 5.5 });
    expect(road.at(-1)).toEqual({ x: 10.5, y: 5.5 });
    const wet = road.filter(
      (point) => point.x > 4.2 && point.x < 7.8 && point.y > 2.2 && point.y < 8.8,
    );
    expect(wet).toEqual([]);
  });

  it('finds the middle of the road for its travel time', () => {
    const middle = roadMiddle([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
    ]);
    expect(middle).toEqual({ x: 2, y: 0 });
  });
});

describe('the road network (Art 2)', () => {
  it('lets a later road follow an earlier one instead of running beside it', () => {
    const world = { ...emptyWorld('Plana', 20, 12), tiles: '.'.repeat(240) };
    const roads = roadNetwork(world, [
      { id: 'a', from: { x: 1, y: 6 }, to: { x: 18, y: 5 }, major: true },
      { id: 'b', from: { x: 1, y: 6 }, to: { x: 18, y: 7 }, major: false },
    ]);
    const first = roads.get('a') ?? [];
    const second = roads.get('b') ?? [];
    const shared = second.filter((point) =>
      first.some((other) => Math.hypot(other.x - point.x, other.y - point.y) < 0.2),
    );
    expect(shared.length).toBeGreaterThan(second.length / 2);
  });
});
