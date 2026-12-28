import { withWeaponSlots } from '../gems/editing.ts';
import type { BattleMap } from '../map/battleMap.ts';
import type { StockItem, Vendor } from '../shops/shops.ts';
import type { GameState } from '../state/gameState.ts';
import type { Place, WorldPath } from '../world/places.ts';
import { type Change, changesBetween, withChanges } from './changes.ts';

export const WORLD_FIELDS = [
  'gems',
  'gemFamilies',
  'monsterFamilies',
  'weapons',
  'monsters',
  'looks',
  'quests',
  'creation',
  'world',
  'maps',
  'places',
  'paths',
  'scenes',
  'mounts',
] as const;

function isWorldField(field: string): boolean {
  return (WORLD_FIELDS as readonly string[]).includes(field);
}

function keptStock(source: Vendor, target: Vendor | undefined): Vendor {
  if (!target) {
    return source;
  }
  const left = new Map(target.stock.map((item) => [JSON.stringify(item.piece), item.left]));
  return {
    ...source,
    stock: [
      ...source.stock
        .filter((item) => !item.drawn)
        .map(
          (item): StockItem => ({
            ...item,
            left: left.get(JSON.stringify(item.piece)) ?? item.left,
          }),
        ),
      ...target.stock.filter((item) => item.drawn),
    ],
  };
}

function mapFor(source: BattleMap, target: BattleMap | undefined): BattleMap {
  const { explored: _, ...content } = source;
  return {
    ...content,
    vendors: source.vendors.map((vendor) =>
      keptStock(
        vendor,
        target?.vendors.find((each) => each.id === vendor.id),
      ),
    ),
    found: target?.found ?? {},
    sprung: target?.sprung ?? [],
    ...(target?.explored === undefined ? {} : { explored: target.explored }),
  };
}

function placeFor(source: Place, target: Place | undefined): Place {
  return { ...source, discovered: target?.discovered ?? false };
}

function pathFor(source: WorldPath, target: WorldPath | undefined): WorldPath {
  return { ...source, discovered: target?.discovered ?? false };
}

function changeFor(target: GameState, change: Change): Change {
  if (change.id === undefined || change.gone) {
    return change;
  }
  switch (change.field) {
    case 'maps':
      return { ...change, value: mapFor(change.value as BattleMap, target.maps[change.id]) };
    case 'places':
      return { ...change, value: placeFor(change.value as Place, target.places[change.id]) };
    case 'paths':
      return { ...change, value: pathFor(change.value as WorldPath, target.paths[change.id]) };
    default:
      return change;
  }
}

export function worldChangesFor(target: GameState, changes: readonly Change[]): Change[] {
  return changes
    .filter((change) => isWorldField(change.field))
    .map((change) => changeFor(target, change))
    .filter((change) => {
      if (change.id === undefined) {
        const now = (target as unknown as Record<string, unknown>)[change.field];
        return JSON.stringify(now) !== JSON.stringify(change.value);
      }
      const record = (target as unknown as Record<string, Record<string, unknown>>)[change.field];
      return change.gone
        ? change.id in (record ?? {})
        : JSON.stringify(record?.[change.id]) !== JSON.stringify(change.value);
    });
}

function withGrownWeapons(before: GameState, after: GameState): GameState {
  return Object.values(after.weapons)
    .filter((weapon) => weapon.gemSlots > (before.weapons[weapon.id]?.gemSlots ?? weapon.gemSlots))
    .reduce((state, weapon) => withWeaponSlots(state, weapon.id, weapon.gemSlots), after);
}

export function withWorldOf(target: GameState, source: GameState): GameState {
  const changes = worldChangesFor(target, changesBetween(target, source));
  if (changes.length === 0) {
    return target;
  }
  return withGrownWeapons(target, withChanges(target, changes));
}
