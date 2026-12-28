import { EVERYONE } from '../map/secrets.ts';
import { isRecord } from './saveCheckers.ts';

export const CART_SIX = 6;

export const LINE_SIZE_BEFORE = 3;
export const WEAPON_GEM_TYPES = ['weaponPassive', 'skill'];
export const OLD_WORLD_NAME = 'Món';
export const OLD_WORLD_WIDTH = 48;
export const OLD_WORLD_HEIGHT = 32;

export type Upgrade = (state: Record<string, unknown>) => Record<string, unknown>;

export function withSharedWays(
  map: Record<string, unknown>,
  kinds: readonly string[] = ['door'],
): Record<string, unknown> {
  if (!isRecord(map.found)) {
    return map;
  }
  const secrets = Array.isArray(map.secrets) ? map.secrets : [];
  const exits = Array.isArray(map.exits) ? map.exits : [];
  const ways = new Set([
    ...secrets.flatMap((secret: unknown) =>
      isRecord(secret) && kinds.includes(String(secret.kind)) && typeof secret.id === 'string'
        ? [secret.id]
        : [],
    ),
    ...exits.flatMap((exit: unknown) =>
      isRecord(exit) && exit.hidden !== undefined && typeof exit.id === 'string' ? [exit.id] : [],
    ),
  ]);
  const found = Object.fromEntries(
    Object.entries(map.found).map(([id, finders]) => [
      id,
      ways.has(id) && Array.isArray(finders) && finders.length > 0 ? [EVERYONE] : finders,
    ]),
  );
  return { ...map, found };
}
