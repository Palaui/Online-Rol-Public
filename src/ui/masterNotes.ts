import { text } from '../content/text/texts.ts';
import { LONGEST_NOTE } from '../core/master/requests.ts';
import { characterName } from '../core/state/beings.ts';
import type { GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { element, textButton } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { field } from './formControls.ts';
import { whoPicker } from './masterPicks.ts';
import { twoTaps } from './twoTaps.ts';

function openNote(root: HTMLElement, store: Store): void {
  const state = store.getState();
  const chosen = new Set<string>();
  let words = '';
  const panel = openPanel(
    root,
    text('master_notes_title'),
    () => {
      if (chosen.size > 0 && words.trim()) {
        store.dispatch({
          type: 'sendNote',
          id: `note_${Date.now()}`,
          to: [...chosen],
          text: words,
          at: Date.now(),
        });
      }
    },
    undefined,
    text('master_notes_send'),
  );
  const area = element('textarea', 'input master-notes__text');
  area.rows = 6;
  area.maxLength = LONGEST_NOTE;
  const check = () =>
    panel.say('', [
      ...(chosen.size > 0 ? [] : [text('master_pick_someone')]),
      ...(words.trim() ? [] : [text('master_notes_empty')]),
    ]);
  area.addEventListener('input', () => {
    words = area.value;
    check();
  });
  panel.body.append(
    field(text('master_rolls_who'), whoPicker(state, chosen, check)),
    field(text('master_notes_text'), area),
  );
  check();
  area.focus();
}

export function notesSection(root: HTMLElement, store: Store, state: GameState): HTMLElement {
  const rows = [...state.notes].reverse().map((note) =>
    element('article', 'master-note', [
      element('p', 'field__hint', [
        text('notes_to', {
          who: note.to.map((id) => characterName(state, id)).join(', '),
        }),
      ]),
      element('p', 'master-note__text', [note.text]),
      element('div', 'master-card__actions', [
        textButton('text-button', text('master_notes_again'), () =>
          store.dispatch({
            type: 'sendNote',
            id: `note_${Date.now()}`,
            to: note.to,
            text: note.text,
            at: Date.now(),
          }),
        ),
        twoTaps(text('master_notes_delete'), () =>
          store.dispatch({ type: 'deleteNote', note: note.id }),
        ),
      ]),
    ]),
  );
  return element('section', 'section master-notes', [
    element('header', 'section__header', [
      element('h2', 'section__title', [text('master_notes_title')]),
      textButton('text-button text-button--primary', `✉ ${text('master_notes_send')}`, () =>
        openNote(root, store),
      ),
    ]),
    ...(rows.length > 0 ? rows : [element('p', 'field__hint', [text('master_notes_none')])]),
  ]);
}
