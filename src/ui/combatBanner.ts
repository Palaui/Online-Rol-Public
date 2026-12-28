import { text } from '../content/text/texts.ts';
import type { Fight } from '../core/fight/fight.ts';
import type { Store } from '../core/state/store.ts';
import { element } from './dom.ts';

const SHOWN_MILLISECONDS = 2200;
const FADE_MILLISECONDS = 400;

export function combatStartWords(before: Fight | null, after: Fight | null): string | null {
  if (!before || !after || before.map !== after.map || !before.exploring || after.exploring) {
    return null;
  }
  return text((after.surprise ?? []).length > 0 ? 'combat_banner_surprise' : 'combat_banner_seen');
}

export function watchCombatBanner(root: HTMLElement, store: Store): void {
  let last = store.getState().fight;
  store.subscribe(() => {
    const now = store.getState().fight;
    const words = combatStartWords(last, now);
    last = now;
    if (!words) {
      return;
    }
    root.querySelector('.combat-banner')?.remove();
    const card = element('div', 'combat-banner', [element('strong', '', [words])]);
    card.setAttribute('role', 'alert');
    root.append(card);
    window.setTimeout(() => {
      card.classList.add('combat-banner--fading');
      window.setTimeout(() => card.remove(), FADE_MILLISECONDS);
    }, SHOWN_MILLISECONDS);
  });
}
