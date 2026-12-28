import { PORTABLE_DEVICE } from '../gems/devices.ts';
import type { NewPiece } from '../state/actions.ts';
import { beingOf, withBeing } from '../state/beings.ts';
import type { GameState } from '../state/gameState.ts';
import { newPieceFor } from '../state/pieces.ts';
import { accepts, pieceAt, type SlotRef, withPieceAt } from './slots.ts';

export type MasterSlotAction =
  | { readonly type: 'setSlot'; readonly slot: SlotRef; readonly piece: NewPiece | null }
  | { readonly type: 'stashSlot'; readonly slot: SlotRef }
  | { readonly type: 'setDevice'; readonly copies: number; readonly owned: boolean };

function setSlot(state: GameState, slot: SlotRef, wanted: NewPiece | null): GameState {
  const being = beingOf(state, slot.character);
  const there = being && pieceAt(being, slot);
  if (!being || there === undefined) {
    return state;
  }
  if (wanted === null) {
    return there === null || slot.area === 'core'
      ? state
      : withBeing(state, withPieceAt(being, slot, null));
  }
  const piece = newPieceFor(state, wanted);
  return piece && accepts(state, slot, piece)
    ? withBeing(state, withPieceAt(being, slot, piece))
    : state;
}

export function freeBankSlot(state: GameState, character: string): number {
  return beingOf(state, character)?.bank.indexOf(null) ?? -1;
}

function stashSlot(state: GameState, slot: SlotRef): GameState {
  const being = beingOf(state, slot.character);
  const there = being && pieceAt(being, slot);
  const free = freeBankSlot(state, slot.character);
  if (!being || !there || slot.area === 'bank' || slot.area === 'core' || free < 0) {
    return state;
  }
  const emptied = withPieceAt(being, slot, null);
  return withBeing(
    state,
    withPieceAt(emptied, { character: being.id, area: 'bank', index: free }, there),
  );
}

function setDevice(state: GameState, copies: number, owned: boolean): GameState {
  if (copies !== PORTABLE_DEVICE || state.devices.includes(copies) === owned) {
    return state;
  }
  const devices = owned
    ? [...state.devices, copies].sort((a, b) => a - b)
    : state.devices.filter((each) => each !== copies);
  return { ...state, devices };
}

export function reduceMasterSlots(state: GameState, action: MasterSlotAction): GameState {
  if (state.profile !== 'master') {
    return state;
  }
  switch (action.type) {
    case 'setSlot':
      return setSlot(state, action.slot, action.piece);
    case 'stashSlot':
      return stashSlot(state, action.slot);
    case 'setDevice':
      return setDevice(state, action.copies, action.owned);
  }
}
