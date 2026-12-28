import { text } from '../content/text/texts.ts';
import type { Store } from '../core/state/store.ts';
import { closeButton, element, textButton } from './dom.ts';

interface LivePanel {
  readonly body: HTMLElement;
  readonly title: HTMLElement;
  readonly close: () => void;
}

export function openLivePanel(
  root: HTMLElement,
  store: Store,
  bodyClass: string,
  render: (panel: LivePanel) => void,
): void {
  const overlay = element('div', 'catalogue editor');
  const body = element('div', `editor__body ${bodyClass}`.trim());
  const title = element('h2', '', []);
  let stop = () => {};
  const close = () => {
    stop();
    overlay.remove();
  };
  overlay.append(
    element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [title, closeButton(text('close'), close)]),
      body,
      element('footer', 'editor__footer', [
        textButton('text-button text-button--primary', text('close'), close),
      ]),
    ]),
  );
  const panel: LivePanel = { body, title, close };
  stop = store.subscribe(() => render(panel));
  root.append(overlay);
  render(panel);
}
