import {
  type BattleMap,
  canWalk,
  chebyshev,
  type Secret,
  type Tile,
  terrainAt,
  tileKey,
} from './battleMap.ts';
import { EVERYONE, foundBy, isSprung, withFound } from './secrets.ts';

export function trapGroup(map: BattleMap, trap: Secret): Secret[] {
  const group = new Map<string, Secret>([[trap.id, trap]]);
  const waiting = [trap];
  while (waiting.length > 0) {
    const next = waiting.pop();
    if (!next) {
      break;
    }
    const joined = map.secrets.filter(
      (other) =>
        other.kind === 'trap' &&
        !group.has(other.id) &&
        (next.links.includes(other.id) || other.links.includes(next.id)),
    );
    for (const other of joined) {
      group.set(other.id, other);
      waiting.push(other);
    }
  }
  return [...group.values()];
}

export function controllingLevers(map: BattleMap, trap: Secret): Secret[] {
  const pieces = new Set(trapGroup(map, trap).map((each) => each.id));
  return map.secrets.filter(
    (secret) => secret.kind === 'lever' && secret.links.some((link) => pieces.has(link)),
  );
}

const STEPS: readonly Tile[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function threadRoute(map: BattleMap, from: Tile, to: Tile): Tile[] {
  const goal = tileKey(to);
  const came = new Map<string, Tile | null>([[tileKey(from), null]]);
  const waiting = [from];
  while (waiting.length > 0) {
    const here = waiting.shift();
    if (!here) {
      break;
    }
    if (tileKey(here) === goal) {
      const route: Tile[] = [];
      let step: Tile | null | undefined = here;
      while (step) {
        route.unshift(step);
        step = came.get(tileKey(step));
      }
      return route;
    }
    for (const delta of STEPS) {
      const next = { x: here.x + delta.x, y: here.y + delta.y };
      const key = tileKey(next);
      if (came.has(key) || (key !== goal && !canWalk(terrainAt(map, next)))) {
        continue;
      }
      came.set(key, here);
      waiting.push(next);
    }
  }
  return [];
}

interface Thread {
  readonly trap: string;
  readonly lever: string;
  readonly route: readonly Tile[];
}

const threadCache = new WeakMap<BattleMap, Map<string | null, Thread[]>>();

export function threadsFor(map: BattleMap, who: string | null): Thread[] {
  const kept = threadCache.get(map)?.get(who);
  if (kept) {
    return kept;
  }
  const threads = workOutThreads(map, who);
  const byViewer = threadCache.get(map) ?? new Map<string | null, Thread[]>();
  byViewer.set(who, threads);
  threadCache.set(map, byViewer);
  return threads;
}

function workOutThreads(map: BattleMap, who: string | null): Thread[] {
  return map.secrets
    .filter(
      (secret) =>
        secret.kind === 'trap' &&
        secret.disarm === 'lever' &&
        !isSprung(map, secret.id) &&
        foundBy(map, secret.id, who),
    )
    .flatMap((trap) =>
      controllingLevers(map, trap)
        .filter((lever) => !isSprung(map, lever.id))
        .map((lever) => ({
          trap: trap.id,
          lever: lever.id,
          route: threadRoute(map, trap.tile, lever.tile),
        })),
    );
}

export function leversFollowed(map: BattleMap, who: string, at: Tile): string[] {
  return threadsFor(map, who)
    .map((thread) => map.secrets.find((secret) => secret.id === thread.lever))
    .filter(
      (lever): lever is Secret =>
        lever !== undefined && !foundBy(map, lever.id, who) && chebyshev(lever.tile, at) <= 1,
    )
    .map((lever) => lever.id);
}

function isHeldPlate(secret: Secret): boolean {
  return secret.kind === 'trap' && secret.trap === 'plate' && secret.hold === true;
}

function heldPlatesOf(map: BattleMap, door: Secret): Secret[] {
  return map.secrets.filter((secret) => isHeldPlate(secret) && secret.links.includes(door.id));
}

export function isGate(map: BattleMap, secret: Secret): boolean {
  return secret.kind === 'door' && heldPlatesOf(map, secret).length > 0;
}

function withGateShut(map: BattleMap, gate: Secret): BattleMap {
  const shut = new Set([gate.id, ...gate.links]);
  return {
    ...map,
    found: Object.fromEntries(Object.entries(map.found).filter(([id]) => !shut.has(id))),
  };
}

export function withGatesHeld(
  map: BattleMap,
  pressed: ReadonlySet<string>,
  occupied: ReadonlySet<string> = pressed,
): BattleMap {
  let next = map;
  for (const gate of map.secrets.filter((secret) => isGate(map, secret))) {
    const jammed = map.secrets.some(
      (secret) =>
        secret.kind === 'lever' && secret.links.includes(gate.id) && isSprung(map, secret.id),
    );
    const open =
      jammed || heldPlatesOf(map, gate).every((plate) => pressed.has(tileKey(plate.tile)));
    const shown = foundBy(next, gate.id, EVERYONE);
    if (open && !shown) {
      next = withFound(next, gate.id, EVERYONE);
    } else if (!open && shown && !occupied.has(tileKey(gate.tile))) {
      next = withGateShut(next, gate);
    }
  }
  return next;
}

export function armedTrapTiles(map: BattleMap): Set<string> {
  return new Set(
    map.secrets
      .filter((secret) => secret.kind === 'trap' && !secret.hold && !isSprung(map, secret.id))
      .map((secret) => tileKey(secret.tile)),
  );
}
