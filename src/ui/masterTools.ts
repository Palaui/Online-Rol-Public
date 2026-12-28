import { text } from '../content/text/texts.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';

function sureButton(label: string, sure: string, onSure: () => void): HTMLElement {
  const press = textButton('text-button text-button--danger', label, () => {
    if (press.dataset.sure !== 'yes') {
      press.dataset.sure = 'yes';
      press.textContent = sure;
      press.setAttribute('aria-label', sure);
      return;
    }
    onSure();
  });
  return press;
}

export function renderMasterTools(
  store: Store,
  state: GameState,
  character: Character,
): HTMLElement[] {
  if (state.profile !== 'master') {
    return [];
  }
  const back = textButton('text-button', text('creation_send'), () =>
    store.dispatch({ type: 'sendToCreation', character: character.id }),
  );
  back.disabled = character.creating === true || state.creation === null;
  const redo = sureButton(text('character_reset'), text('character_reset_sure'), () =>
    store.dispatch({ type: 'resetCharacter', character: character.id }),
  );
  return [
    element('section', 'section master-tools', [
      element('header', 'section__header', [element('h2', '', [text('master_tools_title')])]),
      element('p', 'field__hint', [
        character.creating ? text('master_tools_creating') : text('master_tools_hint'),
      ]),
      element('div', 'look-grants', [redo, back]),
    ]),
  ];
}
