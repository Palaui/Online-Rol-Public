import { text } from '../content/text/texts.ts';
import { isRevealed, knownFromStart, type RevealKind } from '../core/reveal/reveal.ts';
import type { Store } from '../core/state/store.ts';
import { button } from './dom.ts';

export function revealToggle(
  store: Store,
  kind: RevealKind,
  id: string,
  name: string,
): HTMLButtonElement {
  const paint = () => {
    toggle.setAttribute('aria-pressed', String(isRevealed(store.getState(), kind, id)));
  };
  const toggle = button(
    'round-button catalogue__edit catalogue__reveal',
    text('reveal_toggle', { name }),
    () => {
      store.dispatch({
        type: 'revealPiece',
        kind,
        id,
        shown: !isRevealed(store.getState(), kind, id),
      });
      paint();
    },
  );
  toggle.textContent = '👁';
  if (knownFromStart(store.getState(), kind, id)) {
    toggle.disabled = true;
    toggle.title = text('reveal_known_from_start');
  }
  paint();
  return toggle;
}
