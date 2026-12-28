const DIALOGS = '.catalogue, .term-popup';
const FOCUSABLE = 'input, select, textarea, button:not([disabled])';

const openers = new WeakMap<Element, Element | null>();

function adopt(dialog: HTMLElement): void {
  if (dialog.classList.contains('creation')) {
    return;
  }
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  const title = dialog.querySelector('h2, h3')?.textContent;
  if (title && !dialog.hasAttribute('aria-label')) {
    dialog.setAttribute('aria-label', title);
  }
  openers.set(dialog, document.activeElement);
  dialog.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true });
}

function release(dialog: Element): void {
  const opener = openers.get(dialog);
  openers.delete(dialog);
  if (opener instanceof HTMLElement && opener.isConnected && !document.querySelector(DIALOGS)) {
    opener.focus({ preventScroll: true });
  }
}

function dismissTop(root: HTMLElement): void {
  const dialogs = [...root.querySelectorAll<HTMLElement>(DIALOGS)].filter(
    (dialog) => !dialog.classList.contains('creation'),
  );
  const top = dialogs.at(-1);
  if (!top) {
    return;
  }
  top.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  if (top.isConnected) {
    top
      .querySelector<HTMLElement>(
        '.editor__footer .text-button:not(.text-button--primary):not(.text-button--danger)',
      )
      ?.click();
  }
}

export function watchDialogs(root: HTMLElement): void {
  new MutationObserver((changes) => {
    for (const change of changes) {
      for (const node of change.addedNodes) {
        if (node instanceof HTMLElement && node.matches(DIALOGS)) {
          adopt(node);
        }
      }
      for (const node of change.removedNodes) {
        if (node instanceof HTMLElement && node.matches(DIALOGS)) {
          release(node);
        }
      }
    }
  }).observe(root, { childList: true });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      dismissTop(root);
    }
  });
}
