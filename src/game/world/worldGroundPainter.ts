import type Phaser from 'phaser';
import type { BattleMap } from '../../core/map/battleMap.ts';
import type { ReliefImages } from '../../core/online/protocol.ts';
import type { RoadPoint } from '../../core/world/roads.ts';
import type { WorldMap, WorldTerrain } from '../../core/world/worldMap.ts';
import { reliefSteps, type WorldRelief, waveHash } from '../../core/world/worldRelief.ts';
import {
  CELL_PIXELS,
  FARMED,
  LOCAL_STEP_MILLISECONDS,
  nearPlace,
  type PaintedRoad,
  type Point,
  pick,
  type Site,
  type Squares,
  SUB,
} from './worldPaintShared.ts';

const FLOORS: Readonly<Record<WorldTerrain, string>> = {
  sea: '.',
  lake: '.',
  plains: 'g',
  forest: 'g',
  hills: 'g',
  mountains: 'd',
  desert: 'a',
  snow: 'w',
  swamp: 'm',
  fog: '.',
};

const FIELD_COLOURS = [0xc2b670, 0x91a85c, 0xa38c62, 0xb5a967, 0x86a057];

const HEDGE = 0x5d6b33;

export const HOLE = 0x1d1a18;

const SHORE_INK = 0x2f4a58;

const SHORE_FOAM = 0xd9eef2;

const ROAD_DIRT = 0xc9ad7c;

const ROAD_EDGE = 0x7d6443;

const ROAD_VERGE = 0x5e6b3a;

const ROAD_MAJOR = 0.095;

const ROAD_MINOR = 0.045;

export function pseudoMap(terrain: Squares, places: readonly Site[]): BattleMap {
  const { world } = terrain;
  const width = world.width * SUB;
  const height = world.height * SUB;
  let tiles = '';
  let floors = '';
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const kind = terrain.terrainAt(x, y);
      const water = kind === 'sea' || kind === 'lake';
      const settled = nearPlace(places, (x + 0.5) / SUB, (y + 0.5) / SUB, 0.3);
      tiles += '.';
      floors += water ? 'g' : settled ? 'd' : FLOORS[kind];
    }
  }
  return {
    id: 'world',
    name: 'world',
    style: 'plains',
    width,
    height,
    tiles,
    floors,
    foes: [],
    vendors: [],
    people: [],
    exits: [],
    secrets: [],
    found: {},
    sprung: [],
  };
}

function trace(graphics: Phaser.GameObjects.Graphics, shape: readonly Point[]): void {
  graphics.beginPath();
  shape.forEach((point, index) => {
    if (index === 0) {
      graphics.moveTo(point.x, point.y);
    } else {
      graphics.lineTo(point.x, point.y);
    }
  });
  graphics.closePath();
}

function fill(
  graphics: Phaser.GameObjects.Graphics,
  shape: readonly Point[],
  colour: number,
  alpha = 1,
): void {
  graphics.fillStyle(colour, alpha);
  trace(graphics, shape);
  graphics.fillPath();
}

export function paintFields(
  graphics: Phaser.GameObjects.Graphics,
  terrain: Squares,
  places: readonly Site[],
): void {
  for (const place of places.filter((each) => FARMED.includes(each.kind))) {
    const count = place.kind === 'city' ? 16 : place.kind === 'farm' ? 6 : 11;
    const spread = place.kind === 'farm' ? 0.5 : 0.9;
    for (let index = 0; index < count; index += 1) {
      const turn = waveHash(index, place.tile.x, 91) * Math.PI * 2;
      const reach = 0.3 + waveHash(index, place.tile.y, 92) * spread;
      const cx = place.tile.x + 0.5 + Math.cos(turn) * reach;
      const cy = place.tile.y + 0.5 + Math.sin(turn) * reach;
      const kind = terrain.terrainAt(Math.floor(cx * SUB), Math.floor(cy * SUB));
      if (kind !== 'plains' && kind !== 'hills') {
        continue;
      }
      const grow = place.kind === 'farm' ? 1.5 : 1;
      const w = (0.16 + waveHash(index, 1, 93) * 0.2) * CELL_PIXELS * grow;
      const h = (0.1 + waveHash(index, 2, 94) * 0.14) * CELL_PIXELS * grow;
      const angle = turn + (waveHash(index, 3, 95) - 0.5) * 0.6;
      const corner = (sx: number, sy: number) => ({
        x: cx * CELL_PIXELS + Math.cos(angle) * sx - Math.sin(angle) * sy,
        y: cy * CELL_PIXELS + Math.sin(angle) * sx + Math.cos(angle) * sy,
      });
      const shape = [
        corner(-w / 2, -h / 2),
        corner(w / 2, -h / 2),
        corner(w / 2, h / 2),
        corner(-w / 2, h / 2),
      ];
      fill(graphics, shape, pick(FIELD_COLOURS, index, place.tile.x, 96), 0.7);
      graphics.lineStyle(Math.max(1, CELL_PIXELS * 0.012), HEDGE, 0.55);
      trace(graphics, shape);
      graphics.strokePath();
    }
  }
}

export function localRelief(world: WorldMap): Promise<WorldRelief> {
  return new Promise((resolve) => {
    const steps = reliefSteps(world);
    const next = () => {
      const started = performance.now();
      for (;;) {
        const step = steps.next();
        if (step.done) {
          resolve(step.value);
          return;
        }
        if (performance.now() - started > LOCAL_STEP_MILLISECONDS) {
          setTimeout(next, 0);
          return;
        }
      }
    };
    setTimeout(next, 0);
  });
}

export type AskRelief = (() => Promise<ReliefImages>) | undefined;

function strokeLine(
  graphics: Phaser.GameObjects.Graphics,
  points: readonly RoadPoint[],
  width: number,
  colour: number,
  alpha: number,
): void {
  const [first, ...rest] = points;
  if (!first) {
    return;
  }
  graphics.lineStyle(width, colour, alpha);
  graphics.beginPath();
  graphics.moveTo(first.x * CELL_PIXELS, first.y * CELL_PIXELS);
  for (const point of rest) {
    graphics.lineTo(point.x * CELL_PIXELS, point.y * CELL_PIXELS);
  }
  graphics.strokePath();
}

function pairsOf(line: readonly number[]): RoadPoint[] {
  const points: RoadPoint[] = [];
  for (let index = 0; index + 1 < line.length; index += 2) {
    points.push({ x: line[index] ?? 0, y: line[index + 1] ?? 0 });
  }
  return points;
}

export function paintShores(
  graphics: Phaser.GameObjects.Graphics,
  shores: readonly (readonly number[])[],
): void {
  for (const shore of shores) {
    const points = pairsOf(shore);
    strokeLine(graphics, points, CELL_PIXELS * 0.07, SHORE_FOAM, 0.35);
    strokeLine(graphics, points, CELL_PIXELS * 0.022, SHORE_INK, 0.7);
  }
}

export function paintRoads(
  graphics: Phaser.GameObjects.Graphics,
  roads: readonly PaintedRoad[],
): void {
  for (const road of roads) {
    const width = CELL_PIXELS * (road.major ? ROAD_MAJOR : ROAD_MINOR);
    strokeLine(graphics, road.points, width * 1.9, ROAD_VERGE, 0.35);
  }
  for (const road of roads) {
    const width = CELL_PIXELS * (road.major ? ROAD_MAJOR : ROAD_MINOR);
    strokeLine(graphics, road.points, width * 1.3, ROAD_EDGE, 0.45);
    strokeLine(graphics, road.points, width, ROAD_DIRT, 1);
  }
}
