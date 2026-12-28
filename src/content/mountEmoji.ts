import type { MountIcon } from '../core/mounts/mounts.ts';

const INK = '#2a2420';
const WOOD = '#9a6a3a';
const DARK_WOOD = '#6e4524';
const CANVAS = '#ece2c6';

const wheel = (x: number, y: number, r: number) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${DARK_WOOD}" stroke="${INK}" stroke-width="3"/>` +
  `<path d="M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}M${x - r * 0.7} ${y - r * 0.7}L${x + r * 0.7} ${y + r * 0.7}M${x - r * 0.7} ${y + r * 0.7}L${x + r * 0.7} ${y - r * 0.7}" stroke="${WOOD}" stroke-width="2"/>` +
  `<circle cx="${x}" cy="${y}" r="${r * 0.25}" fill="${INK}"/>`;

const svg = (body: string, view: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" width="100%" height="100%">${body}</svg>`;

export const MOUNT_SVG: Readonly<Partial<Record<MountIcon, string>>> = {
  cart: svg(
    `<path d="M3 26L20 34M3 31L20 38" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` +
      `<rect x="18" y="20" width="40" height="16" rx="2" fill="${WOOD}" stroke="${INK}" stroke-width="3"/>` +
      `<path d="M18 28H58M28 20V36M38 20V36M48 20V36" stroke="${DARK_WOOD}" stroke-width="2"/>` +
      wheel(36, 44, 13),
    '1 12 60 48',
  ),
  wagon: svg(
    `<path d="M10 32C10 8 54 8 54 32Z" fill="${CANVAS}" stroke="${INK}" stroke-width="3"/>` +
      `<path d="M21 31C21 15 43 15 43 31M32 13V31" stroke="#b8aa86" stroke-width="2" fill="none"/>` +
      `<rect x="6" y="30" width="52" height="10" rx="2" fill="${WOOD}" stroke="${INK}" stroke-width="3"/>` +
      wheel(18, 46, 9) +
      wheel(46, 46, 9),
    '4 10 56 48',
  ),
};

export const MOUNT_EMOJI: Readonly<Record<MountIcon, string>> = {
  cart: '🛒',
  wagon: '🛞',
  mule: '🫏',
  pony: '🐎',
  horse: '🏇',
  destrier: '🐴',
};

export function mountIconHtml(icon: MountIcon): string {
  return MOUNT_SVG[icon] ?? `<span class="mount-icon__emoji">${MOUNT_EMOJI[icon]}</span>`;
}
