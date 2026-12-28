import type { GameState } from '../state/gameState.ts';
import type { Work, WorkRoom } from './works.ts';

export const HOME_ROOMS = [
  'storage',
  'forge',
  'alchemy',
  'jewellery',
  'garden',
  'kitchen',
] as const;
export type HomeRoom = (typeof HOME_ROOMS)[number];

export const ROOM_LEVELS: Readonly<Record<HomeRoom, number>> = {
  storage: 5,
  forge: 5,
  alchemy: 5,
  jewellery: 4,
  garden: 3,
  kitchen: 3,
};

export interface Home {
  readonly levels: Readonly<Partial<Record<HomeRoom, number>>>;
  readonly earned: readonly string[];
  readonly works?: Readonly<Partial<Record<WorkRoom, Work>>>;
  readonly picked?: Readonly<Record<string, number>>;
  readonly crafted?: readonly string[];
  readonly bedrooms?: Readonly<Record<string, number>>;
}

export function emptyHome(): Home {
  return { levels: {}, earned: [] };
}

export function isHomeRoom(value: unknown): value is HomeRoom {
  return HOME_ROOMS.some((room) => room === value);
}

export function upgradeKey(room: HomeRoom, level: number): string {
  return `${room}:${level}`;
}

export function homeLevel(state: GameState, room: HomeRoom): number {
  return state.home.levels[room] ?? 0;
}

export function withHomeEarned(state: GameState, room: HomeRoom, level: number): GameState {
  const key = upgradeKey(room, level);
  return level <= homeLevel(state, room) || state.home.earned.includes(key)
    ? state
    : { ...state, home: { ...state.home, earned: [...state.home.earned, key] } };
}
