import { newEntries } from '../core/log/gameLog.ts';
import type { Brush } from '../core/map/brush.ts';
import type { Store } from '../core/state/store.ts';
import { element } from './dom.ts';
import { logText } from './gameLogPanel.ts';

const SHOWN_MILLISECONDS = 3500;
const FADE_MILLISECONDS = 400;
const MOST_TOASTS = 4;
const QUIET_AFTER_LOG_MILLISECONDS = 60;

function stackOf(root: HTMLElement): HTMLElement {
  const found = root.querySelector<HTMLElement>('.map-toasts');
  if (found) {
    return found;
  }
  const stack = element('div', 'map-toasts');
  stack.setAttribute('aria-live', 'polite');
  root.append(stack);
  return stack;
}

export function flashMapToast(root: HTMLElement, message: string): void {
  const stack = stackOf(root);
  const toast = element('p', 'map-toast', [message]);
  stack.append(toast);
  while (stack.children.length > MOST_TOASTS) {
    stack.firstElementChild?.remove();
  }
  window.setTimeout(() => {
    toast.classList.add('map-toast--fading');
    window.setTimeout(() => toast.remove(), FADE_MILLISECONDS);
  }, SHOWN_MILLISECONDS);
}

export function watchMapToasts(root: HTMLElement, store: Store, brush: Brush): void {
  const stack = stackOf(root);
  const show = (message: string) => {
    if (!message) {
      return;
    }
    const toast = element('p', 'map-toast', [message]);
    stack.append(toast);
    while (stack.children.length > MOST_TOASTS) {
      stack.firstElementChild?.remove();
    }
    window.setTimeout(() => {
      toast.classList.add('map-toast--fading');
      window.setTimeout(() => toast.remove(), FADE_MILLISECONDS);
    }, SHOWN_MILLISECONDS);
  };
  let log = store.getState().log;
  let loggedAt = 0;
  store.subscribe((state) => {
    if (state.log === log) {
      return;
    }
    const added = newEntries(log, state.log).filter(
      (entry) => state.profile === 'master' || !entry.secret,
    );
    log = state.log;
    if (added.length === 0) {
      return;
    }
    loggedAt = Date.now();
    for (const entry of added) {
      show(logText(state, entry));
    }
  });
  let said = brush.get().lastAttack;
  brush.subscribe((tools) => {
    if (tools.lastAttack === said) {
      return;
    }
    said = tools.lastAttack;
    const message = said;
    window.setTimeout(() => {
      if (Date.now() - loggedAt > QUIET_AFTER_LOG_MILLISECONDS) {
        show(message);
      }
    }, 0);
  });
}
