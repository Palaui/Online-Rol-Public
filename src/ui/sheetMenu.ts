import { text } from '../content/text/texts.ts';
import { closeButton, element, textButton } from './dom.ts';

export function openSheet(
  root: HTMLElement,
  title: string,
  body: readonly HTMLElement[],
  onClose: () => void = () => {},
): () => void {
  const overlay = element('div', 'catalogue');
  const close = () => {
    overlay.remove();
    onClose();
  };
  overlay.append(
    element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [
        element('h2', '', [title]),
        closeButton(text('close'), close),
      ]),
      ...body,
    ]),
  );
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
  return close;
}

export function menuItem(label: string, onPick: () => void, extra = ''): HTMLButtonElement {
  return textButton(`fight-menu__item ${extra}`, label, onPick);
}
