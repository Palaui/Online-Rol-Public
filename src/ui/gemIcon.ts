import type { GemType, WeaponIcon } from '../core/gems/gems.ts';
import type { PieceSet } from '../core/gems/pieceSets.ts';
import { escapedHtml } from './dom.ts';
import { rarityColor } from './rarityColors.ts';

const SHADE = '#0b0d14';
const SHINE = '#ffffff';

interface Shape {
  readonly outline: string;
  readonly facets: string;
}

const SHAPES: Readonly<Record<GemType, Shape>> = {
  core: {
    outline: '<polygon points="50,6 81,19 94,50 81,81 50,94 19,81 6,50 19,19"/>',
    facets:
      '<polygon points="50,30 64,36 70,50 64,64 50,70 36,64 30,50 36,36"/>' +
      '<path d="M50,6 L50,30 M81,19 L64,36 M94,50 L70,50 M81,81 L64,64 M50,94 L50,70 M19,81 L36,64 M6,50 L30,50 M19,19 L36,36"/>',
  },
  playerPassive: {
    outline: '<ellipse cx="50" cy="50" rx="34" ry="42"/>',
    facets: '<ellipse cx="50" cy="50" rx="20" ry="27"/>',
  },
  weaponPassive: {
    outline: '<polygon points="30,10 70,10 88,28 88,72 70,90 30,90 12,72 12,28"/>',
    facets:
      '<polygon points="36,26 64,26 72,34 72,66 64,74 36,74 28,66 28,34"/>' +
      '<path d="M30,10 L36,26 M70,10 L64,26 M88,28 L72,34 M88,72 L72,66 M70,90 L64,74 M30,90 L36,74 M12,72 L28,66 M12,28 L28,34"/>',
  },
  skill: {
    outline: '<path d="M50,6 Q56,8 92,80 Q94,90 84,90 L16,90 Q6,90 8,80 Q44,8 50,6 Z"/>',
    facets:
      '<polygon points="50,38 70,76 30,76"/><path d="M50,6 L50,38 M92,84 L70,76 M8,84 L30,76"/>',
  },
  consumable: {
    outline: '<path d="M40,8 L60,8 L60,32 Q86,44 86,68 Q86,94 50,94 Q14,94 14,68 Q14,44 40,32 Z"/>',
    facets: '<path d="M40,8 L60,8 M24,62 Q50,54 76,62"/><circle cx="50" cy="74" r="8"/>',
  },
  food: {
    outline: '<path d="M14,58 Q14,30 50,28 Q86,30 86,58 Q86,78 50,80 Q14,78 14,58 Z"/>',
    facets: '<path d="M26,52 Q50,40 74,52 M30,64 Q50,56 70,64"/>',
  },
  dust: {
    outline: '<path d="M12,82 Q30,58 50,62 Q70,58 88,82 Q50,94 12,82 Z"/>',
    facets:
      '<circle cx="34" cy="40" r="5"/><circle cx="56" cy="30" r="4"/><circle cx="70" cy="46" r="5"/><circle cx="46" cy="48" r="3"/>',
  },
  money: {
    outline: '<polygon points="50,6 88,28 88,72 50,94 12,72 12,28"/>',
    facets:
      '<circle cx="50" cy="50" r="22"/><path d="M50,36 L50,64 M41,42 Q50,36 59,42 M41,58 Q50,64 59,58"/>',
  },
};

const WEAPON_SHAPES: Readonly<Record<WeaponIcon, Shape>> = {
  sword: {
    outline:
      '<path d="M74,8 L92,8 L92,26 L46,72 L54,80 L46,88 L38,80 L24,94 L14,86 L28,72 L20,64 L28,56 L36,64 Z"/>',
    facets: '<path d="M88,12 L40,60"/>',
  },
  dagger: {
    outline:
      '<path d="M66,20 L82,18 L80,34 L52,62 L60,70 L52,78 L44,70 L32,84 L22,76 L36,62 L28,54 L36,46 L44,54 Z"/>',
    facets: '<path d="M78,22 L48,52"/>',
  },
  bow: {
    outline:
      '<path d="M16,10 Q92,8 90,84 L80,86 Q78,22 14,20 Z"/><path d="M14,14 L18,12 L88,82 L84,86 Z"/>',
    facets: '<path d="M22,16 Q84,18 84,78"/>',
  },
  crossbow: {
    outline:
      '<path d="M40,12 Q86,14 88,60 L80,62 Q76,24 38,20 Z"/><path d="M70,22 L80,32 L36,76 L42,90 L30,94 L22,80 L8,74 L12,62 L28,66 Z"/>',
    facets: '<path d="M44,16 L84,56 M74,28 L30,72"/>',
  },
  spear: {
    outline:
      '<path d="M94,6 L88,36 L74,42 L58,26 L64,12 Z"/><path d="M62,34 L66,38 L18,94 L8,92 L8,84 L58,30 Z"/>',
    facets: '<path d="M92,8 L66,34"/>',
  },
  maceShield: {
    outline:
      '<path d="M70,6 L80,12 L90,8 L92,20 L86,28 L92,38 L78,38 L70,44 L66,32 L58,28 L64,20 Z"/><path d="M64,36 L70,42 L52,60 L46,54 Z"/><path d="M10,34 L30,26 L50,34 L50,62 Q46,84 30,94 Q14,84 10,62 Z"/>',
    facets: '<path d="M30,30 L30,90 M12,52 L48,52"/>',
  },
  hammer: {
    outline: '<path d="M52,8 L86,42 L72,56 L38,22 Z"/><path d="M56,34 L64,42 L20,92 L10,84 Z"/>',
    facets: '<path d="M46,16 L78,48"/>',
  },
  axe: {
    outline:
      '<path d="M64,12 L72,18 L26,94 L18,88 Z"/><path d="M58,8 Q90,2 94,32 Q78,34 70,46 L56,28 Z"/>',
    facets: '<path d="M66,18 Q84,14 88,28"/>',
  },
  staff: {
    outline: '<circle cx="76" cy="22" r="14"/><path d="M68,32 L76,40 L22,94 L12,88 Z"/>',
    facets: '<circle cx="76" cy="22" r="6"/>',
  },
  whip: {
    outline:
      '<path d="M12,84 L28,68 L38,78 L22,94 Z"/><path d="M32,70 Q62,44 44,26 Q30,14 50,8 Q84,8 88,36 Q90,62 62,72 Q80,54 76,36 Q70,18 54,18 Q44,22 52,30 Q70,50 40,76 Z"/>',
    facets: '<path d="M16,86 L32,72"/>',
  },
  sling: {
    outline:
      '<path d="M8,12 L14,8 L58,62 L52,66 Z"/><path d="M92,10 L96,16 L64,64 L58,60 Z"/><ellipse cx="58" cy="74" rx="18" ry="13"/>',
    facets: '<circle cx="58" cy="72" r="6"/>',
  },
};

const DEVICE_SHAPE: Shape = {
  outline:
    '<path d="M8,30 L92,30 L92,40 Q72,44 66,56 L66,64 L78,64 L78,80 L22,80 L22,64 L34,64 L34,56 Q28,44 8,40 Z"/>',
  facets: '<path d="M8,36 L92,36 M34,64 L66,64"/>',
};

export interface PieceMarks {
  readonly tier: number | null;
  readonly unique: boolean;
  readonly set: PieceSet | null;
}

interface Blazon {
  readonly field: string;
  readonly emblem: string;
}

const BLAZON_SHIELD = 'M1,67 L33,67 L33,84 Q33,96 17,100 Q1,96 1,84 Z';

const SET_BLAZONS: Readonly<Record<PieceSet, Blazon>> = {
  guilds: {
    field: '#d9b85c',
    emblem:
      '<path d="M6,79 L17,72 L28,79 Z"/>' +
      '<rect x="8" y="80.5" width="3.5" height="10"/>' +
      '<rect x="15.25" y="80.5" width="3.5" height="10"/>' +
      '<rect x="22.5" y="80.5" width="3.5" height="10"/>' +
      '<rect x="6" y="91.5" width="22" height="2.5"/>',
  },
};

function blazonMark(set: PieceSet | null): string {
  if (set === null) {
    return '';
  }
  const blazon = SET_BLAZONS[set];
  return (
    `<g class="piece-mark piece-mark--set piece-mark--set-${set}">` +
    `<path d="${BLAZON_SHIELD}" fill="${blazon.field}" stroke="${MARK_BACK}" stroke-width="2.5" stroke-linejoin="round"/>` +
    `<g fill="${MARK_BACK}">${blazon.emblem}</g>` +
    '</g>'
  );
}

const MARK_INK = '#f6d77a';
const MARK_BACK = '#10121c';
const BASIC_INK = '#9aa0b4';
const UNIQUE_STAR = '88,1 91.5,9.5 100,10 93.5,16 95.5,25 88,20.5 80.5,25 82.5,16 76,10 84.5,9.5';

function cornerMarks(marks: PieceMarks | undefined): string {
  return marks ? tierMark(marks) + blazonMark(marks.set) : '';
}

function tierMark(marks: PieceMarks): string {
  if (marks.unique) {
    return (
      '<g class="piece-mark piece-mark--unique">' +
      `<polygon points="${UNIQUE_STAR}" fill="${MARK_INK}" stroke="${MARK_BACK}" stroke-width="2.5" stroke-linejoin="round"/>` +
      '</g>'
    );
  }
  if (marks.tier === null) {
    return '';
  }
  const basic = marks.tier === 0;
  const ink = basic ? BASIC_INK : MARK_INK;
  return (
    `<g class="piece-mark piece-mark--tier${basic ? ' piece-mark--basic' : ''}">` +
    `<rect x="54" y="1" width="45" height="30" rx="9" fill="${MARK_BACK}" fill-opacity="${basic ? 0.55 : 0.9}" stroke="${ink}" stroke-width="2.5"/>` +
    `<text x="76.5" y="24.5" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="800" fill="${ink}">T${marks.tier}</text>` +
    '</g>'
  );
}

let nextGradient = 0;

function draw(shape: Shape, rarity: number, label: string, mark = ''): string {
  nextGradient += 1;
  const id = `gem-light-${nextGradient}`;
  const color = rarityColor(rarity);
  return (
    `<svg viewBox="0 0 100 100" role="img" aria-label="${label}">` +
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${SHINE}" stop-opacity="0.85"/>` +
    `<stop offset="0.35" stop-color="${color}"/>` +
    `<stop offset="1" stop-color="${color}" stop-opacity="0.55"/>` +
    '</linearGradient></defs>' +
    `<g fill="url(#${id})" stroke="${SHADE}" stroke-width="3" stroke-linejoin="round">${shape.outline}</g>` +
    `<g fill="none" stroke="${SHADE}" stroke-opacity="0.45" stroke-width="2" stroke-linejoin="round">${shape.facets}</g>` +
    mark +
    '</svg>'
  );
}

export function gemIconSvg(type: GemType, rarity: number, label = '', marks?: PieceMarks): string {
  return draw(SHAPES[type], rarity, escapedHtml(label), cornerMarks(marks));
}

export function weaponIconSvg(
  rarity: number,
  label = '',
  icon: WeaponIcon = 'sword',
  marks?: PieceMarks,
): string {
  return draw(WEAPON_SHAPES[icon], rarity, escapedHtml(label), cornerMarks(marks));
}

export function moneyIconSvg(rarity: number, value: number, label = ''): string {
  const size = value >= 100 ? 24 : 32;
  const mark = `<text x="50" y="61" text-anchor="middle" font-size="${size}" font-weight="800" fill="${SHADE}">${value}</text>`;
  const coin = { ...SHAPES.money, facets: '<circle cx="50" cy="50" r="26"/>' };
  return draw(coin, rarity, escapedHtml(label), mark);
}

export function deviceIconSvg(rarity: number, copies: number, label = ''): string {
  const mark = `<text x="50" y="58" text-anchor="middle" font-size="26" font-weight="700" fill="${SHADE}">${copies}</text>`;
  return draw(DEVICE_SHAPE, rarity, escapedHtml(label), mark);
}
