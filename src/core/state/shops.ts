import { exploredMap, exploringBeside } from '../fight/reach.ts';
import { isFood, withInBag } from '../food/foodBag.ts';
import { partyHasDevice, withDevice } from '../gems/devices.ts';
import { withMountOwned } from '../mounts/mounts.ts';
import { sceneVendor } from '../scenes/scenes.ts';
import {
  bagBought,
  buy,
  buyingPrice,
  ownsLook,
  pay,
  rankReached,
  sell,
  shopClosed,
  stockOpen,
  type Trade,
  type Vendor,
  withLookOwned,
} from '../shops/shops.ts';
import { rumourKnown, withRumour } from '../world/rumours.ts';
import type { GameState } from './gameState.ts';
import { newPieceFor } from './pieces.ts';

export type ShopAction =
  | {
      readonly type: 'buyFromVendor';
      readonly character: string;
      readonly vendor: string;
      readonly item: number;
    }
  | {
      readonly type: 'sellToVendor';
      readonly character: string;
      readonly vendor: string;
      readonly slot: number;
    };

const VENDOR_REACH = 1;

export function vendorWithin(state: GameState, character: string, vendor: string): Vendor | null {
  const inScene = sceneVendor(state, vendor);
  if (inScene) {
    return character in state.characters ? inScene : null;
  }
  const found = exploredMap(state)?.vendors.find((each) => each.id === vendor);
  return found && exploringBeside(state, character, found.tile, VENDOR_REACH) ? found : null;
}

function soldInScene(state: GameState, vendor: Vendor, item: number | undefined): GameState {
  const scene = state.sceneRun ? state.scenes[state.sceneRun.scene] : undefined;
  if (!scene || item === undefined) {
    return state;
  }
  const vendors = scene.vendors.map((each) =>
    each.id === vendor.id
      ? {
          ...each,
          stock: each.stock.map((stocked, index) =>
            index === item ? { ...stocked, left: stocked.left - 1 } : stocked,
          ),
        }
      : each,
  );
  return { ...state, scenes: { ...state.scenes, [scene.id]: { ...scene, vendors } } };
}

function traded(
  state: GameState,
  character: string,
  trade: Trade,
  vendor: Vendor,
  item?: number,
): GameState {
  const being = state.characters[character];
  const mapId = state.fight?.map;
  const map = mapId ? state.maps[mapId] : undefined;
  if (!('bank' in trade) || !being) {
    return state;
  }
  if (sceneVendor(state, vendor.id)) {
    return soldInScene(
      {
        ...state,
        characters: { ...state.characters, [character]: { ...being, bank: trade.bank } },
      },
      vendor,
      item,
    );
  }
  if (!map) {
    return state;
  }
  const vendors = map.vendors.map((each) =>
    each.id === vendor.id && item !== undefined
      ? {
          ...each,
          stock: each.stock.map((stocked, index) =>
            index === item ? { ...stocked, left: stocked.left - 1 } : stocked,
          ),
        }
      : each,
  );
  return {
    ...state,
    characters: { ...state.characters, [character]: { ...being, bank: trade.bank } },
    maps: { ...state.maps, [map.id]: { ...map, vendors } },
  };
}

export function tradeFor(state: GameState, action: ShopAction): Trade | null {
  const vendor = vendorWithin(state, action.character, action.vendor);
  const being = state.characters[action.character];
  if (!vendor || !being) {
    return null;
  }
  if (shopClosed(state, vendor)) {
    return { problem: 'closed' };
  }
  if (action.type === 'buyFromVendor') {
    const stocked = vendor.stock[action.item];
    if (stocked && !stockOpen(state, stocked)) {
      return null;
    }
    if (stocked && !rankReached(state, stocked)) {
      return { problem: 'rank' };
    }
    if (stocked?.piece.kind === 'rumour') {
      if (stocked.left <= 0) {
        return null;
      }
      return rumourKnown(state, stocked.piece.about, stocked.piece.id)
        ? { problem: 'already_known' }
        : pay(state, being.bank, stocked.price);
    }
    if (stocked?.piece.kind === 'look') {
      if (stocked.left <= 0 || !(stocked.piece.look in state.looks)) {
        return null;
      }
      if (state.looks[stocked.piece.look]?.reward !== null) {
        return { problem: 'not_for_sale' };
      }
      return ownsLook(state, action.character, stocked.piece.look)
        ? { problem: 'already_owned' }
        : pay(state, being.bank, stocked.price);
    }
    if (stocked?.piece.kind === 'device') {
      if (stocked.left <= 0) {
        return null;
      }
      return partyHasDevice(state, stocked.piece.copies)
        ? { problem: 'already_owned' }
        : pay(state, being.bank, stocked.price);
    }
    if (stocked?.piece.kind === 'mount') {
      if (stocked.left <= 0 || !state.mounts[stocked.piece.mount]) {
        return null;
      }
      return stocked.piece.mount in state.stable.owned
        ? { problem: 'already_owned' }
        : pay(state, being.bank, stocked.price);
    }
    if (stocked?.piece.kind === 'bag') {
      return stocked.left > 0
        ? bagBought(state, being.bank, stocked.piece.slots, stocked.price)
        : null;
    }
    const piece = stocked && stocked.left > 0 ? newPieceFor(state, stocked.piece) : null;
    if (stocked && piece && isFood(state, piece)) {
      return state.foodBag.includes(null)
        ? pay(state, being.bank, stocked.price)
        : { problem: 'food_bag_full' };
    }
    return stocked && piece ? buy(state, being.bank, piece, stocked.price) : null;
  }
  const piece = being.bank[action.slot];
  return piece ? sell(state, being.bank, action.slot, buyingPrice(state, piece)) : null;
}

export function reduceShops(state: GameState, action: ShopAction): GameState {
  const vendor = vendorWithin(state, action.character, action.vendor);
  const trade = tradeFor(state, action);
  if (!vendor || !trade) {
    return state;
  }
  const done = traded(
    state,
    action.character,
    trade,
    vendor,
    action.type === 'buyFromVendor' ? action.item : undefined,
  );
  const piece = action.type === 'buyFromVendor' ? vendor.stock[action.item]?.piece : undefined;
  if (piece?.kind === 'mount' && done !== state) {
    return withMountOwned(done, piece.mount);
  }
  if (piece?.kind === 'device' && done !== state) {
    return withDevice(done, piece.copies);
  }
  if (piece?.kind === 'look' && done !== state) {
    return withLookOwned(done, action.character, piece.look);
  }
  const made = piece?.kind === 'gem' && done !== state ? newPieceFor(state, piece) : null;
  if (made && isFood(state, made)) {
    return withInBag(done, made) ?? state;
  }
  return piece?.kind === 'rumour' && done !== state
    ? withRumour(done, piece.about, piece.id)
    : done;
}
