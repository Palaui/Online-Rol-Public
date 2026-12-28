import { text } from '../content/text/texts.ts';
import { isCreating, isWaiting } from '../core/character/creation.ts';
import {
  type CharacterDraft,
  characterProblems,
  MOST_STARTING_SLOTS,
  STARTING_SLOTS,
} from '../core/character/newCharacter.ts';
import { LONGEST_NAME } from '../core/gems/editing.ts';
import { ownCharacter, type Seat } from '../core/online/seats.ts';
import type { Character, GameState } from '../core/state/gameState.ts';
import type { Store } from '../core/state/store.ts';
import { button, closeButton, element } from './dom.ts';
import { openPanel } from './editorPanel.ts';
import { field, stepper, textInput } from './formControls.ts';
import { gemIconSvg } from './gemIcon.ts';

function coreIcon(state: GameState, character: Character): string {
  const core = character.core && state.gems[character.core.gem];
  return core ? gemIconSvg(core.type, core.rarity) : '';
}

function openCharacterCreator(root: HTMLElement, store: Store): void {
  let draft: CharacterDraft = { name: '', ...STARTING_SLOTS };
  const panel = openPanel(root, text('new_character'), () =>
    store.dispatch({ type: 'createCharacter', character: draft }),
  );
  const refresh = () => panel.refresh('', characterProblems(draft));
  const change = (next: Partial<CharacterDraft>) => {
    draft = { ...draft, ...next };
    refresh();
  };
  const name = textInput('', LONGEST_NAME, (value) => change({ name: value }));
  name.setAttribute('aria-label', text('field_name'));
  const count = (label: string, value: number, onChange: (value: number) => void) =>
    stepper(label, value, 0, MOST_STARTING_SLOTS, onChange);
  panel.body.append(
    field(text('field_name'), name),
    element('div', 'steppers', [
      count(text('field_passive_slots'), draft.passives, (passives) => change({ passives })),
      count(text('field_weapon_slots'), draft.weapons, (weapons) => change({ weapons })),
      count(text('field_bank_slots'), draft.bank, (bank) => change({ bank })),
    ]),
  );
  refresh();
  name.focus();
}

export function pickableCharacters(state: GameState, seat?: Seat): Character[] {
  const all = Object.values(state.characters);
  if (seat?.role !== 'player') {
    return all;
  }
  const own = ownCharacter(state, seat);
  return all.filter((character) => character.id === own);
}

export function openParty(root: HTMLElement, store: Store): void {
  const state = store.getState();
  const overlay = element('div', 'catalogue');
  const close = () => overlay.remove();
  const rows = pickableCharacters(state, store.seat)
    .sort((a, b) => a.name.localeCompare(b.name, 'ca'))
    .map((character) => {
      const isShown = character.id === state.selected;
      const row = button(
        `catalogue__entry${isShown ? ' catalogue__entry--current' : ''}`,
        isShown ? text('party_current', { name: character.name }) : character.name,
        () => {
          store.dispatch({ type: 'selectCharacter', id: character.id });
          close();
        },
      );
      const icon = element('span', 'catalogue__icon');
      icon.innerHTML = coreIcon(state, character);
      row.append(
        icon,
        element('span', 'catalogue__text', [
          element('strong', '', [character.name]),
          ...(state.profile === 'master' && character.player
            ? [element('small', '', [text('party_player', { login: character.player })])]
            : []),
          ...(state.profile === 'master' && isCreating(character)
            ? [element('small', '', [text('party_creating')])]
            : []),
          ...(state.profile === 'master' && isWaiting(character)
            ? [element('small', '', [text('party_waiting')])]
            : []),
        ]),
      );
      return row;
    });
  const closeIcon = closeButton(text('close'), close);
  const create =
    state.profile === 'master'
      ? [
          (() => {
            const created = button('text-button', text('new_character'), () => {
              close();
              openCharacterCreator(root, store);
            });
            created.textContent = `+ ${text('new_character')}`;
            return created;
          })(),
        ]
      : [];
  overlay.append(
    element('div', 'catalogue__panel', [
      element('header', 'catalogue__header', [
        element('h2', '', [text(state.profile === 'master' ? 'party_title' : 'party_who')]),
        closeIcon,
      ]),
      element('div', 'catalogue__list party__list', rows),
      element('div', 'party__tools', create),
    ]),
  );
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  root.append(overlay);
}
