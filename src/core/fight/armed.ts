import { movesUser, type SkillEffect } from '../gems/gems.ts';
import type { Character, GameState } from '../state/gameState.ts';
import {
  type AttackChoice,
  attackChoicesOf,
  choiceKey,
  roundsToWait,
  type Weaponry,
  weaponryOf,
} from './attackChoices.ts';
import type { Fight, Fighter } from './fight.ts';
import { usesLeft } from './uses.ts';

const AMBUSHES: readonly SkillEffect[] = ['damage', 'charge', 'push', 'pull', 'throw'];

const MENDS: readonly SkillEffect[] = ['heal', 'revive', 'restore', 'cleanse'];

export function startsAFight(weaponry: Weaponry): boolean {
  return AMBUSHES.includes(weaponry.skill.effect);
}

export function mends(weaponry: Weaponry): boolean {
  return MENDS.includes(weaponry.skill.effect) && weaponry.skill.affects === 'allies';
}

function loaded(fight: Fight, fighter: Fighter, choice: AttackChoice): boolean {
  return (
    choice.kind !== 'weapon' ||
    fighter.reloading?.weapon !== choice.weapon ||
    fighter.reloading.round !== fight.round
  );
}

function thrownAllows(fighter: Fighter, choice: AttackChoice, weaponry: Weaponry): boolean {
  const effect = weaponry.skill.effect;
  const fetching = effect === 'recall' || effect === 'warp';
  if (choice.kind !== 'weapon') {
    return true;
  }
  return fighter.thrown?.weapon === choice.weapon ? fetching : !fetching;
}

export function choiceAllowed(
  fight: Fight,
  fighter: Fighter,
  choice: AttackChoice,
  weaponry: Weaponry,
): boolean {
  return (
    loaded(fight, fighter, choice) &&
    thrownAllows(fighter, choice, weaponry) &&
    (!fight.exploring || choice.kind === 'bank' || startsAFight(weaponry) || mends(weaponry))
  );
}

export function readyWeaponry(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  being: Character,
  choice: AttackChoice,
): Weaponry | null {
  const found = weaponryOf(state, being, choice);
  const weaponry = found && choiceAllowed(fight, fighter, choice, found) ? found : null;
  return weaponry &&
    roundsToWait(fight, fighter, weaponry) === 0 &&
    usesLeft(state, fighter, weaponry) !== 0
    ? weaponry
    : null;
}

export function travelsWithSkill(weaponry: Weaponry): boolean {
  return movesUser(weaponry.skill.effect) || weaponry.skill.effect === 'charge';
}

export function wantedChoice(
  tools: { readonly attackChoice: AttackChoice; readonly armedFor: string | null },
  fighter: Fighter,
): AttackChoice | null {
  return tools.armedFor === fighter.id ? tools.attackChoice : null;
}

export function armedChoice(
  state: GameState,
  fight: Fight,
  fighter: Fighter,
  being: Character,
  wanted: AttackChoice | null,
): AttackChoice | null {
  if (fighter.acted) {
    return null;
  }
  const choices = attackChoicesOf(state, being);
  const kept =
    wanted && choices.find((choice) => choiceKey(choice) === choiceKey(wanted)) ? wanted : null;
  if (kept && readyWeaponry(state, fight, fighter, being, kept)) {
    return kept;
  }
  return (
    choices.find((choice) => {
      const weaponry = readyWeaponry(state, fight, fighter, being, choice);
      return weaponry !== null && !travelsWithSkill(weaponry) && choice.kind !== 'bank';
    }) ?? null
  );
}
