import { isCreating } from '../character/creation.ts';
import { accepts, mayTakeOut, pieceAt, type SlotRef, withPieceAt } from '../character/slots.ts';
import type { GrowingArea } from './actions.ts';
import { beingOf, withBeing } from './beings.ts';
import type { Character, GameState } from './gameState.ts';

export function touchSlot(state: GameState, slot: SlotRef): GameState {
  const character = beingOf(state, slot.character);
  if (isCreating(character)) {
    return state;
  }
  const there = character && pieceAt(character, slot);
  if (!character || there === undefined) {
    return state;
  }
  const swapsCore = slot.area === 'core' && state.profile === 'master' && state.hand !== null;
  if (there && !swapsCore && !mayTakeOut(state, slot, there)) {
    return state;
  }
  if (!state.hand) {
    return there ? { ...withBeing(state, withPieceAt(character, slot, null)), hand: there } : state;
  }
  if (!accepts(state, slot, state.hand)) {
    return state;
  }
  return { ...withBeing(state, withPieceAt(character, slot, state.hand)), hand: there };
}

function sameSlot(a: SlotRef, b: SlotRef): boolean {
  return (
    a.character === b.character &&
    a.area === b.area &&
    a.index === b.index &&
    (a.gemIndex ?? null) === (b.gemIndex ?? null)
  );
}

export function moveSlot(state: GameState, from: SlotRef, to: SlotRef): GameState {
  if (state.hand !== null || sameSlot(from, to)) {
    return state;
  }
  const held = touchSlot(state, from);
  if (held.hand === null) {
    return state;
  }
  const placed = touchSlot(held, to);
  if (placed === held) {
    return state;
  }
  const settled = placed.hand === null ? placed : touchSlot(placed, from);
  return settled.hand === null ? settled : state;
}

export function grow(character: Character, area: GrowingArea): Character {
  return { ...character, [area]: [...character[area], null] };
}

export function shrink(character: Character, area: GrowingArea): Character {
  const slots = character[area];
  if (slots.length === 0 || slots[slots.length - 1] !== null) {
    return character;
  }
  return { ...character, [area]: slots.slice(0, -1) };
}

export function growsThere(state: GameState, id: string, area: GrowingArea): boolean {
  const monsterAreas: readonly GrowingArea[] = ['passives', 'skills'];
  return id in state.monsters ? monsterAreas.includes(area) : area !== 'skills';
}

export function changeSlots(
  state: GameState,
  id: string,
  change: (character: Character) => Character,
): GameState {
  const character = beingOf(state, id);
  return state.profile === 'master' && character ? withBeing(state, change(character)) : state;
}
