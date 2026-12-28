import type { CampaignLobby } from '../online/lobby.ts';
import type { ReliefImages } from '../online/protocol.ts';
import type { Seat } from '../online/seats.ts';
import type { Action } from './actions.ts';
import type { GameState } from './gameState.ts';
import { reduce } from './reduce.ts';

export type Listener = (state: GameState) => void;

export interface Store {
  getState(): GameState;
  dispatch(action: Action): void;
  subscribe(listener: Listener): () => void;
  readonly seat?: Seat;
  readonly lobby?: CampaignLobby;
  readonly askRelief?: () => Promise<ReliefImages>;
  readonly report?: (words: string) => Promise<void>;
}

export function createStore(initialState: GameState): Store {
  let state = initialState;
  const listeners = new Set<Listener>();
  return {
    getState: () => state,
    dispatch(action) {
      const next = reduce(state, action);
      if (next === state) {
        return;
      }
      state = next;
      for (const listener of listeners) {
        listener(state);
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
