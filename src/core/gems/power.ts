import {
  type Gem,
  HIGHEST_RARITY,
  isSkillGem,
  LOWEST_RARITY,
  type RestKind,
  type Skill,
} from './gems.ts';

const ARMOUR_WORTH = 0.5;
const HEAL_WORTH = 1.5;
const REVIVE_WORTH = 24;
const PUSH_WORTH = 0.5;
const PUSH_STEP_WORTH = 0.25;
const OWN_RANGE_WORTH = 0.1;
const EVERYONE_SHARE = 0.7;
const COOLDOWN_WEIGHT = 0.3;
const MOVE_STEP_WORTH = { dash: 0.3, jump: 0.45, teleport: 0.6 } as const;
const CHARGE_STEP_WORTH = 0.15;
const CHARGE_DODGED_SHARE = 0.35;
const RESTORE_WORTH = 4;
const RARITIES_BELOW_POWER = 1;
const LIMITED_WORTH: Readonly<Record<RestKind, number>> = { short: 0.7, long: 0.5 };

const RAY_TILES = 3;
const CHAIN_TILES = 3;

type SkillGem = Pick<Gem, 'type' | 'bonus' | 'skill'>;

function tilesReached(skill: Skill): number {
  const side = skill.size * 2 + 1;
  switch (skill.area) {
    case 'single':
      return 1;
    case 'around':
      return side * side - 1;
    case 'line':
      return skill.size;
    case 'blast':
      return side * side;
    case 'ray':
      return RAY_TILES;
    case 'chain':
      return CHAIN_TILES;
  }
}

const SWAP_WORTH = 2;
const STATUS_WORTH = 1.5;
const FLARE_WORTH = 1;

function effectWorth(gem: SkillGem): number {
  const { skill, bonus } = gem;
  const strength = 1 + (bonus.damage ?? 0);
  switch (skill.effect) {
    case 'damage':
      return strength + (bonus.armourClassReduction ?? 0) * ARMOUR_WORTH;
    case 'heal':
      return strength * HEAL_WORTH;
    case 'revive':
      return strength * REVIVE_WORTH;
    case 'push':
    case 'pull':
      return PUSH_WORTH + skill.distance * PUSH_STEP_WORTH;
    case 'dash':
    case 'jump':
    case 'teleport':
      return skill.distance * MOVE_STEP_WORTH[skill.effect];
    case 'charge':
      return (strength + skill.distance * CHARGE_STEP_WORTH) * CHARGE_DODGED_SHARE;
    case 'restore':
      return RESTORE_WORTH;
    case 'camp':
      return 0;
    case 'swap':
      return SWAP_WORTH;
    case 'mark':
    case 'taunt':
    case 'cleanse':
    case 'cloud':
      return STATUS_WORTH;
    case 'flare':
      return FLARE_WORTH;
    case 'throw':
    case 'recall':
      return strength;
    case 'warp':
      return SWAP_WORTH;
  }
}

function skillPower(gem: SkillGem): number {
  const { skill } = gem;
  const moving = skill.effect === 'dash' || skill.effect === 'jump' || skill.effect === 'teleport';
  const area = moving || skill.effect === 'charge' ? 1 : Math.sqrt(tilesReached(skill));
  const everyone = !moving && skill.affects === 'everyone' ? EVERYONE_SHARE : 1;
  const reach = skill.range === null ? 1 : 1 + Math.max(0, skill.range - 1) * OWN_RANGE_WORTH;
  const cooldown = 1 / (1 + skill.cooldown * COOLDOWN_WEIGHT);
  const limited = skill.uses === 0 ? 1 : 1 - (1 - LIMITED_WORTH[skill.restoredBy]) / skill.uses;
  return effectWorth(gem) * area * everyone * reach * cooldown * limited;
}

export function suggestedRarity(gem: SkillGem): number | null {
  if (!isSkillGem(gem.type)) {
    return null;
  }
  const power = skillPower(gem);
  const rarity = power <= 0 ? LOWEST_RARITY : Math.round(Math.log2(power)) - RARITIES_BELOW_POWER;
  return Math.min(HIGHEST_RARITY, Math.max(LOWEST_RARITY, rarity));
}
