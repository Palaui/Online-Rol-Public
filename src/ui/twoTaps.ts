import { text } from '../content/text/texts.ts';
import { textButton } from './dom.ts';

export function twoTaps(label: string, onSure: () => void): HTMLButtonElement {
  const sure = textButton('text-button text-button--danger', label, () => {
    if (sure.dataset.sure === 'yes') {
      onSure();
      return;
    }
    sure.dataset.sure = 'yes';
    sure.textContent = text('tap_again_sure', { label });
  });
  return sure;
}
