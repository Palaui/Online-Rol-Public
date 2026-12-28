import { text } from '../content/text/texts.ts';
import type { GameState } from '../core/state/gameState.ts';
import { element, textButton } from './dom.ts';

export function whoPicker(
  state: GameState,
  chosen: Set<string>,
  onChange: () => void,
): HTMLElement {
  const party = Object.values(state.characters);
  const buttons = party.map((character) => {
    const pick = textButton('text-button master-pick', character.name, () => {
      if (chosen.has(character.id)) {
        chosen.delete(character.id);
      } else {
        chosen.add(character.id);
      }
      pick.setAttribute('aria-pressed', String(chosen.has(character.id)));
      onChange();
    });
    pick.setAttribute('aria-pressed', String(chosen.has(character.id)));
    return pick;
  });
  const everyone = textButton('text-button', text('master_rolls_everyone'), () => {
    for (const character of party) {
      chosen.add(character.id);
    }
    for (const pick of buttons) {
      pick.setAttribute('aria-pressed', 'true');
    }
    onChange();
  });
  return element('div', 'master-picks', [...buttons, everyone]);
}
