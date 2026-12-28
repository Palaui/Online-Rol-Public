import { characterOfPlayer, isLogin } from '../character/player.ts';
import type { GameState } from '../state/gameState.ts';

export type Role = 'master' | 'player';

export interface Seat {
  readonly login: string;
  readonly role: Role;
}

export const MASTER_LOGIN = 'master';

export function seatOf(login: string | null | undefined, masterLogin = MASTER_LOGIN): Seat | null {
  if (!login || !isLogin(login)) {
    return null;
  }
  return { login, role: login === masterLogin ? 'master' : 'player' };
}

export function ownCharacter(state: GameState, seat: Seat): string | null {
  return seat.role === 'player' ? (characterOfPlayer(state, seat.login)?.id ?? null) : null;
}
