import { describe, expect, it } from 'vitest';
import { samplePaths, samplePlaces, sampleWorld } from '../../src/content/sampleWorld.ts';
import { riverSinks } from '../../src/core/world/rivers.ts';
import { CELL_MINUTES, travelFits } from '../../src/core/world/travelTime.ts';
import { isLand, worldTerrainAt } from '../../src/core/world/worldMap.ts';

describe('the starting valley (Content)', () => {
  const world = sampleWorld();
  const places = Object.values(samplePlaces());

  it('puts every place on land', () => {
    expect(places.every((place) => isLand(worldTerrainAt(world, place.tile)))).toBe(true);
  });

  it('is about six hours across on foot', () => {
    const row = Array.from({ length: world.width }, (_, x) => worldTerrainAt(world, { x, y: 19 }));
    const floor = row.filter(
      (terrain) => terrain !== 'mountains' && terrain !== 'snow' && isLand(terrain),
    );
    expect((floor.length * CELL_MINUTES) / 60).toBeGreaterThan(5);
    expect((floor.length * CELL_MINUTES) / 60).toBeLessThan(7);
  });

  it('has a stream that ends in a small lake by the old mine and springs again to the sea', () => {
    expect(world.rivers.some((river) => riverSinks(world, river))).toBe(false);
    const stream = world.rivers.find(
      (river) => river.cells[0] && worldTerrainAt(world, river.cells[0]) === 'lake',
    );
    const end = stream?.cells.at(-1);
    expect(end && worldTerrainAt(world, end)).toBe('lake');
    const mine = places.find((place) => place.id === 'place_old_mine');
    expect(end && mine && Math.hypot(end.x - mine.tile.x, end.y - mine.tile.y)).toBeLessThan(3);
    const toSea = world.rivers.filter((river) => {
      const last = river.cells.at(-1);
      return last && worldTerrainAt(world, last) === 'sea';
    });
    expect(toSea).toHaveLength(1);
  });
});

describe('the places of the valley (Content)', () => {
  const places = samplePlaces();
  const paths = Object.values(samplePaths());

  it('keep every place on its own cell, more than a cell away from the others', () => {
    const list = Object.values(places);
    for (const place of list) {
      const near = list.filter(
        (other) =>
          other !== place &&
          Math.hypot(other.tile.x - place.tile.x, other.tile.y - place.tile.y) < 2,
      );
      expect([place.name, near]).toEqual([place.name, []]);
    }
  });

  it('join places by paths that take about as long as walking the cells between them', () => {
    for (const path of paths) {
      const from = places[path.from];
      const to = places[path.to];
      expect(from && to && travelFits(path.minutes)).toBe(true);
      if (from && to) {
        const walk = Math.hypot(from.tile.x - to.tile.x, from.tile.y - to.tile.y) * CELL_MINUTES;
        expect(path.minutes).toBeGreaterThanOrEqual(walk * 0.6);
        expect(path.minutes).toBeLessThanOrEqual(walk * 1.6);
      }
    }
  });

  it('leave every place reachable from Estanyol, and most of them to discover', () => {
    const reached = new Set(['place_riudarenes']);
    let grew = true;
    while (grew) {
      grew = false;
      for (const path of paths) {
        for (const [a, b] of [
          [path.from, path.to],
          [path.to, path.from],
        ] as const) {
          if (reached.has(a) && !reached.has(b)) {
            reached.add(b);
            grew = true;
          }
        }
      }
    }
    expect(reached.size).toBe(Object.keys(places).length);
    const hidden = Object.values(places).filter((place) => !place.discovered);
    expect(hidden.length).toBeGreaterThan(Object.keys(places).length / 2);
  });
});
