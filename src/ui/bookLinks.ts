import { text } from '../content/text/texts.ts';
import type { Brush } from '../core/map/brush.ts';
import { isRevealed } from '../core/reveal/reveal.ts';
import type { GameState } from '../core/state/gameState.ts';
import { sectionOf } from './bookOutline.ts';
import { element, textButton } from './dom.ts';
import { openViewCard } from './pieceCard.ts';
import { describePiece } from './piecePresenter.ts';
import { rarityColor } from './rarityColors.ts';

export interface LinkContext {
  readonly root: HTMLElement;
  readonly brush: Brush;
  readonly state: GameState;
  readonly isMaster: boolean;
}

function openGemCard(context: LinkContext, gemId: string, backTo: string): void {
  const { root, brush, state, isMaster } = context;
  const gem = state.gems[gemId];
  const view = describePiece(state, { kind: 'gem', gem: gemId });
  if (!gem || !view) {
    return;
  }
  const inBook = isMaster || isRevealed(state, 'gem', gemId);
  openViewCard(root, view, (close) => [
    ...(inBook
      ? [
          textButton('text-button', text('book_piece_page'), () => {
            close();
            brush.set({
              bookPage: { chapter: 'gems', section: sectionOf(state, 'gem', gem), entry: gemId },
            });
            root.scrollTo(0, 0);
          }),
        ]
      : []),
    textButton(
      'text-button text-button--primary',
      text('book_piece_back', { name: backTo }),
      close,
    ),
  ]);
}

export function gemLink(context: LinkContext, gemId: string, backTo: string): HTMLElement | string {
  const gem = context.state.gems[gemId];
  if (!gem) {
    return gemId;
  }
  const link = element('span', 'term book__piece-link', [gem.name]);
  link.style.color = rarityColor(gem.rarity);
  link.setAttribute('role', 'button');
  link.tabIndex = 0;
  link.setAttribute('aria-label', text('book_piece_open', { name: gem.name }));
  const show = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
    openGemCard(context, gemId, backTo);
  };
  link.addEventListener('click', show);
  link.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      show(event);
    }
  });
  return link;
}

export function gemLinks(
  context: LinkContext,
  gemIds: readonly string[],
  backTo: string,
): (HTMLElement | string)[] {
  return gemIds.flatMap((gemId, index) => [
    ...(index > 0 ? [', '] : []),
    gemLink(context, gemId, backTo),
  ]);
}
