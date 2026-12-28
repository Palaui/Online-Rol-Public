import { isPortrait, type Portrait } from '../character/portrait.ts';
import { moneyValue } from '../gems/gems.ts';
import { isTierOne } from '../gems/tiers.ts';
import type { Facing, Tile } from '../map/battleMap.ts';
import { LONGEST_SAYING } from '../map/people.ts';
import { questStatus } from '../quests/quests.ts';
import { LAST_GUILD_RANK, partyGuildRank } from '../reputation/reputation.ts';
import type { NewPiece } from '../state/actions.ts';
import type { GameState, Piece } from '../state/gameState.ts';
import { type Topic, topicsFit } from '../talk/topics.ts';
import { type RumourTopic, rumourExists } from '../world/rumours.ts';
import { isNight } from '../world/sun.ts';

export type StockPiece =
  | NewPiece
  | { readonly kind: 'bag'; readonly slots: number }
  | { readonly kind: 'mount'; readonly mount: string }
  | { readonly kind: 'rumour'; readonly about: RumourTopic; readonly id: string }
  | { readonly kind: 'look'; readonly look: string };

const LOOK_VALUE = 8;

const RUMOUR_VALUE = 2;

const FOOD_VALUE = 1;

export const BAG_SIZES = [5, 6] as const;
const BAG_PRICE_BASE = 2;
const BAG_PRICE_FROM = 3;

export interface StockItem {
  readonly piece: StockPiece;
  readonly price: number;
  readonly left: number;
  readonly after?: string;
  readonly rank?: number;
  readonly drawn?: true;
}

interface VendorPool {
  readonly items: readonly StockItem[];
  readonly count: number;
  readonly rumourPrice?: number;
}

export interface Vendor {
  readonly id: string;
  readonly name: string;
  readonly tile: Tile;
  readonly facing: Facing;
  readonly stock: readonly StockItem[];
  readonly says?: string;
  readonly topics?: readonly Topic[];
  readonly closesAtNight?: true;
  readonly portrait?: Portrait;
  readonly pool?: VendorPool;
}

export const LONGEST_VENDOR_NAME = 30;
export const HIGHEST_PRICE = 999;
export const LARGEST_STOCK = 99;
const LARGEST_COIN_SEARCH = 16;
export const GEM_PRICE = 1.5;
export const WEAPON_PRICE = 3;
const TIER_PRICE_FACTOR = 1.5;
const DEVICE_PRICE_BASE = 4;

export function itemPrice(base: number, rarity: number, tier: number): number {
  return Math.ceil(base * moneyValue({ rarity }) * TIER_PRICE_FACTOR ** tier);
}

export type Trade =
  | { readonly bank: readonly (Piece | null)[] }
  | { readonly problem: TradeProblem };

export type TradeProblem =
  | 'not_enough_coins'
  | 'no_room'
  | 'no_change'
  | 'not_for_sale'
  | 'worthless'
  | 'not_hurt'
  | 'not_bigger'
  | 'already_known'
  | 'already_owned'
  | 'closed'
  | 'rank'
  | 'food_bag_full';

export function coinValue(state: GameState, piece: Piece | null): number {
  const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
  return gem?.type === 'money' ? moneyValue(gem) : 0;
}

export function pieceValue(state: GameState, piece: StockPiece | Piece): number {
  switch (piece.kind) {
    case 'rumour':
      return rumourExists(state, piece.about, piece.id) ? RUMOUR_VALUE : 0;
    case 'look':
      return state.looks[piece.look]?.reward === null ? LOOK_VALUE : 0;
    case 'mount':
      return state.mounts[piece.mount]?.price ?? 0;
    case 'bag':
      return (BAG_SIZES as readonly number[]).includes(piece.slots)
        ? BAG_PRICE_BASE ** (piece.slots - BAG_PRICE_FROM)
        : 0;
    case 'gem': {
      const gem = state.gems[piece.gem];
      if (!gem) {
        return 0;
      }
      if (gem.type === 'food') {
        return FOOD_VALUE + gem.rarity;
      }
      return gem.type === 'money' || gem.type === 'dust'
        ? moneyValue(gem)
        : itemPrice(GEM_PRICE, gem.rarity, isTierOne(state, 'gem', gem.id) ? 1 : 0);
    }
    case 'weapon': {
      const weapon = state.weapons[piece.weapon];
      return weapon
        ? itemPrice(WEAPON_PRICE, weapon.rarity, isTierOne(state, 'weapon', weapon.id) ? 1 : 0)
        : 0;
    }
    case 'device':
      return DEVICE_PRICE_BASE ** (piece.copies - 1);
  }
}

export function buyingPrice(state: GameState, piece: Piece): number {
  return coinValue(state, piece) > 0 ? 0 : Math.floor(pieceValue(state, piece) / 2);
}

export function coinsWorth(state: GameState, amount: number): Piece[] | null {
  const ladder = Object.values(state.gems)
    .filter((gem) => gem.type === 'money')
    .map((gem) => ({ id: gem.id, value: moneyValue(gem) }))
    .sort((a, b) => b.value - a.value);
  const coins: Piece[] = [];
  let rest = amount;
  for (const coin of ladder) {
    while (coin.value > 0 && coin.value <= rest) {
      coins.push({ kind: 'gem', gem: coin.id });
      rest -= coin.value;
    }
  }
  return rest === 0 ? coins : null;
}

function cheapestPayment(values: readonly { index: number; value: number }[], price: number) {
  const coins = values.slice(0, LARGEST_COIN_SEARCH);
  let best: { indices: number[]; paid: number } | null = null;
  for (let mask = 1; mask < 2 ** coins.length; mask += 1) {
    const chosen = coins.filter((_, bit) => (mask >> bit) & 1);
    const paid = chosen.reduce((sum, coin) => sum + coin.value, 0);
    const better =
      paid >= price &&
      (best === null ||
        paid < best.paid ||
        (paid === best.paid && chosen.length < best.indices.length));
    if (better) {
      best = { indices: chosen.map((coin) => coin.index), paid };
    }
  }
  return best;
}

function placed(
  bank: readonly (Piece | null)[],
  pieces: readonly Piece[],
): (Piece | null)[] | null {
  const next = [...bank];
  for (const piece of pieces) {
    const free = next.indexOf(null);
    if (free === -1) {
      return null;
    }
    next[free] = piece;
  }
  return next;
}

export function buy(
  state: GameState,
  bank: readonly (Piece | null)[],
  piece: Piece,
  price: number,
): Trade {
  return spend(state, bank, [piece], price);
}

export function pay(state: GameState, bank: readonly (Piece | null)[], price: number): Trade {
  return spend(state, bank, [], price);
}

function spend(
  state: GameState,
  bank: readonly (Piece | null)[],
  bought: readonly Piece[],
  price: number,
): Trade {
  if (price <= 0) {
    const free = placed(bank, bought);
    return free ? { bank: free } : { problem: 'no_room' };
  }
  const coins = bank
    .map((each, index) => ({ index, value: coinValue(state, each) }))
    .filter((coin) => coin.value > 0);
  const payment = cheapestPayment(coins, price);
  if (!payment) {
    return { problem: 'not_enough_coins' };
  }
  const change = coinsWorth(state, payment.paid - price);
  if (!change) {
    return { problem: 'no_change' };
  }
  const emptied = bank.map((each, index) => (payment.indices.includes(index) ? null : each));
  const next = placed(emptied, [...bought, ...change]);
  return next ? { bank: next } : { problem: 'no_room' };
}

export function bagBought(
  state: GameState,
  bank: readonly (Piece | null)[],
  slots: number,
  price: number,
): Trade {
  if (slots <= bank.length) {
    return { problem: 'not_bigger' };
  }
  const paid = pay(state, bank, price);
  return 'bank' in paid
    ? { bank: [...paid.bank, ...Array.from({ length: slots - bank.length }, () => null)] }
    : paid;
}

export function sell(
  state: GameState,
  bank: readonly (Piece | null)[],
  index: number,
  price: number,
): Trade {
  const piece = bank[index];
  if (!piece || coinValue(state, piece) > 0) {
    return { problem: 'not_for_sale' };
  }
  if (price <= 0) {
    return { problem: 'worthless' };
  }
  const coins = coinsWorth(state, price);
  if (!coins) {
    return { problem: 'no_change' };
  }
  const next = placed(
    bank.map((each, at) => (at === index ? null : each)),
    coins,
  );
  return next ? { bank: next } : { problem: 'no_room' };
}

export function rankReached(state: GameState, item: StockItem): boolean {
  return item.rank === undefined || partyGuildRank(state) >= item.rank;
}

export function stockOpen(state: GameState, item: StockItem): boolean {
  return item.after === undefined || questStatus(state, item.after) === 'done';
}

function itemFits(state: GameState, item: StockItem): boolean {
  return (
    Number.isInteger(item.price) &&
    item.price >= 0 &&
    item.price <= HIGHEST_PRICE &&
    Number.isInteger(item.left) &&
    item.left >= 0 &&
    item.left <= LARGEST_STOCK &&
    (item.after === undefined || item.after in state.quests) &&
    (item.rank === undefined ||
      (Number.isInteger(item.rank) && item.rank >= 0 && item.rank <= LAST_GUILD_RANK)) &&
    pieceValue(state, item.piece) > 0
  );
}

function poolFits(state: GameState, pool: VendorPool): boolean {
  return (
    pool.items.every((item) => itemFits(state, item)) &&
    Number.isInteger(pool.count) &&
    pool.count >= 0 &&
    pool.count <= pool.items.length &&
    (pool.rumourPrice === undefined ||
      (Number.isInteger(pool.rumourPrice) &&
        pool.rumourPrice >= 0 &&
        pool.rumourPrice <= HIGHEST_PRICE))
  );
}

export function vendorFits(state: GameState, vendor: Vendor): boolean {
  const name = vendor.name.trim();
  return (
    name.length > 0 &&
    name.length <= LONGEST_VENDOR_NAME &&
    (vendor.says === undefined || vendor.says.length <= LONGEST_SAYING) &&
    (vendor.topics === undefined || topicsFit(vendor.topics)) &&
    (vendor.portrait === undefined || isPortrait(vendor.portrait)) &&
    vendor.stock.every((item) => itemFits(state, item)) &&
    (vendor.pool === undefined || poolFits(state, vendor.pool))
  );
}

export function ownsLook(state: GameState, character: string, look: string): boolean {
  const being = state.characters[character];
  const shared =
    state.looks[look]?.kind === 'room' &&
    Object.values(state.characters).some((each) => each.owned?.includes(look));
  return (
    (being?.owned?.includes(look) ?? false) ||
    (being !== undefined && ((state.home.crafted?.includes(look) ?? false) || shared))
  );
}

export function withLookOwned(state: GameState, character: string, look: string): GameState {
  const being = state.characters[character];
  if (!being || !(look in state.looks) || ownsLook(state, character, look)) {
    return state;
  }
  return {
    ...state,
    characters: {
      ...state.characters,
      [character]: { ...being, owned: [...(being.owned ?? []), look] },
    },
  };
}

export function shopClosed(state: GameState, vendor: { readonly closesAtNight?: true }): boolean {
  return vendor.closesAtNight === true && isNight(state.journey.time);
}
