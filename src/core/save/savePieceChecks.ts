import { isPortrait } from '../character/portrait.ts';
import { isBehaviour } from '../families/behaviourKinds.ts';
import { MERGE_COPIES } from '../gems/devices.ts';
import {
  GEM_TYPES,
  type GemType,
  isGemTrait,
  STRIDES,
  type Stride,
  WEAPON_ICONS,
  type WeaponIcon,
} from '../gems/gems.ts';
import { isHone, isStat } from '../gems/honing.ts';
import { isRoomStyle } from '../home/roomStyles.ts';
import { isFaction } from '../reputation/reputation.ts';
import type { GemPiece, Piece, WeaponPiece } from '../state/gameState.ts';

import {
  type Check,
  hasFields,
  isNumber,
  isRecord,
  isText,
  listOf,
  orEmpty,
  recordOf,
} from './saveCheckers.ts';

const isGemPiece: Check = (value): value is GemPiece =>
  hasFields(value, {
    kind: (kind) => kind === 'gem',
    gem: isText,
    honed: (hone) => hone === undefined || isHone(hone),
  });
const isWeaponPiece: Check = (value): value is WeaponPiece =>
  hasFields(value, {
    kind: (kind) => kind === 'weapon',
    weapon: isText,
    gems: listOf(orEmpty(isGemPiece)),
    extraSlot: (extra) => extra === undefined || extra === true,
  });
const isDevicePiece: Check = (value) =>
  hasFields(value, {
    kind: (kind) => kind === 'device',
    copies: (copies) => MERGE_COPIES.includes(copies as number),
  });
export const isPiece: Check = (value): value is Piece =>
  isGemPiece(value) || isWeaponPiece(value) || isDevicePiece(value);

export const isGem = (value: unknown) =>
  hasFields(value, {
    id: isText,
    name: isText,
    type: (type) => GEM_TYPES.includes(type as GemType),
    rarity: isNumber,
    description: isText,
    bonus: recordOf(isNumber),
    evolutions: listOf((row) => hasFields(row, { from: isNumber, to: isNumber, gem: isText })),
    extractable: (value) => typeof value === 'boolean',
    bound: (value) => value === undefined || value === true,
    fits: (value) =>
      value === undefined ||
      (Array.isArray(value) && value.every((icon) => WEAPON_ICONS.includes(icon as WeaponIcon))),
    family: orEmpty(isText),
    stride: (stride) => STRIDES.includes(stride as Stride),
    trait: (trait) => trait === undefined || isGemTrait(trait),
    casts: orEmpty(isText),
    skill: (skill) =>
      hasFields(skill, {
        effect: isText,
        area: isText,
        size: isNumber,
        distance: isNumber,
        affects: isText,
        cooldown: isNumber,
        range: orEmpty(isNumber),
        uses: isNumber,
        restoredBy: (kind) => kind === 'short' || kind === 'long',
        ranged: (ranged) => ranged === undefined || typeof ranged === 'boolean',
      }),
  });

export const isFamily = (value: unknown) =>
  hasFields(value, {
    id: isText,
    name: isText,
    colour: isNumber,
    description: isText,
    behaviours: (behaviours) =>
      behaviours === undefined || (Array.isArray(behaviours) && behaviours.every(isBehaviour)),
  });

export const isWeapon = (value: unknown) =>
  hasFields(value, {
    id: isText,
    name: isText,
    rarity: isNumber,
    baseAttack: isNumber,
    armourClassReduction: isNumber,
    gemSlots: isNumber,
    range: isNumber,
    icon: (icon) => WEAPON_ICONS.includes(icon as WeaponIcon),
    evolutions: listOf((row) => hasFields(row, { from: isNumber, to: isNumber, weapon: isText })),
    gems: listOf(isText),
    ranged: (ranged) => ranged === undefined || typeof ranged === 'boolean',
  });

export const isCharacter = (value: unknown) =>
  hasFields(value, {
    id: isText,
    name: isText,
    core: orEmpty(isGemPiece),
    passives: listOf(orEmpty(isGemPiece)),
    weapons: listOf(orEmpty(isWeaponPiece)),
    skills: listOf(orEmpty(isGemPiece)),
    bank: listOf(orEmpty(isPiece)),
    wounds: isNumber,
    fed: (fed) => fed === undefined || isNumber(fed),
    room: (room) => room === undefined || isRoomStyle(room),
    rested: (rested) => rested === undefined || isStat(rested),
    look: (look) =>
      look === undefined ||
      hasFields(look, {
        icon: isText,
        initials: isText,
        colour: isText,
        frame: isText,
        effect: isText,
        background: (background) => background === undefined || isText(background),
        portrait: (portrait) => portrait === undefined || isPortrait(portrait),
      }),
    owned: (owned) => owned === undefined || listOf(isText)(owned),
    player: (player) => player === undefined || isText(player),
    creating: (creating) => creating === undefined || creating === true,
    waiting: (waiting) => waiting === undefined || waiting === true,
  });

const isLootReward: Check = (value) =>
  hasFields(value, {
    kind: (kind) => ['gem', 'randomGem', 'weapon', 'randomWeapon'].includes(kind as string),
    count: isNumber,
  });

const isLootRow: Check = (value) =>
  hasFields(value, { from: isNumber, to: isNumber, rewards: listOf(isLootReward) });

export const isRoll: Check = (value) =>
  hasFields(value, {
    who: isText,
    at: isNumber,
    reason: isText,
    spec: (spec) => hasFields(spec, { count: isNumber, sides: isNumber, modifier: isNumber }),
    faces: listOf(isNumber),
  });

export const isMonster = (value: unknown) =>
  isCharacter(value) &&
  hasFields(value, {
    rarity: isNumber,
    family: orEmpty(isText),
    bank: (bank) => Array.isArray(bank) && bank.length === 0,
    adjust: recordOf(isNumber),
    loot: listOf(isLootRow),
    size: isNumber,
    boss: (boss) => boss === undefined || isRecord(boss),
    reveals: (reveals) => reveals === undefined || listOf(isText)(reveals),
  });

export const isRewardPiece: Check = (value) =>
  hasFields(value, { kind: (kind) => kind === 'gem' || kind === 'weapon' || kind === 'device' });

export const isReputation: Check = (value) =>
  recordOf(isNumber)(value) &&
  Object.keys(value as Record<string, unknown>).every((faction) => isFaction(faction));
