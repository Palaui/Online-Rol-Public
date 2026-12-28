import { FOOD_BAG_SLOTS } from '../food/foodBag.ts';
import { emptyHome } from '../home/homeLevels.ts';
import type { GameState } from '../state/gameState.ts';
import { emptyChest } from '../state/partyChest.ts';
import { withSurroundings } from '../world/discovery.ts';
import { withRenamedIds } from './renamedIds.ts';
import { isRecord } from './saveCheckers.ts';
import { CART_SIX, type Upgrade, withSharedWays } from './saveUpgradeHelpers.ts';

export const LATE_UPGRADES: Readonly<Record<number, Upgrade>> = {
  74: (state) => withRenamedIds(state) as Record<string, unknown>,
  73: (state) => (state.playMode === 'masterSolo' ? { ...state, playMode: 'role' } : state),
  49: (state) => ({
    ...state,
    fight: isRecord(state.fight) ? { surprise: [], ...state.fight } : state.fight,
  }),
  50: (state) => ({ looks: {}, ...state }),
  51: (state) => ({
    ...state,
    progress: isRecord(state.progress) ? { beaten: [], ...state.progress } : state.progress,
  }),
  52: (state) => {
    if (!isRecord(state.creation)) {
      return state;
    }
    const { ready: _, ...creation } = state.creation;
    return {
      ...state,
      creation,
      characters: isRecord(state.characters)
        ? Object.fromEntries(
            Object.entries(state.characters).map(([id, character]) => [
              id,
              isRecord(character) ? { ...character, creating: true } : character,
            ]),
          )
        : state.characters,
    };
  },
  53: (state) => ({ quests: {}, questLog: {}, rewards: {}, ...state }),
  54: (state) => {
    const devices = new Set<number>();
    const characters = isRecord(state.characters)
      ? Object.fromEntries(
          Object.entries(state.characters).map(([id, character]) => {
            if (!isRecord(character) || !Array.isArray(character.bank)) {
              return [id, character];
            }
            const bank = character.bank.map((piece: unknown) => {
              if (isRecord(piece) && piece.kind === 'device' && typeof piece.copies === 'number') {
                devices.add(piece.copies);
                return null;
              }
              return piece;
            });
            return [id, { ...character, bank }];
          }),
        )
      : state.characters;
    return { ...state, characters, devices: [...devices].sort((a, b) => a - b) };
  },
  59: (state) => ({
    ...state,
    weapons: isRecord(state.weapons)
      ? Object.fromEntries(
          Object.entries(state.weapons).map(([id, weapon]) => [
            id,
            isRecord(weapon) ? { evolutions: [], gems: [], ...weapon } : weapon,
          ]),
        )
      : state.weapons,
  }),
  58: (state) => ({
    ...state,
    gems: isRecord(state.gems)
      ? Object.fromEntries(
          Object.entries(state.gems).map(([id, gem]) => {
            if (!isRecord(gem)) {
              return [id, gem];
            }
            const { copiesToMerge: _, ...rest } = gem;
            return [id, rest];
          }),
        )
      : state.gems,
  }),
  72: (state) => {
    const fight = isRecord(state.fight) ? state.fight : null;
    if (!fight || fight.rested === undefined) {
      return state;
    }
    const { rested, ...rest } = fight;
    return { ...state, fight: rested === true ? { ...rest, restRooms: [fight.map] } : rest };
  },
  71: (state) => {
    const gems = isRecord(state.gems) ? state.gems : {};
    const food = (piece: unknown) =>
      isRecord(piece) &&
      piece.kind === 'gem' &&
      typeof piece.gem === 'string' &&
      isRecord(gems[piece.gem]) &&
      (gems[piece.gem] as Record<string, unknown>).type === 'food';
    const found: unknown[] = [];
    const sorted = (pieces: unknown) =>
      Array.isArray(pieces)
        ? pieces.map((piece) => {
            if (!food(piece)) {
              return piece;
            }
            found.push(piece);
            return null;
          })
        : pieces;
    const characters = isRecord(state.characters)
      ? Object.fromEntries(
          Object.entries(state.characters).map(([id, character]) => [
            id,
            isRecord(character) ? { ...character, bank: sorted(character.bank) } : character,
          ]),
        )
      : state.characters;
    const cart = sorted(state.cart);
    const chest = sorted(state.chest);
    const room = Math.max(FOOD_BAG_SLOTS - found.length, 0);
    return {
      ...state,
      characters,
      cart,
      chest,
      foodBag: [...found, ...Array.from({ length: room }, () => null)],
    };
  },
  70: (state) => (state.cart === null ? { ...state, cart: [null] } : state),
  69: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) ? withSharedWays(map, ['door', 'chest']) : map,
          ]),
        )
      : state.maps,
  }),
  68: (state) => ({
    ...state,
    maps: isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) ? withSharedWays(map) : map,
          ]),
        )
      : state.maps,
  }),
  67: (state) => {
    const cart = Array.isArray(state.cart) ? state.cart : null;
    const kept = cart === null ? null : cart.length > CART_SIX ? 'mount_cart_10' : 'mount_cart_6';
    const asMount = (item: unknown) => {
      const piece = isRecord(item) && isRecord(item.piece) ? item.piece : null;
      return piece?.kind === 'cart' && isRecord(item)
        ? {
            ...item,
            piece: {
              kind: 'mount',
              mount: Number(piece.slots) > CART_SIX ? 'mount_cart_10' : 'mount_cart_6',
            },
          }
        : item;
    };
    const maps = isRecord(state.maps)
      ? Object.fromEntries(
          Object.entries(state.maps).map(([id, map]) => [
            id,
            isRecord(map) && Array.isArray(map.vendors)
              ? {
                  ...map,
                  vendors: map.vendors.map((vendor: unknown) =>
                    isRecord(vendor) && Array.isArray(vendor.stock)
                      ? { ...vendor, stock: vendor.stock.map(asMount) }
                      : vendor,
                  ),
                }
              : map,
          ]),
        )
      : state.maps;
    return {
      mounts: {},
      stable: kept ? { owned: { [kept]: { tier: 0 } }, riding: kept } : { owned: {}, riding: null },
      ...state,
      maps,
    };
  },
  66: (state) => ({ home: emptyHome(), ...state }),
  65: (state) => ({ chest: emptyChest(), ...state }),
  64: (state) => ({ cart: null, ...state }),
  63: (state) => ({ voices: {}, ...state }),
  62: (state) => ({ rollRequests: [], notes: [], ...state }),
  57: (state) => ({ decisions: {}, ...state }),
  56: (state) => ({ reputation: {}, ...state }),
  55: (state) => ({
    questSteps: {},
    ...state,
    quests: isRecord(state.quests)
      ? Object.fromEntries(
          Object.entries(state.quests).map(([id, quest]) => [
            id,
            isRecord(quest) ? { steps: [], ...quest } : quest,
          ]),
        )
      : state.quests,
  }),
  60: (state) => {
    const journey = isRecord(state.journey) ? state.journey : {};
    const place = journey.place;
    return typeof place === 'string' && isRecord(state.places) && isRecord(state.paths)
      ? (withSurroundings(state as unknown as GameState, place) as unknown as Record<
          string,
          unknown
        >)
      : state;
  },
  61: (state) => ({ scenes: {}, sceneRun: null, scenesDone: [], ...state }),
};
