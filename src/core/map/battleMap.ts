import type { HomeRoom } from '../home/homeLevels.ts';
import type { MapDevice } from './devices.ts';
import type { RoadEncounter } from './roadEncounter.ts';
export const TERRAINS = ['floor', 'wall', 'water', 'difficult', 'door'] as const;
export type Terrain = (typeof TERRAINS)[number];

export const TERRAIN_CODES: Readonly<Record<Terrain, string>> = {
  floor: '.',
  wall: '#',
  water: '~',
  difficult: ',',
  door: '+',
};

import type { Stride } from '../gems/gems.ts';
import type { Vendor } from '../shops/shops.ts';
import type { NewPiece } from '../state/actions.ts';
import type { DecorPiece } from './decor.ts';
import type { Person } from './people.ts';
import { type MapProp, type PropKind, propFitsGround, propNeedsWall, propsOf } from './props.ts';

export const MAP_STYLES = [
  'plains',
  'forest',
  'rocks',
  'desert',
  'snow',
  'swamp',
  'cave',
  'mine',
  'dungeon',
  'castle',
  'town',
] as const;
export type MapStyle = (typeof MAP_STYLES)[number];
export const PLAIN_MAP_STYLE: MapStyle = 'dungeon';

export const TERRAIN_BY_CODE: Readonly<Record<string, Terrain>> = Object.fromEntries(
  TERRAINS.map((terrain) => [TERRAIN_CODES[terrain], terrain]),
);

export const SMALLEST_SIDE = 5;
export const LARGEST_SIDE = 48;
export const LONGEST_MAP_NAME = 40;
export const FACINGS = ['up', 'right', 'down', 'left'] as const;
export type Facing = (typeof FACINGS)[number];

const STEPS: Readonly<Record<Facing, Tile>> = {
  up: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

export function facingStep(facing: Facing): Tile {
  return STEPS[facing];
}

export function facingToward(from: Tile, to: Tile, otherwise: Facing): Facing {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) {
    return otherwise;
  }
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'right' : 'left';
  }
  return dy > 0 ? 'down' : 'up';
}

export interface PlacedFoe {
  readonly template: string;
  readonly tile: Tile;
  readonly facing: Facing;
  readonly hidden?: number;
}

interface HomeStation {
  readonly room: HomeRoom;
  readonly tile: Tile;
}

export interface RestRoom {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function inRestRoom(map: BattleMap, tile: Tile): boolean {
  const room = map.rest;
  return (
    room !== undefined &&
    tile.x >= room.x &&
    tile.y >= room.y &&
    tile.x < room.x + room.width &&
    tile.y < room.y + room.height
  );
}

export interface BattleMap {
  readonly id: string;
  readonly name: string;
  readonly style: MapStyle;
  readonly width: number;
  readonly height: number;
  readonly tiles: string;
  readonly foes: readonly PlacedFoe[];
  readonly vendors: readonly Vendor[];
  readonly people: readonly Person[];
  readonly exits: readonly MapExit[];
  readonly secrets: readonly Secret[];
  readonly props?: readonly MapProp[];
  readonly decor?: readonly DecorPiece[];
  readonly floors?: string;
  readonly found: Readonly<Record<string, readonly string[]>>;
  readonly sprung: readonly string[];
  readonly explored?: string;
  readonly roam?: boolean;
  readonly rest?: RestRoom;
  readonly road?: RoadEncounter;
  readonly below?: MapBelow;
  readonly devices?: readonly MapDevice[];
  readonly scorched?: Readonly<Record<string, GroundMark>>;
  readonly sheltered?: true;
  readonly entry?: Tile;
  readonly stations?: readonly HomeStation[];
}

const GROUND_KINDS = ['rubble', 'fire', 'ice', 'smoke'] as const;
export type GroundKind = (typeof GROUND_KINDS)[number];

export function isGroundKind(value: unknown): value is GroundKind {
  return GROUND_KINDS.includes(value as GroundKind);
}

export interface GroundMark {
  readonly kind: GroundKind;
  readonly until: number;
}

export interface MapBelow {
  readonly map: string;
  readonly x: number;
  readonly y: number;
}

export function isMapBelow(value: unknown): value is MapBelow {
  const { map, x, y } = (value ?? {}) as Record<string, unknown>;
  return (
    typeof map === 'string' &&
    [x, y].every(
      (each) =>
        typeof each === 'number' && Number.isInteger(each) && each >= 0 && each <= LARGEST_SIDE,
    )
  );
}

export interface MapExit {
  readonly id: string;
  readonly tile: Tile;
  readonly to: string | null;
  readonly hidden?: number;
  readonly vein?: true;
  readonly needs?: string;
}

export const SECRET_KINDS = ['door', 'lever', 'hanging', 'trap', 'chest', 'mark', 'book'] as const;

export const TRAP_KINDS = ['spikes', 'wire', 'plate'] as const;
export type TrapKind = (typeof TRAP_KINDS)[number];
export const DISARM_WAYS = ['near', 'lever', 'shot'] as const;
export type DisarmWay = (typeof DISARM_WAYS)[number];

export function isTrapKind(value: unknown): value is TrapKind {
  return TRAP_KINDS.includes(value as TrapKind);
}

export function isDisarmWay(value: unknown): value is DisarmWay {
  return DISARM_WAYS.includes(value as DisarmWay);
}

export const LORE_STYLES = [
  'plaque',
  'stone',
  'sign',
  'grave',
  'statue',
  'carving',
  'decor',
] as const;
export type LoreStyle = (typeof LORE_STYLES)[number];

export function isLoreStyle(value: unknown): value is LoreStyle {
  return LORE_STYLES.includes(value as LoreStyle);
}
export type SecretKind = (typeof SECRET_KINDS)[number];

export interface Secret {
  readonly id: string;
  readonly kind: SecretKind;
  readonly tile: Tile;
  readonly difficulty: number;
  readonly damage: number;
  readonly size: number;
  readonly links: readonly string[];
  readonly contents: readonly NewPiece[];
  readonly text?: string;
  readonly teaches?: BookLesson;
  readonly style?: LoreStyle;
  readonly trap?: TrapKind;
  readonly disarm?: DisarmWay;
  readonly hold?: boolean;
}

export interface BookLesson {
  readonly family: string;
  readonly upTo: number;
}

export interface Tile {
  readonly x: number;
  readonly y: number;
}

export type MapProblem = 'bad_text' | 'name_missing' | 'size_out_of_range' | 'unknown_terrain';

export function chebyshev(from: Tile, to: Tile): number {
  return Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y));
}

export function tileKey(tile: Tile): string {
  return `${tile.x},${tile.y}`;
}

export function keyTile(key: string): Tile {
  const [x = 0, y = 0] = key.split(',').map(Number);
  return { x, y };
}

export function terrainAt(map: BattleMap, tile: Tile): Terrain | null {
  if (tile.x < 0 || tile.y < 0 || tile.x >= map.width || tile.y >= map.height) {
    return null;
  }
  const terrain = TERRAIN_BY_CODE[map.tiles[tile.y * map.width + tile.x] ?? ''] ?? null;
  const mark = terrain === 'floor' ? map.scorched?.[`${tile.x},${tile.y}`] : undefined;
  return mark && mark.kind !== 'fire' ? 'difficult' : terrain;
}

export function canWalk(terrain: Terrain | null): boolean {
  return terrain !== null && terrain !== 'wall' && terrain !== 'water';
}

export function footprint(tile: Tile, size: number): Tile[] {
  if (size === 1) {
    return [tile];
  }
  return Array.from({ length: size * size }, (_, index) => ({
    x: tile.x + (index % size),
    y: tile.y + Math.floor(index / size),
  }));
}

export function canStand(map: BattleMap, tile: Tile, size: number, stride: Stride): boolean {
  if (size === 1) {
    return canPass(terrainAt(map, tile), stride);
  }
  return footprint(tile, size).every((each) => canPass(terrainAt(map, each), stride));
}

function canPass(terrain: Terrain | null, stride: Stride): boolean {
  return (
    canWalk(terrain) || ((stride === 'flying' || stride === 'swimming') && terrain === 'water')
  );
}

export function sizeFits(width: number, height: number): boolean {
  return [width, height].every(
    (side) => Number.isInteger(side) && side >= SMALLEST_SIDE && side <= LARGEST_SIDE,
  );
}

export function emptyMap(id: string, name: string, width: number, height: number): BattleMap {
  return {
    id,
    name,
    style: PLAIN_MAP_STYLE,
    width,
    height,
    tiles: TERRAIN_CODES.floor.repeat(width * height),
    foes: [],
    vendors: [],
    people: [],
    exits: [],
    secrets: [],
    found: {},
    sprung: [],
  };
}

export function withTerrain(map: BattleMap, tile: Tile, terrain: Terrain): BattleMap {
  if (terrainAt(map, tile) === null) {
    return map;
  }
  const index = tile.y * map.width + tile.x;
  const tiles = map.tiles.slice(0, index) + TERRAIN_CODES[terrain] + map.tiles.slice(index + 1);
  const elsewhere = <T extends { readonly tile: Tile }>(each: T) =>
    tileKey(each.tile) !== tileKey(tile);
  const foes = canWalk(terrain) ? map.foes : map.foes.filter(elsewhere);
  const vendors = canWalk(terrain) ? map.vendors : map.vendors.filter(elsewhere);
  const people = canWalk(terrain) ? map.people : map.people.filter(elsewhere);
  const exits = canWalk(terrain) ? map.exits : map.exits.filter(elsewhere);
  const props = propsOf(map).filter(
    (prop) => elsewhere(prop) || propFitsGround(prop.kind, terrain === 'wall', canWalk(terrain)),
  );
  return {
    ...map,
    tiles,
    foes,
    vendors,
    people,
    exits,
    ...(map.props ? { props } : {}),
  };
}

export function withProp(map: BattleMap, tile: Tile, kind: PropKind | null): BattleMap {
  const here = terrainAt(map, tile);
  if (here === null) {
    return map;
  }
  const others = propsOf(map).filter((prop) => tileKey(prop.tile) !== tileKey(tile));
  if (kind === null) {
    const removed = propsOf(map).find((prop) => tileKey(prop.tile) === tileKey(tile));
    const cleared = { ...map, props: others };
    return removed?.kind && propNeedsWall(removed.kind) && removed.kind !== 'banner'
      ? withTerrain(cleared, tile, 'floor')
      : cleared;
  }
  const ground: Terrain = propNeedsWall(kind)
    ? 'wall'
    : here === 'difficult'
      ? 'difficult'
      : 'floor';
  const grounded = here === ground ? map : withTerrain(map, tile, ground);
  return { ...grounded, props: [...others, { kind, tile }] };
}

function foeAt(map: BattleMap, tile: Tile): PlacedFoe | undefined {
  return map.foes.find((foe) => tileKey(foe.tile) === tileKey(tile));
}

export function withFoe(
  map: BattleMap,
  tile: Tile,
  template: string | null,
  hidden = 0,
): BattleMap {
  const here = foeAt(map, tile);
  const others = map.foes.filter((foe) => tileKey(foe.tile) !== tileKey(tile));
  if (template === null) {
    return here ? { ...map, foes: others } : map;
  }
  const facing =
    here?.template === template
      ? (FACINGS[(FACINGS.indexOf(here.facing) + 1) % FACINGS.length] ?? 'left')
      : 'left';
  const placed = hidden > 0 ? { template, tile, facing, hidden } : { template, tile, facing };
  return { ...map, foes: [...others, placed] };
}
