import { personWithin } from '../fight/reach.ts';
import { mergeCost } from '../gems/gems.ts';
import type { Person } from '../map/people.ts';
import { coinsWorth, coinValue } from '../shops/shops.ts';
import type { GameState, Piece } from './gameState.ts';

export type CoinExchangeAction =
  | {
      readonly type: 'mergeCoins';
      readonly character: string;
      readonly person: string;
      readonly rarity: number;
    }
  | {
      readonly type: 'splitCoin';
      readonly character: string;
      readonly person: string;
      readonly slot: number;
    }
  | {
      readonly type: 'depositCoins';
      readonly character: string;
      readonly person: string;
      readonly slot: number | null;
    }
  | {
      readonly type: 'withdrawCoins';
      readonly character: string;
      readonly person: string;
      readonly amount: number;
    };

export type ExchangeProblem = 'not_enough_coins' | 'no_room' | 'no_coin' | 'account_short';

export type Exchange =
  | { readonly bank: readonly (Piece | null)[]; readonly account: number }
  | { readonly problem: ExchangeProblem };

export function exchangerWithin(
  state: GameState,
  character: string,
  person: string,
): Person | null {
  return personWithin(state, character, person, (found) => found.exchanges === true);
}

export function coinAccount(state: GameState): number {
  return state.coinAccount ?? 0;
}

export function coinOf(state: GameState, rarity: number): string | null {
  return (
    Object.values(state.gems).find((gem) => gem.type === 'money' && gem.rarity === rarity)?.id ??
    null
  );
}

function rarityOf(state: GameState, piece: Piece | null): number | null {
  const gem = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
  return gem?.type === 'money' ? gem.rarity : null;
}

function placeAll(
  bank: readonly (Piece | null)[],
  pieces: readonly Piece[],
): (Piece | null)[] | null {
  const next = [...bank];
  for (const piece of pieces) {
    const free = next.indexOf(null);
    if (free < 0) {
      return null;
    }
    next[free] = piece;
  }
  return next;
}

function merged(state: GameState, bank: readonly (Piece | null)[], rarity: number): Exchange {
  const into = coinOf(state, rarity + 1);
  const slots = bank.flatMap((piece, slot) => (rarityOf(state, piece) === rarity ? [slot] : []));
  const needed = mergeCost(rarity);
  if (!into || needed === null || slots.length < needed) {
    return { problem: 'not_enough_coins' };
  }
  const used = slots.slice(0, needed);
  const next = bank.map((piece, slot) => (used.includes(slot) ? null : piece));
  next[used[0] ?? 0] = { kind: 'gem', gem: into };
  return { bank: next, account: coinAccount(state) };
}

function split(state: GameState, bank: readonly (Piece | null)[], slot: number): Exchange {
  const rarity = rarityOf(state, bank[slot] ?? null);
  const into = rarity === null || rarity === 0 ? null : coinOf(state, rarity - 1);
  if (rarity === null || !into) {
    return { problem: 'no_coin' };
  }
  const coin: Piece = { kind: 'gem', gem: into };
  const emptied = bank.map((piece, index) => (index === slot ? null : piece));
  const placed = placeAll(
    emptied,
    Array.from({ length: mergeCost(rarity - 1) ?? 0 }, () => coin),
  );
  return placed ? { bank: placed, account: coinAccount(state) } : { problem: 'no_room' };
}

function deposited(
  state: GameState,
  bank: readonly (Piece | null)[],
  slot: number | null,
): Exchange {
  const taken = bank.flatMap((piece, index) =>
    (slot === null || slot === index) && coinValue(state, piece) > 0 ? [index] : [],
  );
  if (taken.length === 0) {
    return { problem: 'no_coin' };
  }
  const value = taken.reduce((sum, index) => sum + coinValue(state, bank[index] ?? null), 0);
  return {
    bank: bank.map((piece, index) => (taken.includes(index) ? null : piece)),
    account: coinAccount(state) + value,
  };
}

function withdrawn(state: GameState, bank: readonly (Piece | null)[], amount: number): Exchange {
  if (!Number.isInteger(amount) || amount <= 0 || amount > coinAccount(state)) {
    return { problem: 'account_short' };
  }
  const coins = coinsWorth(state, amount);
  const placed = coins && placeAll(bank, coins);
  return placed ? { bank: placed, account: coinAccount(state) - amount } : { problem: 'no_room' };
}

export function exchanging(state: GameState, action: CoinExchangeAction): Exchange | null {
  const being = state.characters[action.character];
  if (!being || !exchangerWithin(state, action.character, action.person)) {
    return null;
  }
  switch (action.type) {
    case 'mergeCoins':
      return merged(state, being.bank, action.rarity);
    case 'splitCoin':
      return split(state, being.bank, action.slot);
    case 'depositCoins':
      return deposited(state, being.bank, action.slot);
    case 'withdrawCoins':
      return withdrawn(state, being.bank, action.amount);
  }
}

export function reduceCoinExchange(state: GameState, action: CoinExchangeAction): GameState {
  const done = exchanging(state, action);
  const being = state.characters[action.character];
  if (!done || 'problem' in done || !being) {
    return state;
  }
  return {
    ...state,
    coinAccount: done.account,
    characters: { ...state.characters, [being.id]: { ...being, bank: done.bank } },
  };
}
