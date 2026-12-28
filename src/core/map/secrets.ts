import type { NewPiece } from '../state/actions.ts';
import {
  type BattleMap,
  type BookLesson,
  canWalk,
  type DisarmWay,
  type Secret,
  type SecretKind,
  TERRAIN_CODES,
  type Tile,
  type TrapKind,
  terrainAt,
  tileKey,
} from './battleMap.ts';
import { distance, inSight } from './pathing.ts';

export const EVERYONE = '*';
const FREE_DISTANCE = 2;
export const LOWEST_SECRET_DIFFICULTY = 1;
export const HIGHEST_SECRET_DIFFICULTY = 30;
export const STARTING_SECRET_DIFFICULTY = 12;
export const LARGEST_SECRET_DAMAGE = 20;
export const STARTING_SECRET_DAMAGE = 4;
export const LARGEST_DROP_SIZE = 2;

interface SecretSettings {
  readonly difficulty: number;
  readonly damage: number;
  readonly size: number;
  readonly trap?: TrapKind;
  readonly disarm?: DisarmWay;
  readonly hold?: boolean;
}

export function secretAt(map: BattleMap, tile: Tile): Secret | undefined {
  return map.secrets.find((secret) => tileKey(secret.tile) === tileKey(tile));
}

export function secretById(map: BattleMap, id: string): Secret | undefined {
  return map.secrets.find((secret) => secret.id === id);
}

export const PARTY = '*party';

function isBook(map: BattleMap, secret: string): boolean {
  return map.secrets.some((each) => each.id === secret && each.kind === 'book');
}

export function foundBy(map: BattleMap, secret: string, who: string | null): boolean {
  if (isBook(map, secret)) {
    return true;
  }
  const finders = map.found[secret] ?? [];
  if (who === PARTY) {
    return finders.length > 0;
  }
  return finders.includes(EVERYONE) || (who !== null && finders.includes(who));
}

export function isSprung(map: BattleMap, secret: string): boolean {
  return map.sprung.includes(secret);
}

function isPlateGate(map: BattleMap, door: string): boolean {
  return map.secrets.some(
    (secret) =>
      secret.kind === 'trap' &&
      secret.trap === 'plate' &&
      secret.hold === true &&
      secret.links.includes(door),
  );
}

export function isPassage(map: BattleMap, secret: string): boolean {
  return map.secrets.some((each) => each.kind === 'door' && each.links.includes(secret));
}

const seenMaps = new WeakMap<BattleMap, Map<string | null, BattleMap>>();

export function mapSeenBy(map: BattleMap, who: string | null): BattleMap {
  const kept = seenMaps.get(map)?.get(who);
  if (kept) {
    return kept;
  }
  const seen = workOutSeen(map, who);
  const byViewer = seenMaps.get(map) ?? new Map<string | null, BattleMap>();
  byViewer.set(who, seen);
  seenMaps.set(map, byViewer);
  return seen;
}

function workOutSeen(map: BattleMap, who: string | null): BattleMap {
  const opened = map.secrets.filter(
    (secret) =>
      secret.kind === 'door' &&
      (isPlateGate(map, secret.id)
        ? foundBy(map, secret.id, EVERYONE)
        : who === EVERYONE || foundBy(map, secret.id, who)),
  );
  if (opened.length === 0) {
    return map;
  }
  const tiles = [...map.tiles];
  for (const secret of opened) {
    tiles[secret.tile.y * map.width + secret.tile.x] = isPassage(map, secret.id)
      ? TERRAIN_CODES.floor
      : TERRAIN_CODES.door;
  }
  return { ...map, tiles: tiles.join('') };
}

function placeable(map: BattleMap, tile: Tile, kind: SecretKind): boolean {
  const terrain = terrainAt(map, tile);
  switch (kind) {
    case 'door':
      return terrain === 'wall';
    case 'lever':
    case 'mark':
    case 'book':
      return terrain !== null;
    case 'hanging':
    case 'trap':
    case 'chest':
      return canWalk(terrain);
  }
}

export function withSecret(
  map: BattleMap,
  tile: Tile,
  kind: SecretKind | null,
  settings: SecretSettings,
): BattleMap {
  const here = secretAt(map, tile);
  const others = map.secrets.filter((secret) => tileKey(secret.tile) !== tileKey(tile));
  if (kind === null) {
    if (!here) {
      return map;
    }
    const { [here.id]: _, ...found } = map.found;
    return {
      ...map,
      secrets: others.map((secret) => ({
        ...secret,
        links: secret.links.filter((link) => link !== here.id),
      })),
      found,
      sprung: map.sprung.filter((id) => id !== here.id),
    };
  }
  const { difficulty, damage, size, trap, disarm, hold } = settings;
  const fits =
    [difficulty, damage, size].every(Number.isInteger) &&
    difficulty >= LOWEST_SECRET_DIFFICULTY &&
    difficulty <= HIGHEST_SECRET_DIFFICULTY &&
    damage >= 0 &&
    damage <= LARGEST_SECRET_DAMAGE &&
    size >= 0 &&
    size <= LARGEST_DROP_SIZE &&
    placeable(map, tile, kind);
  if (!fits) {
    return map;
  }
  const taken = new Set(map.secrets.map((secret) => secret.id));
  let number = map.secrets.length + 1;
  while (taken.has(`secret_${number}`)) {
    number += 1;
  }
  const id = here?.id ?? `secret_${number}`;
  const links =
    (here?.kind === 'lever' && kind === 'lever') || (here?.kind === 'trap' && kind === 'trap')
      ? here.links
      : [];
  const trapping =
    kind === 'trap'
      ? {
          ...(trap && trap !== 'spikes' ? { trap } : {}),
          ...(disarm && disarm !== 'near' ? { disarm } : {}),
          ...(hold && trap === 'plate' ? { hold: true } : {}),
        }
      : {};
  const contents = here?.kind === 'chest' && kind === 'chest' ? here.contents : [];
  const written = here?.kind === kind && here.text ? { text: here.text } : {};
  const lesson =
    here?.kind === 'book' && kind === 'book' && here.teaches ? { teaches: here.teaches } : {};
  return {
    ...map,
    secrets: [
      ...others,
      {
        id,
        kind,
        tile,
        difficulty,
        damage,
        size,
        links,
        contents,
        ...written,
        ...lesson,
        ...trapping,
      },
    ],
  };
}

export const LONGEST_MARK_TEXT = 400;
export const HIGHEST_LESSON_RARITY = 6;

export function withMarkText(map: BattleMap, mark: string, text: string): BattleMap {
  const target = map.secrets.find(
    (secret) => secret.id === mark && (secret.kind === 'mark' || secret.kind === 'book'),
  );
  if (!target || text.length > LONGEST_MARK_TEXT) {
    return map;
  }
  return {
    ...map,
    secrets: map.secrets.map((secret) => (secret === target ? { ...secret, text } : secret)),
  };
}

export function withLesson(map: BattleMap, book: string, lesson: BookLesson | null): BattleMap {
  const target = map.secrets.find((secret) => secret.id === book && secret.kind === 'book');
  if (!target) {
    return map;
  }
  const { teaches: _, ...rest } = target;
  return {
    ...map,
    secrets: map.secrets.map((secret) =>
      secret === target ? (lesson ? { ...rest, teaches: lesson } : rest) : secret,
    ),
  };
}

export function chestLocked(map: BattleMap, chest: string): boolean {
  return map.secrets.some(
    (secret) =>
      secret.kind === 'lever' && secret.links.includes(chest) && !isSprung(map, secret.id),
  );
}

export function withContents(
  map: BattleMap,
  chest: string,
  contents: readonly NewPiece[],
): BattleMap {
  return {
    ...map,
    secrets: map.secrets.map((secret) =>
      secret.id === chest && secret.kind === 'chest' ? { ...secret, contents } : secret,
    ),
  };
}

export function withLink(map: BattleMap, lever: string, target: string): BattleMap {
  const from = secretById(map, lever);
  const to = secretById(map, target);
  const fits =
    (from?.kind === 'lever' && to !== undefined && to.kind !== 'lever') ||
    (from?.kind === 'trap' && to !== undefined && to.kind !== 'lever' && from.id !== to.id) ||
    (from?.kind === 'door' && to?.kind === 'door' && from.id !== to.id);
  if (!from || !to || !fits) {
    return map;
  }
  const links = from.links.includes(target)
    ? from.links.filter((link) => link !== target)
    : [...from.links, target];
  return {
    ...map,
    secrets: map.secrets.map((secret) => (secret.id === lever ? { ...secret, links } : secret)),
  };
}

export function withFound(map: BattleMap, secret: string, who: string): BattleMap {
  const found = secretById(map, secret);
  const exit = map.exits.some((each) => each.id === secret && each.hidden !== undefined);
  const shared = exit || found?.kind === 'door' || found?.kind === 'chest' ? EVERYONE : who;
  if ((!found && !exit) || foundBy(map, secret, shared)) {
    return map;
  }
  const finders = shared === EVERYONE ? [EVERYONE] : [...(map.found[secret] ?? []), shared];
  const marked = { ...map, found: { ...map.found, [secret]: finders } };
  if (found?.kind === 'door') {
    return found.links.reduce((current, link) => withFound(current, link, shared), marked);
  }
  if (found?.kind === 'trap') {
    return map.secrets
      .filter(
        (other) =>
          other.kind === 'trap' &&
          (found.links.includes(other.id) || other.links.includes(found.id)),
      )
      .reduce((current, other) => withFound(current, other.id, who), marked);
  }
  return marked;
}

export function withSprung(map: BattleMap, secret: string): BattleMap {
  const shown = withFound(map, secret, EVERYONE);
  return isSprung(shown, secret) ? shown : { ...shown, sprung: [...shown.sprung, secret] };
}

export function dropArea(map: BattleMap, secret: Secret): Tile[] {
  const tiles: Tile[] = [];
  for (let dy = -secret.size; dy <= secret.size; dy += 1) {
    for (let dx = -secret.size; dx <= secret.size; dx += 1) {
      const tile = { x: secret.tile.x + dx, y: secret.tile.y + dy };
      if (canWalk(terrainAt(map, tile))) {
        tiles.push(tile);
      }
    }
  }
  return tiles;
}

export function withRubble(map: BattleMap, tiles: readonly Tile[]): BattleMap {
  const codes = [...map.tiles];
  for (const tile of tiles) {
    codes[tile.y * map.width + tile.x] = TERRAIN_CODES.difficult;
  }
  return { ...map, tiles: codes.join('') };
}

export function knownTraps(map: BattleMap, who: string | null): Set<string> {
  return new Set(
    map.secrets
      .filter(
        (secret) =>
          secret.kind === 'trap' &&
          !secret.hold &&
          !isSprung(map, secret.id) &&
          foundBy(map, secret.id, who),
      )
      .map((secret) => tileKey(secret.tile)),
  );
}

export function spotDifficulty(secret: Secret, from: Tile): number {
  return farDifficulty(secret.difficulty, from, secret.tile);
}

export function farDifficulty(difficulty: number, from: Tile, to: Tile): number {
  return difficulty + Math.max(0, Math.ceil(distance(from, to) - FREE_DISTANCE));
}

export function spotted(
  map: BattleMap,
  who: string,
  from: Tile,
  perception: number,
  faces: Readonly<Record<string, number>>,
): string[] {
  return map.secrets
    .filter((secret) => !foundBy(map, secret.id, who) && !isSprung(map, secret.id))
    .filter((secret) => !(secret.kind === 'door' && isPlateGate(map, secret.id)))
    .filter((secret) => inSight(map, from, secret.tile))
    .filter((secret) => {
      const face = faces[secret.id];
      return face !== undefined && face + perception >= spotDifficulty(secret, from);
    })
    .map((secret) => secret.id);
}
