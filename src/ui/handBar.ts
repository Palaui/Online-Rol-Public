import { text } from '../content/text/texts.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, element } from './dom.ts';
import { linkTerms } from './glossary.ts';
import { pieceFacts, pieceIconBox } from './pieceCard.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

export function renderHandBar(store: Store, state: GameState): HTMLElement[] {
  const view = state.hand && describePiece(state, state.hand);
  if (!view) {
    return [];
  }
  const name = element('strong', 'hand__name', [view.name]);
  name.style.color = rarityColor(view.rarity);
  const tools =
    state.profile === 'master'
      ? [
          (() => {
            const discard = button('settings__close hand__close', text('hand_drop'), () =>
              store.dispatch({ type: 'discardHand' }),
            );
            discard.textContent = '✕';
            discard.title = text('hand_drop');
            return discard;
          })(),
        ]
      : [];
  return [
    element('div', 'hand', [
      pieceIconBox(view),
      element('div', 'hand__body', [
        element('span', 'hand__title', [`${text('hand_title')} · `, ...linkTerms(view.kindLabel)]),
        name,
        ...pieceFacts(view),
        element('p', 'hand__hint', [text('hand_hint')]),
      ]),
      ...tools,
    ]),
  ];
}
