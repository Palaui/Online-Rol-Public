import type { BattleMap } from '../map/battleMap.ts';
import type { GameState } from '../state/gameState.ts';
import type { WorldMap } from '../world/worldMap.ts';
import { WORLD_FIELDS } from './sharedWorld.ts';

type WorldField = (typeof WORLD_FIELDS)[number];
export type WorldContent = Pick<GameState, WorldField>;

type Loose = Record<string, unknown>;

const PROGRESS_KEYS = ['explored', 'found', 'sprung', 'discovered', 'left'];

function rows(tiles: string, width: number): string[] {
  const lines: string[] = [];
  for (let at = 0; at < tiles.length; at += width) {
    lines.push(tiles.slice(at, at + width));
  }
  return lines;
}

function writtenMap(map: BattleMap): Loose {
  const { explored: _, found: __, sprung: ___, tiles, floors, ...rest } = map;
  return {
    ...rest,
    tiles: rows(tiles, map.width),
    ...(floors ? { floors: rows(floors, map.width) } : {}),
  };
}

function writtenWorldMap(world: WorldMap): Loose {
  return { ...world, tiles: rows(world.tiles, world.width) };
}

function joined(tiles: unknown): string {
  return Array.isArray(tiles) ? tiles.join('') : String(tiles ?? '');
}

export function worldOf(state: GameState): WorldContent {
  return Object.fromEntries(
    WORLD_FIELDS.map((field) => [field, state[field]]),
  ) as unknown as WorldContent;
}

export function writtenWorld(content: WorldContent): Loose {
  return {
    ...content,
    world: writtenWorldMap(content.world),
    maps: Object.fromEntries(
      Object.entries(content.maps).map(([id, map]) => [id, writtenMap(map)]),
    ),
  };
}

export function readWorld(written: unknown): WorldContent {
  const loose = written as Loose;
  const world = loose.world as Loose;
  const maps = loose.maps as Record<string, Loose>;
  return {
    scenes: {},
    mounts: {},
    ...loose,
    world: { ...world, tiles: joined(world.tiles) },
    maps: Object.fromEntries(
      Object.entries(maps).map(([id, map]) => [
        id,
        {
          ...map,
          tiles: joined(map.tiles),
          ...(map.floors ? { floors: joined(map.floors) } : {}),
          found: {},
          sprung: [],
        },
      ]),
    ),
  } as unknown as WorldContent;
}

function canonical(value: unknown, skip: readonly string[]): unknown {
  if (Array.isArray(value)) {
    return value.map((each) => canonical(each, skip));
  }
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  return Object.fromEntries(
    Object.keys(value)
      .filter((key) => !skip.includes(key) && (value as Loose)[key] !== undefined)
      .sort()
      .map((key) => [key, canonical((value as Loose)[key], skip)]),
  );
}

function fnv(text: string): string {
  let high = 0x811c9dc5;
  let low = 0x01000193;
  for (let at = 0; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    high = Math.imul(high ^ code, 0x01000193) >>> 0;
    low = Math.imul(low ^ code ^ (high >>> 7), 0x5bd1e995) >>> 0;
  }
  return `${high.toString(16).padStart(8, '0')}${low.toString(16).padStart(8, '0')}`;
}

export function worldDigest(content: WorldContent): string {
  return fnv(JSON.stringify(canonical(content, PROGRESS_KEYS)));
}

export function worldFileText(content: WorldContent, base: string): string {
  const written = writtenWorld(content);
  const steady = Object.fromEntries(
    Object.entries(written).map(([field, value]) => [
      field,
      field === 'world' || field === 'creation'
        ? canonical(value, [])
        : Object.fromEntries(
            Object.entries(value as Loose).map(([id, item]) => [id, canonical(item, [])]),
          ),
    ]),
  );
  return `${JSON.stringify({ base, world: steady }, null, 2)}\n`;
}
