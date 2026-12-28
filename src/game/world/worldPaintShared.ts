import type { PlaceKind } from '../../core/world/places.ts';
import type { RoadPoint } from '../../core/world/roads.ts';
import type { WorldMap, WorldTerrain } from '../../core/world/worldMap.ts';
import { Terrain, waveHash } from '../../core/world/worldRelief.ts';

export const CELL_PIXELS = 64;

export const SUB = 6;

export const SQUARE_PIXELS = CELL_PIXELS / SUB;

export const LOCAL_STEP_MILLISECONDS = 12;

export const ROAD_CLEARING = 0.14;

export function pick<T>(list: readonly T[], x: number, y: number, salt: number): T {
  return list[Math.floor(waveHash(x, y, salt) * list.length) % list.length] as T;
}

export class Squares {
  readonly world: WorldMap;
  private readonly terrain: Terrain;

  constructor(world: WorldMap) {
    this.world = world;
    this.terrain = new Terrain(world);
  }

  terrainAt(squareX: number, squareY: number): WorldTerrain {
    return this.terrain.terrainAtPoint((squareX + 0.5) / SUB, (squareY + 0.5) / SUB);
  }

  mountainAt(x: number, y: number): number {
    return this.terrain.mountainAt(x, y);
  }

  fogAt(x: number, y: number): number {
    return this.terrain.fogAt(this.terrain.warp(x, y));
  }

  mistAt(x: number, y: number): number {
    return Math.max(this.terrain.depthAt(x, y), this.terrain.moistureAt(x, y) * 0.5);
  }
}

export interface Point {
  readonly x: number;
  readonly y: number;
}

export type SiteKind = PlaceKind | 'outcrop';

export interface Site {
  readonly kind: SiteKind;
  readonly tile: { readonly x: number; readonly y: number };
}

export const FARMED: readonly SiteKind[] = ['city', 'village', 'castle', 'farm'];

export function nearPlace(places: readonly Site[], x: number, y: number, reach: number): boolean {
  return places.some((place) => Math.hypot(place.tile.x + 0.5 - x, place.tile.y + 0.5 - y) < reach);
}

export interface PaintedRoad {
  readonly id: string;
  readonly points: readonly RoadPoint[];
  readonly major: boolean;
}
