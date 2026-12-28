import { text } from '../content/text/texts.ts';
import type { GameState, Monster } from '../core/state/gameState.ts';
import { button, element, textButton } from './dom.ts';
import { rowText } from './lootPresenter.ts';

export function renderLootSection(
  state: GameState,
  monster: Monster,
  onEdit: () => void,
  onRoll: () => void,
): HTMLElement {
  const edit = textButton('text-button', text('loot_edit'), onEdit);
  const roll = button('text-button text-button--merge', text('loot_roll'), onRoll);
  roll.textContent = `🎲 ${text('loot_roll')}`;
  const rows = [...monster.loot]
    .sort((a, b) => a.from - b.from)
    .map((row) => element('li', 'loot__line', [rowText(state, row)]));
  return element('section', 'section loot', [
    element('header', 'section__header', [
      element('h2', 'section__title', [text('loot_title')]),
      element('div', 'section__tools', [roll, edit]),
    ]),
    rows.length > 0
      ? element('ul', 'loot__lines', rows)
      : element('p', 'field__hint', [text('loot_empty')]),
  ]);
}
