import type { Character, GameState, Piece, WeaponPiece } from '../state/gameState.ts';
import {
  GEM_TYPES,
  type Gem,
  gemFitsWeapon,
  HIGHEST_RARITY,
  LOWEST_RARITY,
  MOST_SKILL_USES,
  REST_KINDS,
  SKILL_AREAS,
  SKILL_EFFECTS,
  SKILL_TARGETS,
  type Skill,
  STATS,
  WEAPON_ICONS,
  type Weapon,
} from './gems.ts';
import { evolutionsCover } from './merging.ts';

export const LONGEST_NAME = 40;
export const LONGEST_DESCRIPTION = 300;
export const LARGEST_BONUS = 99;
export const LARGEST_WEAPON_VALUE = 99;
export const MOST_WEAPON_GEM_SLOTS = 6;
export const LONGEST_RANGE = 20;
export const LARGEST_SKILL_SIZE = 10;
export const LONGEST_SKILL_DISTANCE = 20;
export const LONGEST_COOLDOWN = 10;

export type GemDraft = Omit<Gem, 'id'>;
export type WeaponDraft = Omit<Weapon, 'id'>;

export type DraftProblem =
  | 'name_missing'
  | 'name_too_long'
  | 'description_too_long'
  | 'rarity_out_of_range'
  | 'value_out_of_range'
  | 'type_locked'
  | 'unknown_type'
  | 'slots_in_use'
  | 'evolution_not_allowed'
  | 'unknown_family'
  | 'evolution_gaps'
  | 'unknown_skill';

function isWhole(value: number, lowest: number, highest: number): boolean {
  return Number.isInteger(value) && value >= lowest && value <= highest;
}

export function nameProblems(name: string): DraftProblem[] {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return ['name_missing'];
  }
  return trimmed.length > LONGEST_NAME ? ['name_too_long'] : [];
}

function rarityProblems(rarity: number): DraftProblem[] {
  return isWhole(rarity, LOWEST_RARITY, HIGHEST_RARITY) ? [] : ['rarity_out_of_range'];
}

function skillFits(skill: Skill): boolean {
  return (
    isWhole(skill.size, 1, LARGEST_SKILL_SIZE) &&
    isWhole(skill.distance, 0, LONGEST_SKILL_DISTANCE) &&
    isWhole(skill.cooldown, 0, LONGEST_COOLDOWN) &&
    isWhole(skill.uses, 0, MOST_SKILL_USES) &&
    REST_KINDS.includes(skill.restoredBy) &&
    (skill.range === null || isWhole(skill.range, 1, LONGEST_RANGE))
  );
}

function skillKnown(skill: Skill): boolean {
  return (
    SKILL_EFFECTS.includes(skill.effect) &&
    SKILL_AREAS.includes(skill.area) &&
    SKILL_TARGETS.includes(skill.affects)
  );
}

export function evolutionChoices(state: GameState, draft: GemDraft, id?: string): Gem[] {
  return Object.values(state.gems).filter((gem) => gem.type === draft.type && gem.id !== id);
}

function evolutionFits(state: GameState, draft: GemDraft, id?: string): boolean {
  return draft.evolutions.every((row) =>
    evolutionChoices(state, draft, id).some((gem) => gem.id === row.gem),
  );
}

export function castable(state: GameState): Gem[] {
  return Object.values(state.gems).filter((gem) => gem.type === 'skill');
}

function castsFit(state: GameState, draft: GemDraft): boolean {
  if (draft.type !== 'consumable') {
    return draft.casts === null;
  }
  return castable(state).some((gem) => gem.id === draft.casts);
}

export function gemProblems(state: GameState, draft: GemDraft, id?: string): DraftProblem[] {
  const before = id === undefined ? undefined : state.gems[id];
  const bonusesFit = STATS.every((stat) =>
    isWhole(draft.bonus[stat] ?? 0, -LARGEST_BONUS, LARGEST_BONUS),
  );
  return [
    ...nameProblems(draft.name),
    ...(draft.description.length > LONGEST_DESCRIPTION ? ['description_too_long' as const] : []),
    ...rarityProblems(draft.rarity),
    ...(bonusesFit && skillFits(draft.skill) ? [] : ['value_out_of_range' as const]),
    ...(GEM_TYPES.includes(draft.type) && skillKnown(draft.skill) ? [] : ['unknown_type' as const]),
    ...(before && before.type !== draft.type ? ['type_locked' as const] : []),
    ...(evolutionFits(state, draft, id) ? [] : ['evolution_not_allowed' as const]),
    ...(evolutionsCover(draft.evolutions) ? [] : ['evolution_gaps' as const]),
    ...(draft.family === null || draft.family in state.gemFamilies
      ? []
      : ['unknown_family' as const]),
    ...(castsFit(state, draft) ? [] : ['unknown_skill' as const]),
  ];
}

function weaponPieces(state: GameState): WeaponPiece[] {
  const fromCharacter = (character: Character): (Piece | null)[] => [
    ...character.weapons,
    ...character.bank,
  ];
  return [
    ...[...Object.values(state.characters), ...Object.values(state.monsters)].flatMap(
      fromCharacter,
    ),
    state.hand,
  ].filter((piece): piece is WeaponPiece => piece?.kind === 'weapon');
}

export function weaponProblems(state: GameState, draft: WeaponDraft, id?: string): DraftProblem[] {
  const valuesFit =
    isWhole(draft.baseAttack, 0, LARGEST_WEAPON_VALUE) &&
    isWhole(draft.armourClassReduction, 0, LARGEST_WEAPON_VALUE) &&
    isWhole(draft.gemSlots, 0, MOST_WEAPON_GEM_SLOTS) &&
    isWhole(draft.range, 1, LONGEST_RANGE);
  const slotsInUse =
    id !== undefined &&
    weaponPieces(state).some(
      (piece) => piece.weapon === id && piece.gems.slice(draft.gemSlots).some(Boolean),
    );
  const evolutionsFit = draft.evolutions.every(
    (row) => row.weapon !== id && row.weapon in state.weapons,
  );
  const gemsFit =
    draft.gems.length <= draft.gemSlots &&
    draft.gems.every((gem) => {
      const found = state.gems[gem];
      return found !== undefined && gemFitsWeapon(found, { ...draft, id: id ?? '' });
    });
  return [
    ...nameProblems(draft.name),
    ...rarityProblems(draft.rarity),
    ...(valuesFit ? [] : ['value_out_of_range' as const]),
    ...(evolutionsFit ? [] : ['evolution_not_allowed' as const]),
    ...(evolutionsCover(draft.evolutions) ? [] : ['evolution_gaps' as const]),
    ...(gemsFit ? [] : ['unknown_skill' as const]),
    ...(WEAPON_ICONS.includes(draft.icon) ? [] : ['unknown_type' as const]),
    ...(slotsInUse ? ['slots_in_use' as const] : []),
  ];
}

export function nextId(taken: Readonly<Record<string, unknown>>, prefix: string): string {
  let number = Object.keys(taken).length + 1;
  while (`${prefix}_${number}` in taken) {
    number += 1;
  }
  return `${prefix}_${number}`;
}

function resized(piece: WeaponPiece, base: number): WeaponPiece {
  const slots = base + (piece.extraSlot ? 1 : 0);
  const gems = piece.gems.slice(0, slots);
  while (gems.length < slots) {
    gems.push(null);
  }
  return { ...piece, gems };
}

export function withWeaponSlots(state: GameState, id: string, slots: number): GameState {
  const withSlots = <T extends Piece | null>(piece: T): T =>
    piece?.kind === 'weapon' && piece.weapon === id ? (resized(piece, slots) as T) : piece;
  const refit = <T extends Character>(beings: Readonly<Record<string, T>>): Record<string, T> =>
    Object.fromEntries(
      Object.entries(beings).map(([key, being]) => [
        key,
        { ...being, weapons: being.weapons.map(withSlots), bank: being.bank.map(withSlots) },
      ]),
    );
  return {
    ...state,
    characters: refit(state.characters),
    monsters: refit(state.monsters),
    hand: withSlots(state.hand),
  };
}
