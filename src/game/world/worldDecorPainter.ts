import { DECOR_CATALOGUE } from '../../content/decorCatalogue.ts';
import type { DecorPiece } from '../../core/map/decor.ts';
import type { Place } from '../../core/world/places.ts';
import { worldTerrainAt } from '../../core/world/worldMap.ts';
import { waveHash } from '../../core/world/worldRelief.ts';
import {
  nearPlace,
  type PaintedRoad,
  pick,
  ROAD_CLEARING,
  type Site,
  type SiteKind,
  type Squares,
  SUB,
} from './worldPaintShared.ts';

const WIDTHS = new Map(DECOR_CATALOGUE.map((entry) => [entry.key, entry.w]));

const BROADLEAF = [1, 2, 3].flatMap((n) => [
  `trees-tree-top-down-broadleaf-large-green-${n}`,
  `trees-tree-top-down-broadleaf-medium-green-${n}`,
]);

const CONIFER = [1, 2, 3].flatMap((n) => [
  `trees-tree-top-down-coniferous-large-green-${n}`,
  `trees-tree-top-down-coniferous-small-green-${n}`,
]);

const BUSHES = ['forest-bush-2-green-1', 'forest-bush-3-green-3', 'forest-bush-4-green-2'];

const ROOFS = ['basic-roof-premade-8x6', 'basic-roof-thatch-6x4', 'basic-roof-thatch-6x4-shaded'];

const TENTS = ['camp-canvas-tent-1', 'camp-canvas-tent-3'];

const STONES = ['forest-mossy-boulder-6-green-1', 'forest-mossy-boulder-8-green-1'];

const RUINS = ['broken-wall-stone-a-straight-broken-1', 'broken-wall-stone-b-straight-broken-2'];

const WALL = 'basic-wall-stone-8x2';

const TOWER_SECTORS = 4;

function sized(piece: string, squares: number): number {
  return squares / (WIDTHS.get(piece) ?? 1);
}

interface Bit {
  readonly piece: string;
  readonly dx: number;
  readonly dy: number;
  readonly cells: number;
  readonly angle: number;
}

function ring(
  pieces: readonly string[],
  count: number,
  reach: number,
  cells: number,
  salt: number,
): Bit[] {
  return Array.from({ length: count }, (_, index) => {
    const turn = (index / count) * Math.PI * 2 + waveHash(index, salt, 51) * 0.8;
    const out = reach * (0.55 + waveHash(index, salt, 53) * 0.45);
    return {
      piece: pieces[index % pieces.length] ?? pieces[0] ?? '',
      dx: Math.cos(turn) * out,
      dy: Math.sin(turn) * out,
      cells,
      angle: Math.round(waveHash(index, salt, 52) * 50) - 25,
    };
  });
}

function walled(size: number, cells: number): Bit[] {
  const half = size / 2;
  return [
    { piece: WALL, dx: 0, dy: -half, cells: size, angle: 0 },
    { piece: WALL, dx: 0, dy: half, cells: size, angle: 180 },
    { piece: WALL, dx: -half, dy: 0, cells: size, angle: 90 },
    { piece: WALL, dx: half, dy: 0, cells: size, angle: -90 },
    { piece: ROOFS[0] ?? '', dx: 0, dy: 0, cells, angle: 0 },
  ];
}

export function landmarks(terrain: Squares, places: readonly Place[]): Site[] {
  const { world } = terrain;
  const sites: Site[] = [];
  const at = (x: number, y: number) => worldTerrainAt(world, { x, y });
  const clear = (x: number, y: number, reach: number) =>
    [...places, ...sites].every((each) => Math.hypot(each.tile.x - x, each.tile.y - y) >= reach);
  for (let y = 1; y < world.height - 1; y += 1) {
    for (let x = 1; x < world.width - 1; x += 1) {
      const kind = at(x, y);
      const chance = waveHash(x, y, 111);
      if (kind === 'plains' && chance < 0.05 && clear(x, y, 3)) {
        sites.push({ kind: 'farm', tile: { x, y } });
      } else if (kind === 'hills' && chance < 0.14 && clear(x, y, 2)) {
        sites.push({ kind: 'outcrop', tile: { x, y } });
      }
    }
  }
  const best = new Map<
    number,
    { readonly x: number; readonly y: number; readonly score: number }
  >();
  const cx = world.width / 2;
  const cy = world.height / 2;
  for (let y = 1; y < world.height - 1; y += 1) {
    for (let x = 1; x < world.width - 1; x += 1) {
      const around = [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)];
      const edge =
        at(x, y) === 'mountains' &&
        around.some((each) => each === 'forest' || each === 'hills' || each === 'plains') &&
        around.every((each) => each !== 'fog' && each !== 'sea');
      if (!edge || !clear(x, y, 4)) {
        continue;
      }
      const sector =
        Math.floor(((Math.atan2(y - cy, x - cx) + Math.PI) / (Math.PI * 2)) * TOWER_SECTORS) %
        TOWER_SECTORS;
      const score = waveHash(x, y, 117);
      if ((best.get(sector)?.score ?? -1) < score) {
        best.set(sector, { x, y, score });
      }
    }
  }
  for (const spot of best.values()) {
    if (clear(spot.x, spot.y, 4)) {
      sites.push({ kind: 'tower', tile: { x: spot.x, y: spot.y } });
    }
  }
  return sites;
}

function vignette(place: Site): Bit[] {
  const salt = place.tile.x * 31 + place.tile.y;
  switch (place.kind) {
    case 'city':
      return ring(ROOFS, 12, 0.5, 0.26, salt);
    case 'village':
      return ring(ROOFS, 8, 0.38, 0.24, salt);
    case 'castle':
      return walled(0.56, 0.3);
    case 'temple':
      return walled(0.4, 0.24);
    case 'tower':
      return walled(0.5, 0.36);
    case 'camp':
      return ring(TENTS, 3, 0.2, 0.2, salt);
    case 'ruins':
      return ring(RUINS, 5, 0.22, 0.22, salt);
    case 'mine':
    case 'dungeon':
      return ring(STONES, 6, 0.26, 0.2, salt);
    case 'farm':
      return ring(ROOFS, 2, 0.14, 0.3, salt);
    case 'shrine':
      return ring(STONES, 3, 0.12, 0.12, salt);
    case 'anchor':
      return ring(STONES, 3, 0.14, 0.14, salt);
    case 'well':
      return ring(STONES, 4, 0.1, 0.1, salt);
    case 'fold':
      return ring(BUSHES, 4, 0.18, 0.12, salt);
    case 'outcrop':
      return ring(STONES, 4, 0.16, 0.16, salt);
  }
}

export const HOLES: readonly SiteKind[] = ['mine', 'dungeon'];

function nearRoad(roads: readonly PaintedRoad[], x: number, y: number): boolean {
  return roads.some((road) =>
    road.points.some(
      (point) => Math.abs(point.x - x) < ROAD_CLEARING && Math.abs(point.y - y) < ROAD_CLEARING,
    ),
  );
}

export function worldDecor(
  terrain: Squares,
  places: readonly Site[],
  roads: readonly PaintedRoad[],
): DecorPiece[] {
  const { world } = terrain;
  const decor: DecorPiece[] = [];
  const add = (
    piece: string,
    x: number,
    y: number,
    squares: number,
    angle: number,
    layer: DecorPiece['layer'],
  ) =>
    decor.push({
      id: `decor_${decor.length + 1}`,
      piece,
      centreX: x,
      centreY: y,
      angle,
      scale: sized(piece, squares),
      flip: angle % 2 === 0,
      layer,
    });
  for (let y = 0; y < world.height * SUB; y += 1) {
    for (let x = 0; x < world.width * SUB; x += 1) {
      if (
        nearPlace(places, (x + 0.5) / SUB, (y + 0.5) / SUB, 0.75) ||
        nearRoad(roads, (x + 0.5) / SUB, (y + 0.5) / SUB)
      ) {
        continue;
      }
      const kind = terrain.terrainAt(x, y);
      const chance = waveHash(x, y, 61);
      const angle = Math.round(waveHash(x, y, 62) * 360) - 180;
      const jx = x + 0.2 + waveHash(x, y, 63) * 0.6;
      const jy = y + 0.2 + waveHash(x, y, 64) * 0.6;
      const per = 1 / (SUB * SUB);
      if (kind === 'forest' && chance < 13 * per) {
        const rock = terrain.mountainAt(x / SUB, y / SUB);
        const piece = pick(rock > 0.2 || waveHash(x, y, 65) < 0.25 ? CONIFER : BROADLEAF, x, y, 66);
        add(piece, jx, jy, (0.3 + waveHash(x, y, 67) * 0.16) * SUB, angle, 'over');
      } else if (kind === 'plains' && chance < 0.3 * per) {
        add(pick(BROADLEAF, x, y, 68), jx, jy, 0.27 * SUB, angle, 'over');
      } else if (kind === 'hills' && chance < 1.2 * per) {
        add(pick([...BUSHES, ...CONIFER], x, y, 69), jx, jy, 0.22 * SUB, angle, 'over');
      } else if (kind === 'swamp' && chance < 2 * per) {
        add(pick(BUSHES, x, y, 70), jx, jy, 0.16 * SUB, angle, 'object');
      } else if (
        kind === 'mountains' &&
        terrain.mountainAt(x / SUB, y / SUB) < 0.72 &&
        chance < 4 * per
      ) {
        add(pick(CONIFER, x, y, 71), jx, jy, (0.2 + waveHash(x, y, 72) * 0.1) * SUB, angle, 'over');
      }
    }
  }
  for (const place of places) {
    for (const bit of vignette(place)) {
      add(
        bit.piece,
        (place.tile.x + 0.5 + bit.dx) * SUB,
        (place.tile.y + 0.5 + bit.dy) * SUB,
        bit.cells * SUB,
        bit.angle,
        'object',
      );
    }
  }
  return decor;
}
