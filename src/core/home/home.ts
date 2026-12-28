import { partyGuildRank } from '../reputation/reputation.ts';
import { pay, type Trade } from '../shops/shops.ts';
import { mayActFor } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { CHEST_SLOTS } from '../state/partyChest.ts';
import { inVeinHome } from '../world/vein.ts';
import { type HomeRoom, homeLevel, ROOM_LEVELS, upgradeKey, withHomeEarned } from './homeLevels.ts';

const LEVEL_PRICES = [0, 24, 72, 216, 648, 1944];
const LEVEL_RANKS = [0, 0, 1, 3, 5, 7];
const CHEST_SLOTS_PER_LEVEL = 4;

export type HomeAction =
  | { readonly type: 'buildHome'; readonly character: string; readonly room: HomeRoom }
  | { readonly type: 'earnHome'; readonly room: HomeRoom; readonly level: number }
  | { readonly type: 'setHomeLevel'; readonly room: HomeRoom; readonly level: number };

interface HomeUpgrade {
  readonly room: HomeRoom;
  readonly level: number;
  readonly price: number;
  readonly rank: number;
  readonly earned: boolean;
}

export function nextUpgrade(state: GameState, room: HomeRoom): HomeUpgrade | null {
  const level = homeLevel(state, room) + 1;
  if (level > ROOM_LEVELS[room]) {
    return null;
  }
  return {
    room,
    level,
    price: LEVEL_PRICES[level] ?? 0,
    rank: LEVEL_RANKS[level] ?? 0,
    earned: state.home.earned.includes(upgradeKey(room, level)),
  };
}

export function chestSize(state: GameState): number {
  return CHEST_SLOTS + homeLevel(state, 'storage') * CHEST_SLOTS_PER_LEVEL;
}

export function building(
  state: GameState,
  action: Extract<HomeAction, { type: 'buildHome' }>,
): Trade | null {
  const being = state.characters[action.character];
  const upgrade = nextUpgrade(state, action.room);
  if (!being || !upgrade || !inVeinHome(state) || !mayActFor(state, being.id)) {
    return null;
  }
  if (upgrade.earned) {
    return { bank: being.bank };
  }
  if (partyGuildRank(state) < upgrade.rank) {
    return null;
  }
  return pay(state, being.bank, upgrade.price);
}

function withLevel(state: GameState, room: HomeRoom, level: number): GameState {
  const grown = {
    ...state,
    home: { ...state.home, levels: { ...state.home.levels, [room]: level } },
  };
  const wanted = chestSize(grown);
  return wanted > state.chest.length
    ? {
        ...grown,
        chest: [...state.chest, ...Array.from({ length: wanted - state.chest.length }, () => null)],
      }
    : grown;
}

export function reduceHome(state: GameState, action: HomeAction): GameState {
  if (action.type === 'buildHome') {
    const trade = building(state, action);
    const being = state.characters[action.character];
    if (!trade || !('bank' in trade) || !being) {
      return state;
    }
    const level = homeLevel(state, action.room) + 1;
    const built = withLevel(state, action.room, level);
    return {
      ...built,
      home: {
        ...built.home,
        earned: built.home.earned.filter((key) => key !== upgradeKey(action.room, level)),
      },
      characters: { ...built.characters, [being.id]: { ...being, bank: trade.bank } },
    };
  }
  if (state.profile !== 'master') {
    return state;
  }
  const level = Math.max(0, Math.min(ROOM_LEVELS[action.room], Math.round(action.level)));
  return action.type === 'earnHome'
    ? withHomeEarned(state, action.room, level)
    : withLevel(state, action.room, level);
}
