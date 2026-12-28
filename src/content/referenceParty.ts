import { gemFitsWeapon } from '../core/gems/gems.ts';
import { forgedWeapon } from '../core/gems/merging.ts';
import type { GearChoice } from '../core/online/simulation.ts';
import type { Action } from '../core/state/actions.ts';
import type { GameState, WeaponPiece } from '../core/state/gameState.ts';
import { newPieceFor } from '../core/state/pieces.ts';
import { reduce } from '../core/state/reduce.ts';
import { sampleCampaign } from './sampleCampaign.ts';
import { ARCANA, ARM, FEET, HAND, HEART, SKIN, STRING } from './startGems.ts';

const SWORD = 0;
const BOW = 1;
const SPEAR = 2;
const MACE = 3;
const STAFF = 4;

interface Role {
  readonly passives: readonly string[];
  readonly weapon: number;
  readonly second: number;
}

export const REFERENCE_ROLES: Readonly<Record<string, Role>> = {
  character_nil: { passives: [HEART, HEART, SKIN, SKIN, SKIN, ARM], weapon: MACE, second: SWORD },
  character_lluc: {
    passives: [HAND, HAND, STRING, STRING, HEART, FEET],
    weapon: BOW,
    second: SPEAR,
  },
  character_greta: {
    passives: [HEART, HEART, HEART, SKIN, HAND, ARCANA],
    weapon: STAFF,
    second: SWORD,
  },
  character_berta: {
    passives: [ARM, ARM, HAND, HEART, HEART, SKIN],
    weapon: SPEAR,
    second: SWORD,
  },
};

function withSecondWeapon(state: GameState, id: string, index: number): GameState {
  const character = state.characters[id];
  const offer = state.creation?.weapons[index];
  const piece = offer && newPieceFor(state, { kind: 'weapon', ...offer });
  if (!character || piece?.kind !== 'weapon') {
    throw new Error(`no second weapon for ${id}`);
  }
  const weapons = character.weapons.map((held, slot): WeaponPiece | null =>
    slot === 1 ? piece : held,
  );
  return { ...state, characters: { ...state.characters, [id]: { ...character, weapons } } };
}

export function referenceParty(base: GameState = sampleCampaign()): GameState {
  const actions: Action[] = Object.entries(REFERENCE_ROLES).flatMap(([character, role]) => [
    { type: 'chooseStart', character, passives: role.passives, weapon: role.weapon },
    { type: 'finishCreation', character },
  ]);
  const built = actions.reduce(reduce, { ...base, profile: 'master' as const });
  return Object.entries(REFERENCE_ROLES).reduce(
    (state, [id, role]) => withSecondWeapon(state, id, role.second),
    built,
  );
}

const GREEN_WEAPONS: Readonly<Record<string, string>> = {
  weapon_old_sword: 'weapon_short_sword',
  weapon_hunting_bow: 'weapon_long_bow',
  weapon_shepherd_spear: 'weapon_spear',
  weapon_mace_and_buckler: 'weapon_iron_mace',
  weapon_pilgrim_staff: 'weapon_iron_staff',
};

const GREEN_PASSIVES: Readonly<Record<string, string>> = {
  [HEART]: 'gem_passive_steady_heart',
  [SKIN]: 'gem_passive_stone_skin',
  [FEET]: 'gem_passive_wind_feet',
  [HAND]: 'gem_passive_sure_hand',
  [ARM]: 'gem_passive_heavy_arm',
  [STRING]: 'gem_passive_taut_string',
  [ARCANA]: 'gem_passive_arcana_green',
};

function withEachCharacter(
  state: GameState,
  change: (character: GameState['characters'][string]) => GameState['characters'][string],
): GameState {
  return {
    ...state,
    characters: Object.fromEntries(
      Object.entries(state.characters).map(([id, character]) => [id, change(character)]),
    ),
  };
}

function upgraded(
  state: GameState,
  piece: WeaponPiece | null,
  gear: Readonly<Record<string, string>>,
): WeaponPiece | null {
  const better = piece && state.weapons[gear[piece.weapon] ?? ''];
  return better ? forgedWeapon(better) : piece;
}

export function seasoned(state: GameState): GameState {
  return withEachCharacter(state, (character) => ({
    ...character,
    passives: character.passives.map((piece) =>
      piece ? { ...piece, gem: GREEN_PASSIVES[piece.gem] ?? piece.gem } : piece,
    ),
    weapons: character.weapons.map((piece) => upgraded(state, piece, GREEN_WEAPONS)),
  }));
}

const VETERAN_BLUES = 2;

export function veteran(state: GameState): GameState {
  return withEachCharacter(seasoned(state), (character) => ({
    ...character,
    passives: character.passives.map((piece, slot) => {
      const first = state.characters[character.id]?.passives[slot];
      const blue = first ? BLUE_GEAR[first.gem] : undefined;
      return slot < VETERAN_BLUES && blue ? { kind: 'gem', gem: blue } : piece;
    }),
  }));
}

const BLUE_GEAR: Readonly<Record<string, string>> = {
  [HEART]: 'gem_passive_oak_heart',
  [SKIN]: 'gem_passive_granite_skin',
  [FEET]: 'gem_passive_storm_feet',
  [HAND]: 'gem_passive_true_hand',
  [ARM]: 'gem_passive_mighty_arm',
  [STRING]: 'gem_passive_strong_string',
  [ARCANA]: 'gem_passive_arcana_blue',
  weapon_old_sword: 'weapon_long_sword',
  weapon_hunting_bow: 'weapon_yew_bow',
  weapon_shepherd_spear: 'weapon_partisan',
  weapon_mace_and_buckler: 'weapon_steel_mace',
  weapon_pilgrim_staff: 'weapon_oak_staff',
};

const PURPLE_GEAR: Readonly<Record<string, string>> = {
  [HEART]: 'gem_passive_iron_heart',
  [SKIN]: 'gem_passive_basalt_skin',
  [FEET]: 'gem_passive_lightning_feet',
  [HAND]: 'gem_passive_hawk_hand',
  [ARM]: 'gem_passive_giant_arm',
  [STRING]: 'gem_passive_great_string',
  [ARCANA]: 'gem_passive_arcana_purple',
  weapon_old_sword: 'weapon_bright_sword',
  weapon_hunting_bow: 'weapon_ash_bow',
  weapon_shepherd_spear: 'weapon_pike',
  weapon_mace_and_buckler: 'weapon_tower_mace',
  weapon_pilgrim_staff: 'weapon_elder_staff',
};

function geared(state: GameState, gear: Readonly<Record<string, string>>): GameState {
  return withEachCharacter(state, (character) => ({
    ...character,
    passives: character.passives.map((piece) =>
      piece ? { ...piece, gem: gear[piece.gem] ?? piece.gem } : piece,
    ),
    weapons: character.weapons.map((piece) => upgraded(state, piece, gear)),
  }));
}

export function valleyBest(state: GameState): GameState {
  return geared(state, BLUE_GEAR);
}

const PURPLE_PARTY_PASSIVES = ['gem_weapon_razor_edge', 'gem_weapon_armour_breaker'] as const;

function withFoundPassive(state: GameState, piece: WeaponPiece | null): WeaponPiece | null {
  const weapon = piece && state.weapons[piece.weapon];
  const empty = piece ? piece.gems.indexOf(null) : -1;
  const passive = PURPLE_PARTY_PASSIVES.find((id) => {
    const gem = state.gems[id];
    return weapon && gem && gemFitsWeapon(gem, weapon);
  });
  if (!piece || empty < 0 || !passive || state.weapons[piece.weapon]?.magic) {
    return piece;
  }
  return {
    ...piece,
    gems: piece.gems.map((gem, slot) => (slot === empty ? { kind: 'gem', gem: passive } : gem)),
  };
}

export function purpleParty(state: GameState): GameState {
  return withEachCharacter(geared(state, PURPLE_GEAR), (character) => ({
    ...character,
    weapons: character.weapons.map((piece) => withFoundPassive(state, piece)),
  }));
}

export const REFERENCE_TIERS: Readonly<Record<string, (state: GameState) => GameState>> = {
  start: (state) => state,
  seasoned,
  veteran,
  blue: valleyBest,
};

const WORN_GEMS = 4;

export function worn(state: GameState): GameState {
  return withEachCharacter(state, (character) => ({
    ...character,
    passives: character.passives.map((piece, slot) => (slot < WORN_GEMS ? piece : null)),
    weapons: character.weapons.map((piece, slot) => (slot === 0 ? piece : null)),
  }));
}

export const GEAR_LEVELS = ['worn', 'start', 'seasoned', 'veteran', 'blue', 'purple'] as const;
export type GearLevel = (typeof GEAR_LEVELS)[number];

const GEAR: Readonly<Record<GearLevel, (state: GameState) => GameState>> = {
  worn,
  start: (state) => state,
  seasoned,
  veteran,
  blue: valleyBest,
  purple: purpleParty,
};

export function partyWithGear(base: GameState, gear: GearLevel): GameState {
  return GEAR[gear](referenceParty(base));
}

const CHOICE_STEPS: Readonly<Record<GearChoice, number>> = {
  weaker: -1,
  expected: 0,
  stronger: 1,
  muchStronger: 2,
};

export function gearFor(expected: GearLevel, choice: GearChoice): GearLevel {
  const at = GEAR_LEVELS.indexOf(expected) + CHOICE_STEPS[choice];
  return GEAR_LEVELS[Math.max(0, Math.min(GEAR_LEVELS.length - 1, at))] ?? expected;
}
