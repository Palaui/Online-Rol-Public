import { text } from '../content/text/texts.ts';
import { element, textButton } from './dom.ts';
import { openSheet } from './sheetMenu.ts';

function showToCopy(root: HTMLElement, written: string): void {
  const area = element('textarea', 'input input--code');
  area.value = written;
  area.readOnly = true;
  area.rows = 10;
  area.setAttribute('aria-label', text('copy_by_hand'));
  openSheet(root, text('copy_by_hand'), [
    element('p', 'field__hint', [text('copy_by_hand_hint')]),
    area,
  ]);
  area.select();
}

export function copyButton(root: HTMLElement, written: () => string): HTMLButtonElement {
  const copy = textButton('text-button', text('map_copy'), () => {
    const value = written();
    const clipboard = navigator.clipboard;
    if (!clipboard) {
      showToCopy(root, value);
      return;
    }
    clipboard.writeText(value).then(
      () => {
        copy.textContent = text('map_copied');
      },
      () => showToCopy(root, value),
    );
  });
  return copy;
}
