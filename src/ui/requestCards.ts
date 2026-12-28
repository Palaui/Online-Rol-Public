import { type TextKey, text } from '../content/text/texts.ts';
import type { Stat } from '../core/gems/gems.ts';
import { rollDie } from '../core/loot/loot.ts';
import { notesFor, statBonus, waitingRolls } from '../core/master/requests.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';

const SEEN_NOTES = 'rol-notes-seen';

export function rollStatLabel(stat: Stat | null): string {
  return stat ? text(`stat_${stat}` as TextKey) : text('roll_card_plain');
}

export function renderRollCards(store: Store, state: GameState): HTMLElement[] {
  if (state.profile !== 'player') {
    return [];
  }
  const character = state.selected;
  return waitingRolls(state, character).map((request) => {
    const bonus = statBonus(state, character, request.stat);
    return element('div', 'roll-card', [
      element('strong', '', [text('roll_card_title')]),
      element('span', 'field__hint', [
        request.stat
          ? text('roll_card_what', {
              what: rollStatLabel(request.stat),
              bonus: bonus < 0 ? `− ${-bonus}` : `+ ${bonus}`,
            })
          : text('roll_card_plain'),
      ]),
      textButton('text-button text-button--primary', `🎲 ${text('roll_card_roll')}`, () =>
        store.dispatch({
          type: 'answerRoll',
          request: request.id,
          character,
          face: rollDie(Math.random),
        }),
      ),
    ]);
  });
}

function seenNotes(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_NOTES) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

function markSeen(id: string): void {
  try {
    localStorage.setItem(SEEN_NOTES, JSON.stringify([...seenNotes(), id]));
  } catch {}
}

export function watchNotes(root: HTMLElement, store: Store): void {
  let shown: string | null = null;
  const check = () => {
    const state = store.getState();
    if (state.profile !== 'player' || shown !== null) {
      return;
    }
    const seen = seenNotes();
    const note = notesFor(state, state.selected).find((each) => !seen.has(each.id));
    if (!note) {
      return;
    }
    shown = note.id;
    const overlay = element('div', 'catalogue');
    const close = () => {
      markSeen(note.id);
      overlay.remove();
      shown = null;
      check();
    };
    overlay.append(
      element('div', 'catalogue__panel master-note master-note--new', [
        element('header', 'catalogue__header', [element('h2', '', [text('note_new_title')])]),
        element('p', 'master-note__text', [note.text]),
        element('footer', 'editor__footer', [
          textButton('text-button text-button--primary', text('note_seen'), close),
        ]),
      ]),
    );
    root.append(overlay);
  };
  store.subscribe(check);
  check();
}
