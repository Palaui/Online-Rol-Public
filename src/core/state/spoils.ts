import { isCreating } from '../character/creation.ts';
import { withWounds } from '../character/health.ts';
import { accepts, mayTakeOut, pieceAt, type SlotRef, withPieceAt } from '../character/slots.ts';
import { skillAmount } from '../fight/attack.ts';
import { weaponryOf } from '../fight/attackChoices.ts';
import { currentFighter } from '../fight/fight.ts';
import { isFood } from '../food/foodBag.ts';
import { withDevice } from '../gems/devices.ts';
import type { Gem } from '../gems/gems.ts';
import type { Action } from './actions.ts';
import { mayActFor, withCharacter } from './beings.ts';
import type { Character, GameState, Piece } from './gameState.ts';

export type SpoilsAction =
  | { readonly type: 'takeSpoil'; readonly character: string; readonly index: number }
  | { readonly type: 'equipSpoil'; readonly character: string; readonly index: number }
  | {
      readonly type: 'placeSpoil';
      readonly character: string;
      readonly index: number;
      readonly slot: SlotRef;
    }
  | {
      readonly type: 'useSpoil';
      readonly character: string;
      readonly index: number;
      readonly face: number;
      readonly at: number;
      readonly reason: string;
    }
  | { readonly type: 'dropFromBank'; readonly character: string; readonly index: number };

export function spoilsAfter(state: GameState, found: readonly Piece[]): Piece[] {
  return found.length > 0 ? [...found] : [...state.spoils];
}

export function mayHandle(state: GameState, character: string): boolean {
  const who = state.characters[character];
  return who !== undefined && !isCreating(who) && mayActFor(state, character);
}

function slotsOf(character: Character): SlotRef[] {
  const id = character.id;
  return [
    ...character.weapons.map((_, index): SlotRef => ({ character: id, area: 'weapons', index })),
    ...character.passives.map((_, index): SlotRef => ({ character: id, area: 'passives', index })),
    ...character.skills.map((_, index): SlotRef => ({ character: id, area: 'skills', index })),
    ...character.weapons.flatMap((weapon, index) =>
      (weapon?.gems ?? []).map(
        (_, gemIndex): SlotRef => ({ character: id, area: 'weaponGems', index, gemIndex }),
      ),
    ),
  ];
}

function freeSlotFor(state: GameState, character: Character, piece: Piece): SlotRef | null {
  return (
    slotsOf(character).find(
      (slot) => pieceAt(character, slot) === null && accepts(state, slot, piece),
    ) ?? null
  );
}

function without(state: GameState, index: number): GameState {
  return { ...state, spoils: state.spoils.filter((_, at) => at !== index) };
}

function takeSpoil(state: GameState, id: string, index: number): GameState {
  const character = state.characters[id];
  const piece = state.spoils[index];
  if (!character || !piece || !mayHandle(state, id)) {
    return state;
  }
  if (piece.kind === 'device') {
    return withDevice(without(state, index), piece.copies);
  }
  if (isFood(state, piece)) {
    const free = state.foodBag.indexOf(null);
    return free < 0
      ? state
      : {
          ...without(state, index),
          foodBag: state.foodBag.map((each, at) => (at === free ? piece : each)),
        };
  }
  const slot = character.bank.indexOf(null);
  if (slot < 0) {
    return state;
  }
  const bank = character.bank.map((each, at) => (at === slot ? piece : each));
  return withCharacter(without(state, index), { ...character, bank });
}

function equipSpoil(state: GameState, id: string, index: number): GameState {
  const character = state.characters[id];
  const piece = state.spoils[index];
  const slot = character && piece ? freeSlotFor(state, character, piece) : null;
  if (!character || !piece || !slot || !mayHandle(state, id)) {
    return state;
  }
  return withCharacter(without(state, index), withPieceAt(character, slot, piece));
}

function placeSpoil(state: GameState, id: string, index: number, slot: SlotRef): GameState {
  const character = state.characters[id];
  const piece = state.spoils[index];
  if (!character || !piece || slot.character !== id || !mayHandle(state, id)) {
    return state;
  }
  const there = pieceAt(character, slot);
  if (there === undefined || slot.area === 'core' || slot.area === 'bank') {
    return state;
  }
  if (!accepts(state, slot, piece) || (there && !mayTakeOut(state, slot, there))) {
    return state;
  }
  const free = character.bank.indexOf(null);
  if (there && free < 0) {
    return state;
  }
  const placed = withPieceAt(character, slot, piece);
  const bank = there ? placed.bank.map((each, at) => (at === free ? there : each)) : placed.bank;
  return withCharacter(without(state, index), { ...placed, bank });
}

function selfCast(state: GameState, piece: Piece | undefined): Gem | null {
  const consumable = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
  const cast =
    consumable?.type === 'consumable' && consumable.casts
      ? state.gems[consumable.casts]
      : undefined;
  const effect = cast?.skill.effect;
  return cast?.type === 'skill' &&
    cast.skill.affects !== 'foes' &&
    (effect === 'heal' || effect === 'restore')
    ? cast
    : null;
}

type SpoilUse = 'now' | 'turn' | null;

export function spoilUse(state: GameState, id: string, index: number): SpoilUse {
  const character = state.characters[id];
  if (!character || !selfCast(state, state.spoils[index]) || !mayHandle(state, id)) {
    return null;
  }
  const fight = state.fight;
  const fighter = fight?.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === id,
  );
  if (!fight || !fighter) {
    return 'now';
  }
  const current = currentFighter(fight);
  return current?.id === fighter.id && !fighter.acted && character.bank.includes(null)
    ? 'turn'
    : null;
}

function usedNow(state: GameState, character: Character, cast: Gem): GameState {
  if (cast.skill.effect === 'restore') {
    const { [character.id]: _, ...others } = state.spentUses;
    return { ...state, spentUses: others };
  }
  const amount = skillAmount({
    key: cast.id,
    gem: cast.id,
    name: cast.name,
    baseAttack: 0,
    armourClassReduction: 0,
    range: cast.skill.range ?? 1,
    ranged: cast.skill.ranged ?? false,
    bonus: cast.bonus,
    skill: cast.skill,
  });
  return withCharacter(state, withWounds(state, character, -amount));
}

function useSpoil(
  state: GameState,
  action: Extract<SpoilsAction, { type: 'useSpoil' }>,
  play: (state: GameState, action: Action) => GameState,
): GameState {
  const how = spoilUse(state, action.character, action.index);
  const character = state.characters[action.character];
  const cast = selfCast(state, state.spoils[action.index]);
  if (!how || !character || !cast) {
    return state;
  }
  if (how === 'now') {
    return usedNow(without(state, action.index), character, cast);
  }
  const fighter = state.fight?.fighters.find(
    (each) => each.source.kind === 'character' && each.source.id === action.character,
  );
  const slot = character.bank.indexOf(null);
  const taken = takeSpoil(state, action.character, action.index);
  const holder = taken.characters[action.character];
  if (!fighter || !holder || weaponryOf(taken, holder, { kind: 'bank', slot }) === null) {
    return state;
  }
  const used = play(taken, {
    type: 'attack',
    fighter: fighter.id,
    choice: { kind: 'bank', slot },
    target: fighter.tile,
    face: action.face,
    at: action.at,
    reason: action.reason,
  });
  return used === taken ? state : used;
}

function dropFromBank(state: GameState, id: string, index: number): GameState {
  const character = state.characters[id];
  if (!character?.bank[index] || !mayHandle(state, id)) {
    return state;
  }
  return withCharacter(state, {
    ...character,
    bank: character.bank.map((each, at) => (at === index ? null : each)),
  });
}

export function reduceSpoils(
  state: GameState,
  action: SpoilsAction,
  play: (state: GameState, action: Action) => GameState,
): GameState {
  switch (action.type) {
    case 'placeSpoil':
      return placeSpoil(state, action.character, action.index, action.slot);
    case 'useSpoil':
      return useSpoil(state, action, play);
    case 'takeSpoil':
      return takeSpoil(state, action.character, action.index);
    case 'equipSpoil':
      return equipSpoil(state, action.character, action.index);
    case 'dropFromBank':
      return dropFromBank(state, action.character, action.index);
  }
}
