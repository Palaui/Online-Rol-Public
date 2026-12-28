import { text } from '../content/text/texts.ts';
import { charactersToBuild } from '../core/character/creation.ts';
import type { Brush } from '../core/map/brush.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';

export const INTRO = 'intro';
const OPEN_CLASS = 'intro-open';

export function introDue(
  state: GameState,
  building: number,
  seen: readonly string[],
  masterSeat = false,
): boolean {
  const leadsRole = state.profile === 'master' && state.playMode === 'role';
  return (
    building > 0 && !leadsRole && !masterSeat && state.creation !== null && !seen.includes(INTRO)
  );
}

export function watchValleyIntro(root: HTMLElement, store: Store, brush: Brush): void {
  let overlay: HTMLElement | null = null;
  const render = () => {
    const state = store.getState();
    const building = state.creation ? charactersToBuild(state, store.seat).length : 0;
    const due = introDue(state, building, brush.get().hintsSeen, store.seat?.role === 'master');
    root.classList.toggle(OPEN_CLASS, due);
    if (!due) {
      overlay?.remove();
      overlay = null;
      return;
    }
    if (overlay) {
      return;
    }
    overlay = element('div', 'intro', [
      element('section', 'intro__card', [
        element('p', 'intro__kicker', [text('intro_kicker')]),
        element('h1', 'intro__title', [text('intro_title')]),
        element('p', 'intro__text', [text('intro_valley')]),
        element('p', 'intro__text', [text('intro_party')]),
        element('p', 'intro__text intro__text--last', [text('intro_you')]),
        textButton('text-button text-button--primary', text('intro_go'), () =>
          brush.set({ hintsSeen: [...brush.get().hintsSeen, INTRO] }),
        ),
      ]),
    ]);
    root.append(overlay);
  };
  store.subscribe(render);
  brush.subscribe(render);
  render();
}
