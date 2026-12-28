import { text } from '../content/text/texts.ts';
import { hasNextRarity, nextRarityId, type RarityKind } from '../core/gems/nextRarity.ts';
import { plainWords } from '../core/gems/pieceFilter.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import type { Panel } from './editorPanel.ts';

const WAIT_FOR_COPY_MILLISECONDS = 5000;

export function nextRarityTools(
  store: Store,
  kind: RarityKind,
  id: string | undefined,
  panel: Panel,
  reopen: (id: string) => void,
): HTMLElement[] {
  const state = store.getState();
  if (id === undefined || state.profile !== 'master' || !hasNextRarity(state, kind, id)) {
    return [];
  }
  const make = textButton('text-button', text('next_rarity'), () => {
    const made = nextRarityId(store.getState(), kind);
    const exists = () => {
      const now = store.getState();
      const all = kind === 'gem' ? now.gems : kind === 'weapon' ? now.weapons : now.monsters;
      return made in all;
    };
    panel.close();
    let stop = () => {};
    stop = store.subscribe(() => {
      if (exists()) {
        stop();
        reopen(made);
      }
    });
    window.setTimeout(() => stop(), WAIT_FOR_COPY_MILLISECONDS);
    store.dispatch({ type: 'nextRarity', kind, id });
  });
  return [
    element('div', 'editor__next-rarity', [
      make,
      element('small', 'field__hint', [text(`next_rarity_hint_${kind}`)]),
    ]),
  ];
}

export function nameClash(
  state: GameState,
  name: string,
  own: { readonly kind: 'gem' | 'weapon'; readonly id?: string; readonly type?: string },
): string {
  const wanted = plainWords(name);
  if (wanted === '') {
    return '';
  }
  const gem = Object.values(state.gems).find(
    (each) =>
      plainWords(each.name) === wanted &&
      each.id !== own.id &&
      (own.kind === 'weapon' || each.type !== own.type),
  );
  const weapon =
    own.kind === 'gem'
      ? Object.values(state.weapons).find((each) => plainWords(each.name) === wanted)
      : undefined;
  return gem || weapon ? text('name_used_elsewhere') : '';
}
