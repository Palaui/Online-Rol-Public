import type { PieceSet } from './pieceSets.ts';

export const GEM_TYPES = [
  'core',
  'playerPassive',
  'weaponPassive',
  'skill',
  'money',
  'consumable',
  'dust',
  'food',
] as const;
export type GemType = (typeof GEM_TYPES)[number];

export const STATS = [
  'health',
  'movement',
  'armourClass',
  'damage',
  'meleeDamage',
  'rangedDamage',
  'magicDamage',
  'damageReduction',
  'armourClassReduction',
  'initiative',
  'perception',
] as const;
export type Stat = (typeof STATS)[number];
export type StatBonus = Readonly<Partial<Record<Stat, number>>>;

export const WEAPON_ICONS = [
  'sword',
  'dagger',
  'bow',
  'crossbow',
  'spear',
  'maceShield',
  'hammer',
  'axe',
  'staff',
  'whip',
  'sling',
] as const;
export type WeaponIcon = (typeof WEAPON_ICONS)[number];

export function iconForName(name: string): WeaponIcon {
  const lower = name.toLowerCase();
  const found = ICON_WORDS.find(([words]) => words.some((word) => lower.includes(word)));
  return found ? found[1] : 'sword';
}

const ICON_WORDS: readonly (readonly [readonly string[], WeaponIcon])[] = [
  [['ballesta', 'crossbow'], 'crossbow'],
  [['arc', 'bow'], 'bow'],
  [['daga', 'ganivet', 'punyal', 'dagger', 'knife'], 'dagger'],
  [['llança', 'pica', 'spear'], 'spear'],
  [['maça', 'escut', 'mace', 'shield'], 'maceShield'],
  [['martell', 'hammer'], 'hammer'],
  [['destral', 'axe'], 'axe'],
  [['bastó', 'vara', 'staff'], 'staff'],
  [['fuet', 'llengua', 'whip'], 'whip'],
  [['fona', 'sling'], 'sling'],
];

export const SKILL_AREAS = ['single', 'around', 'line', 'blast', 'ray', 'chain'] as const;
export type SkillArea = (typeof SKILL_AREAS)[number];

export const SKILL_EFFECTS = [
  'damage',
  'heal',
  'revive',
  'dash',
  'jump',
  'teleport',
  'push',
  'pull',
  'charge',
  'restore',
  'camp',
  'swap',
  'mark',
  'flare',
  'taunt',
  'throw',
  'recall',
  'warp',
  'cleanse',
  'cloud',
] as const;
export type SkillEffect = (typeof SKILL_EFFECTS)[number];

export const SKILL_TARGETS = ['foes', 'allies', 'everyone'] as const;
export type SkillTargets = (typeof SKILL_TARGETS)[number];

export const REST_KINDS = ['short', 'long'] as const;
export type RestKind = (typeof REST_KINDS)[number];
export const MOST_SKILL_USES = 9;

export interface Skill {
  readonly effect: SkillEffect;
  readonly area: SkillArea;
  readonly size: number;
  readonly distance: number;
  readonly affects: SkillTargets;
  readonly cooldown: number;
  readonly range: number | null;
  readonly uses: number;
  readonly restoredBy: RestKind;
  readonly ranged?: boolean;
}

export const PLAIN_SKILL: Skill = {
  effect: 'damage',
  area: 'single',
  size: 1,
  distance: 0,
  affects: 'foes',
  cooldown: 0,
  range: null,
  uses: 0,
  restoredBy: 'short',
};

export const STRIDES = ['walking', 'sureFooted', 'swimming', 'flying'] as const;
export type Stride = (typeof STRIDES)[number];

export const LOWEST_RARITY = 0;
export const HIGHEST_RARITY = 6;

export interface Evolution {
  readonly from: number;
  readonly to: number;
  readonly gem: string;
}

export interface Gem {
  readonly id: string;
  readonly name: string;
  readonly type: GemType;
  readonly rarity: number;
  readonly description: string;
  readonly bonus: StatBonus;
  readonly evolutions: readonly Evolution[];
  readonly extractable: boolean;
  readonly family: string | null;
  readonly skill: Skill;
  readonly stride: Stride;
  readonly casts: string | null;
  readonly randomLoot?: boolean;
  readonly trait?: GemTrait;
  readonly bound?: true;
  readonly set?: PieceSet;
  readonly fits?: readonly WeaponIcon[];
  readonly satiety?: number;
}

export function gemFitsWeapon(gem: Gem, weapon: Weapon): boolean {
  return isWeaponGem(gem.type) && (gem.fits === undefined || gem.fits.includes(weapon.icon));
}

export const GEM_TRAITS = [
  'drain',
  'lastStand',
  'stealth',
  'hunt',
  'riposte',
  'daze',
  'reload',
  'steady',
  'hook',
  'quake',
  'burn',
  'frost',
  'smoke',
] as const;
export type GemTrait = (typeof GEM_TRAITS)[number];

export function isGemTrait(value: unknown): value is GemTrait {
  return GEM_TRAITS.includes(value as GemTrait);
}

interface WeaponEvolution {
  readonly from: number;
  readonly to: number;
  readonly weapon: string;
}

export interface Weapon {
  readonly id: string;
  readonly name: string;
  readonly rarity: number;
  readonly baseAttack: number;
  readonly armourClassReduction: number;
  readonly gemSlots: number;
  readonly range: number;
  readonly icon: WeaponIcon;
  readonly evolutions: readonly WeaponEvolution[];
  readonly gems: readonly string[];
  readonly ranged?: boolean;
  readonly magic?: true;
  readonly randomLoot?: boolean;
  readonly unique?: true;
  readonly set?: PieceSet;
}

export const DAMAGE_KINDS = ['melee', 'ranged', 'magic'] as const;
export type DamageKind = (typeof DAMAGE_KINDS)[number];

export function damageKind(weapon: Pick<Weapon, 'ranged' | 'magic'>): DamageKind {
  return weapon.magic ? 'magic' : weapon.ranged ? 'ranged' : 'melee';
}

export function givesStride(type: GemType): boolean {
  return type === 'core' || type === 'playerPassive' || type === 'weaponPassive';
}

export function isWeaponGem(type: GemType): boolean {
  return type === 'weaponPassive' || type === 'skill';
}

export function isSkillGem(type: GemType): boolean {
  return type === 'skill';
}

export function movesUser(effect: SkillEffect): boolean {
  return effect === 'dash' || effect === 'jump' || effect === 'teleport';
}

export function usesDistance(effect: SkillEffect): boolean {
  return movesUser(effect) || effect === 'push' || effect === 'pull' || effect === 'charge';
}

export function usesArea(effect: SkillEffect): boolean {
  return !movesUser(effect) && effect !== 'charge';
}

export function choosesTargets(effect: SkillEffect): boolean {
  return !movesUser(effect);
}

const MERGE_COPIES_BY_RARITY: readonly number[] = [2, 2, 3, 3, 4, 5];
const MOST_MERGE_COPIES = 5;

export function mergeCost(rarity: number): number | null {
  return MERGE_COPIES_BY_RARITY[rarity] ?? null;
}

export function copiesToMerge(piece: Pick<Gem, 'rarity'> | undefined): number {
  return (piece && mergeCost(piece.rarity)) ?? 0;
}

export function moneyValue(coin: Pick<Gem, 'rarity'>): number {
  let value = 1;
  for (let step = LOWEST_RARITY; step < coin.rarity; step += 1) {
    value *= mergeCost(step) ?? MOST_MERGE_COPIES;
  }
  return value;
}
