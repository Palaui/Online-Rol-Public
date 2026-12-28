import { type TextKey, text } from '../content/text/texts.ts';
import type { SlotArea } from '../core/character/slots.ts';
import {
  copiesToMerge,
  damageKind,
  type Gem,
  type GemType,
  givesStride,
  isSkillGem,
  isWeaponGem,
  moneyValue,
  type SkillArea,
  type SkillEffect,
  type SkillTargets,
  STATS,
  type Stat,
  type StatBonus,
  usesArea,
  usesDistance,
  type Weapon,
  type WeaponIcon,
} from '../core/gems/gems.ts';
import { HONE_BONUS, type Hone, isStat } from '../core/gems/honing.ts';
import type { PieceSet } from '../core/gems/pieceSets.ts';
import { pieceTier } from '../core/gems/tiers.ts';
import type { GameState, Piece } from '../core/state/gameState.ts';
import type { PieceMarks } from './gemIcon.ts';
import { setName } from './pieceSetField.ts';

export interface PieceView {
  readonly name: string;
  readonly rarity: number;
  readonly type: GemType | 'weapon' | 'device';
  readonly icon?: WeaponIcon;
  readonly copies?: number;
  readonly value?: number;
  readonly kindLabel: string;
  readonly description: string;
  readonly details: readonly string[];
  readonly marks?: PieceMarks;
}

const DEVICE_RARITY: Readonly<Record<number, number>> = { 2: 3, 3: 5, 4: 6 };

const STAT_KEYS: Readonly<Record<Stat, TextKey>> = {
  health: 'stat_health',
  movement: 'stat_movement',
  armourClass: 'stat_armourClass',
  damage: 'stat_damage',
  meleeDamage: 'stat_meleeDamage',
  rangedDamage: 'stat_rangedDamage',
  magicDamage: 'stat_magicDamage',
  damageReduction: 'stat_damageReduction',
  armourClassReduction: 'stat_armourClassReduction',
  initiative: 'stat_initiative',
  perception: 'stat_perception',
};

const TYPE_KEYS: Readonly<Record<GemType, TextKey>> = {
  core: 'type_core',
  playerPassive: 'type_playerPassive',
  weaponPassive: 'type_weaponPassive',
  skill: 'type_skill',
  money: 'type_money',
  consumable: 'type_consumable',
  dust: 'type_dust',
  food: 'type_food',
};

const AREA_KEYS: Readonly<Record<SlotArea, TextKey>> = {
  core: 'area_core',
  passives: 'area_passives',
  weapons: 'area_weapons',
  weaponGems: 'slot_weapon_gem',
  skills: 'area_skills',
  bank: 'area_bank',
};

export function statLabel(stat: Stat): string {
  return text(STAT_KEYS[stat]);
}

export function honeLabel(hone: Hone): string {
  return isStat(hone)
    ? text('hone_stat', { stat: statLabel(hone), value: HONE_BONUS })
    : text(`hone_${hone}`);
}

const AREA_KEYS_BY_SKILL: Readonly<Record<SkillArea, TextKey>> = {
  single: 'area_single',
  around: 'area_around',
  line: 'area_line',
  blast: 'area_blast',
  ray: 'area_ray',
  chain: 'area_chain',
};

const SIZED_AREA_KEYS: Readonly<Record<SkillArea, TextKey>> = {
  single: 'area_single',
  around: 'area_sized_around',
  line: 'area_sized_line',
  blast: 'area_sized_blast',
  ray: 'area_ray',
  chain: 'area_chain',
};

export function areaName(area: SkillArea): string {
  return text(AREA_KEYS_BY_SKILL[area]);
}

export function effectName(effect: SkillEffect): string {
  return text(`effect_${effect}`);
}

export function affectsName(affects: SkillTargets): string {
  return text(`affects_${affects}`);
}

export function skillLines(gem: Pick<Gem, 'skill'>, once = false): string[] {
  const { skill } = gem;
  const range = skill.range === null ? [] : [text('skill_own_range', { value: skill.range })];
  const effect = usesDistance(skill.effect)
    ? text('skill_effect_distance', { value: effectName(skill.effect), distance: skill.distance })
    : effectName(skill.effect);
  const area = usesArea(skill.effect)
    ? [
        text(SIZED_AREA_KEYS[skill.area], { value: skill.size }),
        text('skill_affects', { value: affectsName(skill.affects) }),
      ]
    : [];
  const cooldowns: Readonly<Record<number, string>> = {
    0: text('skill_every_turn'),
    1: text('skill_cooldown_one'),
  };
  const cooldown = cooldowns[skill.cooldown] ?? text('skill_cooldown', { value: skill.cooldown });
  const uses =
    skill.uses === 1
      ? [text(`skill_use_${skill.restoredBy}`)]
      : skill.uses > 1
        ? [text(`skill_uses_${skill.restoredBy}`, { value: skill.uses })]
        : [];
  return once ? [effect, ...range, ...area] : [effect, ...range, ...area, cooldown, ...uses];
}

export function typeLabel(type: GemType): string {
  return text(TYPE_KEYS[type]);
}

export function areaLabel(area: SlotArea): string {
  return text(AREA_KEYS[area]);
}

export function signed(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

export function bonusLines(bonus: StatBonus): string[] {
  return STATS.flatMap((stat) => {
    const value = bonus[stat] ?? 0;
    return value === 0 ? [] : [`${statLabel(stat)} ${signed(value)}`];
  });
}

export function skillSummary(gem: Gem): string {
  return [...bonusLines(gem.bonus), ...skillLines(gem)].join(' · ');
}

interface NamedOutcome {
  readonly from: number;
  readonly to: number;
  readonly name: string;
}

function mergeLine(rows: readonly NamedOutcome[], copies: number): string {
  const [only] = rows;
  if (!only || !copies) {
    return text('no_evolution');
  }
  if (rows.length === 1) {
    return text('evolves_into', { name: only.name, value: copies });
  }
  const outcomes = rows
    .map((row) => text('evolution_outcome', { name: row.name, from: row.from, to: row.to }))
    .join(', ');
  return text('evolves_into_roll', { outcomes, value: copies });
}

export function evolutionLine(state: GameState, gem: Gem): string {
  const rows = gem.evolutions.flatMap((row) => {
    const into = state.gems[row.gem];
    return into ? [{ ...row, name: into.name }] : [];
  });
  return mergeLine(rows, copiesToMerge(gem));
}

function weaponEvolutionLine(state: GameState, weapon: Weapon): string {
  const rows = weapon.evolutions.flatMap((row) => {
    const into = state.weapons[row.weapon];
    return into ? [{ ...row, name: into.name }] : [];
  });
  return mergeLine(rows, copiesToMerge(weapon));
}

const DEVICE_MERGES: Readonly<Record<number, TextKey>> = {
  2: 'device_merges_2',
  3: 'device_merges_3',
  4: 'device_merges_4',
};

function marksOf(
  tier: number | null,
  unique: boolean,
  set: PieceSet | undefined,
): { readonly marks?: PieceMarks } {
  return tier === null && !unique && set === undefined
    ? {}
    : { marks: { tier, unique, set: set ?? null } };
}

export function describePiece(state: GameState, piece: Piece): PieceView | null {
  if (piece.kind === 'device') {
    return {
      name: text('device_name', { value: piece.copies }),
      rarity: DEVICE_RARITY[piece.copies] ?? 0,
      type: 'device',
      copies: piece.copies,
      kindLabel: text('device'),
      description: text('device_description', {
        value: piece.copies,
        which: text(DEVICE_MERGES[piece.copies] ?? 'device_merges_none'),
      }),
      details: [],
    };
  }
  if (piece.kind === 'weapon') {
    const weapon = state.weapons[piece.weapon];
    return weapon
      ? {
          name: weapon.name,
          rarity: weapon.rarity,
          type: 'weapon',
          icon: weapon.icon,
          ...marksOf(pieceTier(state, 'weapon', weapon.id), weapon.unique === true, weapon.set),
          kindLabel: text('weapon'),
          description: '',
          details: [
            text(`damage_kind_${damageKind(weapon)}`),
            text('weapon_attack', { value: weapon.baseAttack }),
            text('weapon_range', { value: weapon.range }),
            ...(weapon.armourClassReduction === 0
              ? []
              : [text('weapon_armour_class_reduction', { value: weapon.armourClassReduction })]),
            ...(weapon.set ? [text('piece_set', { name: setName(weapon.set) })] : []),
            text('rarity', { value: weapon.rarity }),
            weaponEvolutionLine(state, weapon),
          ],
        }
      : null;
  }
  const gem = state.gems[piece.gem];
  if (!gem) {
    return null;
  }
  const cast = gem.type === 'consumable' && gem.casts ? state.gems[gem.casts] : undefined;
  return {
    name: piece.honed ? `${gem.name} ✦` : gem.name,
    rarity: gem.rarity,
    type: gem.type,
    ...(gem.type === 'money' ? { value: moneyValue(gem) } : {}),
    ...marksOf(pieceTier(state, 'gem', gem.id), false, gem.set),
    kindLabel: text(TYPE_KEYS[gem.type]),
    description: gem.description,
    details: [
      ...bonusLines(gem.bonus),
      ...(piece.honed ? [text('gem_honed', { hone: honeLabel(piece.honed) })] : []),
      ...(isSkillGem(gem.type) ? [...skillLines(gem), text('skill_only_when_used')] : []),
      ...(cast
        ? [
            text('consumable_casts', { skill: cast.name }),
            ...bonusLines(cast.bonus),
            ...skillLines(cast, true),
          ]
        : []),
      ...(givesStride(gem.type) && gem.stride !== 'walking'
        ? [text(`gem_stride_${gem.stride}`)]
        : []),
      ...(gem.trait ? [text(`trait_${gem.trait}`)] : []),
      ...(isWeaponGem(gem.type)
        ? [text(gem.bound ? 'gem_bound' : gem.extractable ? 'gem_extractable' : 'gem_fixed')]
        : []),
      ...(gem.fits
        ? [
            text('gem_fits', {
              weapons: gem.fits.map((icon) => text(`weapon_icon_${icon}`)).join(', '),
            }),
          ]
        : []),
      ...(gem.type === 'money' ? [text('money_value', { value: moneyValue(gem) })] : []),
      ...(gem.set ? [text('piece_set', { name: setName(gem.set) })] : []),
      text('rarity', { value: gem.rarity }),
      evolutionLine(state, gem),
    ],
  };
}
