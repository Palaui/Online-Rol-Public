import { type GemTrait, PLAIN_SKILL, type Skill, type StatBonus } from '../gems/gems.ts';
import type { Character, GameState } from '../state/gameState.ts';
import { MELEE_RANGE } from './attackReach.ts';
import type { Fight, Fighter } from './fight.ts';

export type AttackChoice =
  | { readonly kind: 'bare' }
  | { readonly kind: 'weapon'; readonly weapon: number; readonly skill: number | null }
  | { readonly kind: 'monster'; readonly skill: number }
  | { readonly kind: 'bank'; readonly slot: number };

export const BARE_HANDS: AttackChoice = { kind: 'bare' };

export interface Weaponry {
  readonly key: string;
  readonly gem: string | null;
  readonly name: string;
  readonly baseAttack: number;
  readonly armourClassReduction: number;
  readonly range: number;
  readonly ranged: boolean;
  readonly magic?: boolean;
  readonly bonus: StatBonus;
  readonly skill: Skill;
  readonly traits?: readonly GemTrait[];
}

export function choiceKey(choice: AttackChoice): string {
  switch (choice.kind) {
    case 'bare':
      return 'bare';
    case 'weapon':
      return choice.skill === null ? `w${choice.weapon}` : `w${choice.weapon}s${choice.skill}`;
    case 'monster':
      return `m${choice.skill}`;
    case 'bank':
      return `b${choice.slot}`;
  }
}

export function weaponryOf(
  state: GameState,
  being: Character,
  choice: AttackChoice,
): Weaponry | null {
  const key = choiceKey(choice);
  if (choice.kind === 'bare') {
    return {
      key,
      gem: null,
      name: '',
      baseAttack: 0,
      armourClassReduction: 0,
      range: MELEE_RANGE,
      ranged: false,
      bonus: {},
      skill: PLAIN_SKILL,
    };
  }
  if (choice.kind === 'bank') {
    const piece = being.bank[choice.slot];
    const consumable = piece?.kind === 'gem' ? state.gems[piece.gem] : undefined;
    const cast =
      consumable?.type === 'consumable' && consumable.casts
        ? state.gems[consumable.casts]
        : undefined;
    return consumable && cast?.type === 'skill'
      ? {
          key,
          gem: null,
          name: consumable.name,
          baseAttack: 0,
          armourClassReduction: 0,
          range: cast.skill.range ?? MELEE_RANGE,
          ranged: cast.skill.ranged ?? false,
          bonus: cast.bonus,
          skill: { ...cast.skill, cooldown: 0, uses: 0 },
          ...(consumable.trait ? { traits: [consumable.trait] } : {}),
        }
      : null;
  }
  if (choice.kind === 'monster') {
    const piece = being.skills[choice.skill];
    const gem = piece && state.gems[piece.gem];
    return gem?.type === 'skill'
      ? {
          key,
          gem: gem.id,
          name: gem.name,
          baseAttack: 0,
          armourClassReduction: 0,
          range: gem.skill.range ?? MELEE_RANGE,
          ranged: gem.skill.ranged ?? false,
          bonus: gem.bonus,
          skill: gem.skill,
        }
      : null;
  }
  const piece = being.weapons[choice.weapon];
  const weapon = piece && state.weapons[piece.weapon];
  if (!piece || !weapon) {
    return null;
  }
  const traits = piece.gems.flatMap((each, slot) => {
    const gem = each ? state.gems[each.gem] : undefined;
    const counts = gem?.type !== 'skill' || slot === choice.skill;
    return gem?.trait && counts ? [gem.trait] : [];
  });
  const base = {
    key,
    gem: null,
    name: weapon.name,
    baseAttack: weapon.baseAttack,
    armourClassReduction: weapon.armourClassReduction,
    range: weapon.range,
    ranged: weapon.ranged === true || weapon.magic === true,
    magic: weapon.magic === true,
    ...(traits.length > 0 ? { traits } : {}),
  };
  if (choice.skill === null) {
    return { ...base, bonus: {}, skill: PLAIN_SKILL };
  }
  const gemPiece = piece.gems[choice.skill];
  const gem = gemPiece && state.gems[gemPiece.gem];
  return gem?.type === 'skill'
    ? {
        ...base,
        gem: gem.id,
        name: gem.name,
        range: gem.skill.range ?? weapon.range,
        ranged: gem.skill.ranged ?? (weapon.ranged === true || weapon.magic === true),
        bonus: gem.bonus,
        skill: gem.skill,
      }
    : null;
}

function choicesOf(state: GameState, being: Character): AttackChoice[] {
  const choices: AttackChoice[] = [];
  being.weapons.forEach((piece, weapon) => {
    if (!piece || !state.weapons[piece.weapon]) {
      return;
    }
    choices.push({ kind: 'weapon', weapon, skill: null });
    piece.gems.forEach((gem, skill) => {
      if (gem && state.gems[gem.gem]?.type === 'skill') {
        choices.push({ kind: 'weapon', weapon, skill });
      }
    });
  });
  being.skills.forEach((gem, skill) => {
    if (gem && state.gems[gem.gem]?.type === 'skill') {
      choices.push({ kind: 'monster', skill });
    }
  });
  being.bank.forEach((piece, slot) => {
    const choice: AttackChoice = { kind: 'bank', slot };
    const weaponry = piece?.kind === 'gem' ? weaponryOf(state, being, choice) : null;
    if (weaponry && weaponry.skill.effect !== 'camp') {
      choices.push(choice);
    }
  });
  return choices;
}

export function attackChoicesOf(state: GameState, being: Character): AttackChoice[] {
  const choices = choicesOf(state, being);
  const hasWeapon = choices.some((choice) => choice.kind === 'weapon');
  const hasBasicSkill = choices.some(
    (choice) => choice.kind === 'monster' && weaponryOf(state, being, choice)?.skill.cooldown === 0,
  );
  return hasWeapon || hasBasicSkill ? choices : [BARE_HANDS, ...choices];
}

export function roundsToWait(fight: Fight, fighter: Fighter, weaponry: Weaponry): number {
  return Math.max(0, (fighter.cooldowns[weaponry.key] ?? 0) - fight.round);
}

export function readyAt(fight: Fight, weaponry: Weaponry): number {
  return weaponry.skill.cooldown === 0 ? 0 : fight.round + weaponry.skill.cooldown + 1;
}
