import { text } from '../content/text/texts.ts';
import { HIGHEST_LESSON_RARITY, LONGEST_MARK_TEXT } from '../core/map/secrets.ts';
import type { Store } from '../core/state/store.ts';
import { field, selectList, stepper, textInput } from './formControls.ts';
import { openSheet } from './sheetMenu.ts';

export function openMarkEditor(root: HTMLElement, store: Store, map: string, mark: string): void {
  const state = store.getState();
  const secret = state.maps[map]?.secrets.find((each) => each.id === mark);
  const written = secret?.text ?? '';
  let draft = written;
  let family = secret?.teaches?.family ?? '';
  let upTo = secret?.teaches?.upTo ?? 0;
  const input = textInput(
    written,
    LONGEST_MARK_TEXT,
    (value) => {
      draft = value;
    },
    true,
  );
  const book = secret?.kind === 'book';
  const families = Object.values(state.monsterFamilies).sort((a, b) =>
    a.name.localeCompare(b.name, 'ca'),
  );
  const lessonFields = book
    ? [
        field(
          text('book_teaches'),
          selectList(
            text('book_teaches'),
            [
              { value: '', label: text('book_nothing') },
              ...families.map((each) => ({ value: each.id, label: each.name })),
            ],
            family,
            (chosen) => {
              family = chosen;
            },
          ),
          text('book_teaches_hint'),
        ),
        stepper(text('book_up_to'), upTo, 0, HIGHEST_LESSON_RARITY, (chosen) => {
          upTo = chosen;
        }),
      ]
    : [];
  openSheet(
    root,
    text(book ? 'secret_book' : 'secret_mark'),
    [field(text('mark_text'), input, text('mark_text_hint')), ...lessonFields],
    () => {
      store.dispatch({ type: 'writeMark', map, mark, text: draft });
      if (book) {
        store.dispatch({
          type: 'teachBook',
          map,
          book: mark,
          lesson: family ? { family, upTo } : null,
        });
      }
    },
  );
}
