import { type TextKey, text } from '../content/text/texts.ts';
import { ROOM_STYLES } from '../core/home/roomStyles.ts';

const ROOM_STYLE_KEYS: Readonly<Record<string, TextKey>> = {
  '': 'room_style_plain',
  forest: 'room_style_forest',
  library: 'room_style_library',
  armoury: 'room_style_armoury',
  vein: 'room_style_vein',
};

const PLAIN_ICON = '🛏️';

export function roomStyleName(style: string): string {
  const key = ROOM_STYLE_KEYS[style];
  return key ? text(key) : style;
}

export function roomStyleIcon(style: string): string {
  return ROOM_STYLES[style]?.icon ?? PLAIN_ICON;
}

export function roomStyleSvg(style: string): string {
  return `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><circle cx="20" cy="20" r="18" fill="#e9dcc0" stroke="#1a1612" stroke-width="2"/><text x="20" y="27" font-size="20" text-anchor="middle">${roomStyleIcon(style)}</text></svg>`;
}
