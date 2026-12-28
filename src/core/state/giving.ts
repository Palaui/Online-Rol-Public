import { isCreating } from '../character/creation.ts';
import type { GameState } from './gameState.ts';
import { mayHandle } from './spoils.ts';

export type GiveAction = {
  readonly type: 'givePiece';
  readonly from: string;
  readonly index: number;
  readonly to: string;
};

export function mayGiveTo(state: GameState, from: string, to: string): boolean {
  const receiver = state.characters[to];
  return (
    from !== to &&
    receiver !== undefined &&
    !isCreating(receiver) &&
    mayHandle(state, from) &&
    (state.fight === null || state.fight.exploring)
  );
}

export function reduceGiving(state: GameState, action: GiveAction): GameState {
  const giver = state.characters[action.from];
  const receiver = state.characters[action.to];
  const piece = giver?.bank[action.index];
  if (!giver || !receiver || !piece || piece.kind === 'device') {
    return state;
  }
  const slot = receiver.bank.indexOf(null);
  if (slot < 0 || !mayGiveTo(state, giver.id, receiver.id)) {
    return state;
  }
  return {
    ...state,
    characters: {
      ...state.characters,
      [giver.id]: {
        ...giver,
        bank: giver.bank.map((each, at) => (at === action.index ? null : each)),
      },
      [receiver.id]: {
        ...receiver,
        bank: receiver.bank.map((each, at) => (at === slot ? piece : each)),
      },
    },
  };
}
