import { type TextKey, text } from '../content/text/texts.ts';
import { HIGHEST_RARITY, LOWEST_RARITY } from '../core/gems/gems.ts';
import { element } from './dom.ts';

export const RARITY_COLORS: readonly string[] = [
  '#f4f4f6',
  '#2fcf4f',
  '#4a70ff',
  '#b84ae0',
  '#ea6a1f',
  '#ffb52e',
  '#1fe0b4',
];

export function rarityColor(rarity: number): string {
  const level = Math.min(HIGHEST_RARITY, Math.max(LOWEST_RARITY, Math.round(rarity)));
  return RARITY_COLORS[level] ?? '#f4f4f6';
}

export function rarityLabel(name: string, rarity: number): string {
  const level = Math.min(HIGHEST_RARITY, Math.max(LOWEST_RARITY, Math.round(rarity)));
  return text('rarity_labelled', { name, colour: text(`rarity_word_${level}` as TextKey) });
}

export function rarityName(name: string, rarity: number, className = 'rarity-name'): HTMLElement {
  const shown = element('strong', className, [name]);
  shown.style.color = rarityColor(rarity);
  return shown;
}
