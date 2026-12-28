import { gemFitsWeapon, isWeaponGem } from '../gems/gems.ts';
import type { Character, GameState, Piece } from '../state/gameState.ts';

export type SlotArea = 'core' | 'passives' | 'weapons' | 'weaponGems' | 'skills' | 'bank';

export interface SlotRef {
  readonly character: string;
  readonly area: SlotArea;
  readonly index: number;
  readonly gemIndex?: number;
}

export function pieceAt(character: Character, slot: SlotRef): Piece | null | undefined {
  switch (slot.area) {
    case 'core':
      return slot.index === 0 ? character.core : undefined;
    case 'passives':
      return character.passives[slot.index];
    case 'weapons':
      return character.weapons[slot.index];
    case 'weaponGems':
      return character.weapons[slot.index]?.gems[slot.gemIndex ?? -1];
    case 'skills':
      return character.skills[slot.index];
    case 'bank':
      return character.bank[slot.index];
  }
}

export function accepts(state: GameState, slot: SlotRef, piece: Piece): boolean {
  if (slot.area === 'bank') {
    return true;
  }
  if (slot.area === 'weapons') {
    return piece.kind === 'weapon';
  }
  if (piece.kind !== 'gem') {
    return false;
  }
  const type = state.gems[piece.gem]?.type;
  if (!type) {
    return false;
  }
  if (slot.area === 'core') {
    return type === 'core';
  }
  if (slot.area === 'passives') {
    return type === 'playerPassive';
  }
  if (slot.area === 'skills') {
    return type === 'skill';
  }
  const gem = state.gems[piece.gem];
  const held = state.characters[slot.character]?.weapons[slot.index];
  const weapon = held ? state.weapons[held.weapon] : undefined;
  return gem !== undefined && (weapon ? gemFitsWeapon(gem, weapon) : isWeaponGem(type));
}

export function mayTakeOut(state: GameState, slot: SlotRef, piece: Piece): boolean {
  if (slot.area === 'core') {
    return false;
  }
  if (state.profile === 'master' || slot.area !== 'weaponGems' || piece.kind !== 'gem') {
    return true;
  }
  const gem = state.gems[piece.gem];
  return gem?.bound !== true && (gem?.extractable ?? true);
}

function replaced<T>(items: readonly T[], index: number, item: T): T[] {
  return items.map((each, at) => (at === index ? item : each));
}

export function withPieceAt(character: Character, slot: SlotRef, piece: Piece | null): Character {
  switch (slot.area) {
    case 'core':
      return piece === null || piece.kind === 'gem' ? { ...character, core: piece } : character;
    case 'passives':
      return piece === null || piece.kind === 'gem'
        ? { ...character, passives: replaced(character.passives, slot.index, piece) }
        : character;
    case 'weapons':
      return piece === null || piece.kind === 'weapon'
        ? { ...character, weapons: replaced(character.weapons, slot.index, piece) }
        : character;
    case 'weaponGems': {
      const weapon = character.weapons[slot.index];
      if (!weapon || (piece !== null && piece.kind !== 'gem')) {
        return character;
      }
      const gems = replaced(weapon.gems, slot.gemIndex ?? -1, piece);
      return {
        ...character,
        weapons: replaced(character.weapons, slot.index, { ...weapon, gems }),
      };
    }
    case 'skills':
      return piece === null || piece.kind === 'gem'
        ? { ...character, skills: replaced(character.skills, slot.index, piece) }
        : character;
    case 'bank':
      return { ...character, bank: replaced(character.bank, slot.index, piece) };
  }
}
