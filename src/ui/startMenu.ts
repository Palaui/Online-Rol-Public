import { sampleCampaign } from '../content/sampleCampaign.ts';
import { text } from '../content/text/texts.ts';
import { PLAY_MODES, type PlayMode } from '../core/state/playMode.ts';
import type { Store } from '../core/state/store.ts';
import { button, element } from './dom.ts';

export function modeName(mode: PlayMode): string {
  return text(`mode_${mode}`);
}

function modeAbout(mode: PlayMode): string {
  return text(`mode_about_${mode}`);
}

export function openStartMenu(root: HTMLElement, store: Store): void {
  const overlay = element('div', 'catalogue');
  const pick = (mode: PlayMode) => {
    store.dispatch({ type: 'startNewGame', fresh: sampleCampaign(), mode });
    overlay.remove();
  };
  overlay.append(
    element('div', 'catalogue__panel start-menu', [
      element('header', 'catalogue__header', [element('h2', '', [text('start_title')])]),
      element('p', 'field__hint', [text('start_hint')]),
      ...PLAY_MODES.map((mode) => {
        const choose = button('catalogue__entry start-menu__mode', modeName(mode), () =>
          pick(mode),
        );
        choose.replaceChildren(
          element('span', 'catalogue__text', [
            element('strong', '', [modeName(mode)]),
            element('small', '', [modeAbout(mode)]),
          ]),
        );
        return choose;
      }),
    ]),
  );
  root.append(overlay);
}
