import { text } from '../content/text/texts.ts';
import type { Tile } from '../core/map/battleMap.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { VEIN_HOME, veinAnchors } from '../core/world/vein.ts';
import { element, textButton } from './dom.ts';
import { openSheet } from './sheetMenu.ts';

export function veinSection(store: Store, state: GameState): HTMLElement {
  const shut = state.journey.veinShut === true;
  const anchors = veinAnchors(state);
  return element('section', 'section master-vein', [
    element('header', 'section__header', [
      element('h2', 'section__title', [text('vein_section')]),
      element('div', 'section__tools', [
        textButton('text-button', text(shut ? 'vein_open' : 'vein_shut'), () =>
          store.dispatch({ type: 'shutVein', shut: !shut }),
        ),
      ]),
    ]),
    element('p', 'field__hint', [
      !(VEIN_HOME in state.maps)
        ? text('vein_no_home')
        : shut
          ? text('vein_shut_hint')
          : text('vein_open_hint'),
    ]),
    element('p', 'field__hint', [
      anchors.length === 0
        ? text('vein_no_anchors')
        : text('vein_anchors', { names: anchors.map((each) => each.name).join(', ') }),
    ]),
  ]);
}

export function openAnchorPicker(
  root: HTMLElement,
  store: Store,
  fighter: string,
  tile: Tile,
): void {
  const anchors = veinAnchors(store.getState());
  const close = openSheet(root, text('vein_pick_title'), [
    element('p', 'field__hint', [text('vein_pick_hint')]),
    element(
      'div',
      'vein-picker',
      anchors.map((anchor) =>
        textButton('text-button text-button--primary', `✦ ${anchor.name}`, () => {
          close();
          store.dispatch({ type: 'takeExit', fighter, tile, anchor: anchor.id });
        }),
      ),
    ),
  ]);
}
