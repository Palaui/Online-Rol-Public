import type { Character, GameState } from '../state/gameState.ts';
import type { Creation, StartChoice } from './creation.ts';
import { characterStats } from './stats.ts';

const HEART = 'gem_passive_brave_heart';
const FEET = 'gem_passive_light_feet';
const SKIN = 'gem_passive_leather_skin';
const HAND = 'gem_passive_steady_hand';
const ARM = 'gem_passive_strong_arm';
const STRING = 'gem_passive_tense_string';
const ARCANA = 'gem_passive_arcana';

const FRAGILE_HEALTH = 8;
export const LIFE_GEM = HEART;

export const START_ROLES = ['tank', 'healer', 'melee', 'ranged'] as const;
type StartRole = (typeof START_ROLES)[number];

interface StartBuild {
  readonly passives: readonly string[];
  readonly weapon: string;
}

const START_BUILDS: Readonly<Record<StartRole, StartBuild>> = {
  tank: { passives: [HEART, HEART, SKIN, SKIN, SKIN, ARM], weapon: 'weapon_mace_and_buckler' },
  healer: { passives: [HEART, HEART, HEART, SKIN, HAND, ARCANA], weapon: 'weapon_pilgrim_staff' },
  melee: { passives: [ARM, ARM, HAND, HEART, HEART, SKIN], weapon: 'weapon_shepherd_spear' },
  ranged: { passives: [HAND, HAND, STRING, HEART, HEART, FEET], weapon: 'weapon_hunting_bow' },
};

export function buildChoice(
  creation: Creation,
  character: Character,
  role: StartRole,
): StartChoice | null {
  const build = START_BUILDS[role];
  const weapon = creation.weapons.findIndex((each) => each.weapon === build.weapon);
  const fits =
    weapon >= 0 &&
    build.passives.length === character.passives.length &&
    build.passives.every((gem) => creation.gems.includes(gem));
  return fits ? { passives: build.passives, weapon } : null;
}

export function isFragile(state: GameState, character: Character): boolean {
  return (
    character.passives.every((piece) => piece !== null) &&
    characterStats(state, character).health.value <= FRAGILE_HEALTH
  );
}
