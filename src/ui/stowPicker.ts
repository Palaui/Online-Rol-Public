import { text } from '../content/text/texts.ts';
import { stowable } from '../core/state/cart.ts';
import type { Store } from '../core/state/store.ts';
import { element } from './dom.ts';
import { pieceIcon } from './pieceIcon.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';
import { openSheet } from './sheetMenu.ts';

export type StowPlace = 'cart' | 'chest';

export function openStowPicker(
  root: HTMLElement,
  store: Store,
  character: string,
  place: StowPlace,
): void {
  const state = store.getState();
  const bank = state.characters[character]?.bank ?? [];
  const choices = stowable(bank).flatMap((index) => {
    const piece = bank[index];
    const view = piece ? describePiece(state, piece) : null;
    if (!view) {
      return [];
    }
    const icon = element('span', 'stow-picker__icon');
    icon.innerHTML = pieceIcon(view);
    icon.style.setProperty('--rarity', rarityColor(view.rarity));
    const choice = element('button', 'stow-picker__choice', [
      icon,
      element('span', '', [view.name]),
    ]);
    choice.type = 'button';
    choice.addEventListener('click', () => {
      close();
      store.dispatch({
        type: place === 'cart' ? 'stowInCart' : 'stowInChest',
        character,
        index,
      });
    });
    return [choice];
  });
  const close = openSheet(root, text(`${place}_pick_title`), [
    choices.length > 0
      ? element('div', 'stow-picker', choices)
      : element('p', 'field__hint', [text('stow_nothing')]),
  ]);
}
