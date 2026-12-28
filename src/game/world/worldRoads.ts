import type { Place, PlaceKind, WorldPath } from '../../core/world/places.ts';
import { type RoadPoint, roadNetwork } from '../../core/world/roads.ts';
import type { WorldMap } from '../../core/world/worldMap.ts';
import type { PaintedRoad } from './PaintedWorld.ts';

const SETTLED: readonly PlaceKind[] = ['city', 'village', 'castle', 'temple', 'tower'];

export function pointAlong(road: readonly RoadPoint[], share: number): RoadPoint {
  const lengths = road.slice(1).map((point, index) => {
    const before = road[index] ?? point;
    return Math.hypot(point.x - before.x, point.y - before.y);
  });
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let left = total * Math.min(1, Math.max(0, share));
  for (let index = 0; index < lengths.length; index += 1) {
    const length = lengths[index] ?? 0;
    const a = road[index];
    const b = road[index + 1];
    if (a && b && left <= length) {
      const part = length > 0 ? left / length : 0;
      return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
    }
    left -= length;
  }
  return road.at(-1) ?? { x: 0, y: 0 };
}

function major(from: Place, to: Place): boolean {
  return SETTLED.includes(from.kind) && SETTLED.includes(to.kind);
}

export class WorldRoads {
  private key = '';
  private roads = new Map<string, RoadPoint[]>();

  private network(
    world: WorldMap,
    paths: readonly WorldPath[],
    places: Readonly<Record<string, Place>>,
  ): Map<string, RoadPoint[]> {
    const links = paths.flatMap((path) => {
      const from = places[path.from];
      const to = places[path.to];
      return from && to
        ? [{ id: path.id, from: from.tile, to: to.tile, major: major(from, to) }]
        : [];
    });
    const key = `${world.width}x${world.height}|${world.tiles}|${links
      .map((link) => `${link.id}:${link.from.x},${link.from.y}>${link.to.x},${link.to.y}`)
      .join(';')}`;
    if (key !== this.key) {
      this.key = key;
      this.roads = roadNetwork(world, links);
    }
    return this.roads;
  }

  roadOf(
    world: WorldMap,
    paths: readonly WorldPath[],
    places: Readonly<Record<string, Place>>,
    path: WorldPath,
  ): readonly RoadPoint[] {
    return this.network(world, paths, places).get(path.id) ?? [];
  }

  between(
    world: WorldMap,
    paths: readonly WorldPath[],
    places: Readonly<Record<string, Place>>,
    from: string,
    to: string,
  ): readonly RoadPoint[] | null {
    const path = paths.find(
      (each) => (each.from === from && each.to === to) || (each.from === to && each.to === from),
    );
    const road = path ? this.network(world, paths, places).get(path.id) : undefined;
    if (!path || !road || road.length < 2) {
      return null;
    }
    return path.from === from ? road : [...road].reverse();
  }

  painted(
    world: WorldMap,
    paths: readonly WorldPath[],
    places: Readonly<Record<string, Place>>,
    shown: (path: WorldPath) => boolean,
  ): PaintedRoad[] {
    const roads = this.network(world, paths, places);
    return paths.flatMap((path) => {
      const from = places[path.from];
      const to = places[path.to];
      const points = roads.get(path.id);
      if (!from || !to || !points || !shown(path)) {
        return [];
      }
      return [{ id: path.id, points, major: major(from, to) }];
    });
  }
}
